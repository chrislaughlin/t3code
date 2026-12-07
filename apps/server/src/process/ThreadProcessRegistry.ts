import { AgentScope } from "@t3tools/shared/AgentScope";
import {
  ThreadProcessRegistry,
  type ThreadProcessRegistryShape,
  type ThreadProcessRoot,
  type ThreadProcessUsage,
} from "@t3tools/shared/ThreadProcessRegistry";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";

import * as ProcessRunner from "../processRunner.ts";

const CPU_SAMPLE_MAX_AGE_MS = 30_000;

interface CpuSample {
  readonly at: number;
  readonly usage: ReadonlyMap<string, number>;
}

function roundRssBytes(bytes: number): number {
  if (!Number.isFinite(bytes) || bytes <= 0) return 0;
  return Math.round(bytes);
}

/** @internal */
export function parsePsRows(stdout: string): ReadonlyArray<{
  readonly pid: number;
  readonly ppid: number;
  readonly cpuPercent: number;
  readonly rssKb: number;
}> {
  return stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .flatMap((line) => {
      const parts = line.split(/\s+/);
      if (parts.length < 4) return [];
      const pid = Number(parts[0]);
      const ppid = Number(parts[1]);
      const cpuPercent = Number(parts[2]);
      const rssKb = Number(parts[3]);
      if (
        !Number.isInteger(pid) ||
        pid <= 0 ||
        !Number.isInteger(ppid) ||
        ppid < 0 ||
        !Number.isFinite(cpuPercent) ||
        !Number.isFinite(rssKb)
      ) {
        return [];
      }
      return [{ pid, ppid, cpuPercent, rssKb }];
    });
}

/** @internal */
export function treePids(
  roots: ReadonlyArray<number>,
  rows: ReadonlyArray<{ readonly pid: number; readonly ppid: number }>,
): ReadonlySet<number> {
  const children = new Map<number, number[]>();
  for (const row of rows) {
    const list = children.get(row.ppid);
    if (list === undefined) children.set(row.ppid, [row.pid]);
    else list.push(row.pid);
  }
  const owned = new Set<number>();
  const queue = [...roots];
  while (queue.length > 0) {
    const pid = queue.pop()!;
    if (owned.has(pid)) continue;
    owned.add(pid);
    for (const child of children.get(pid) ?? []) queue.push(child);
  }
  return owned;
}

/** @internal */
export function sumOwnedPsUsage(
  roots: ReadonlyArray<ThreadProcessRoot>,
  table: ReadonlyArray<{
    readonly pid: number;
    readonly ppid: number;
    readonly cpuPercent: number;
    readonly rssKb: number;
  }>,
): ThreadProcessUsage | null {
  if (roots.length === 0 || table.length === 0) return null;
  const owned = treePids(
    roots.map((root) => root.rootPid),
    table,
  );
  let cpuPercent = 0;
  let rssBytes = 0;
  for (const row of table) {
    if (!owned.has(row.pid)) continue;
    cpuPercent += row.cpuPercent;
    rssBytes += Math.max(0, Math.round(row.rssKb * 1024));
  }
  if (cpuPercent <= 0 && rssBytes <= 0) return null;
  return {
    agent: roots[0]!.agent,
    cpuPercent,
    rssBytes: roundRssBytes(rssBytes),
  };
}

function cgroupNumber(text: string, pattern: RegExp): number | null {
  const match = text.match(pattern);
  if (match?.[1] === undefined) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

const make = Effect.fn("ThreadProcessRegistry.make")(function* () {
  const agentScope = yield* AgentScope;
  const platform = yield* HostProcess.Platform;
  const fileSystem = yield* FileSystem.FileSystem;
  const processRunner = yield* ProcessRunner.make();
  const rootsByThread = yield* Ref.make(new Map<string, ThreadProcessRoot[]>());
  const lastAgentCpu = yield* Ref.make<CpuSample | null>(null);

  const register: ThreadProcessRegistryShape["register"] = (input) =>
    Ref.update(rootsByThread, (current) => {
      const next = new Map(current);
      const existing = next.get(input.threadId) ?? [];
      if (
        existing.some(
          (root) => root.rootPid === input.rootPid && root.startTimeMs === input.startTimeMs,
        )
      ) {
        return next;
      }
      next.set(input.threadId, [...existing, input]);
      return next;
    });

  const clear: ThreadProcessRegistryShape["clear"] = (threadId) =>
    Ref.update(rootsByThread, (current) => {
      if (!current.has(threadId)) return current;
      const next = new Map(current);
      next.delete(threadId);
      return next;
    });

  const rootsFor: ThreadProcessRegistryShape["rootsFor"] = (threadId) =>
    Ref.get(rootsByThread).pipe(Effect.map((current) => current.get(threadId) ?? []));

  const sampleFromPs = Effect.fn("ThreadProcessRegistry.sampleFromPs")(function* (
    roots: ReadonlyArray<ThreadProcessRoot>,
  ) {
    if (roots.length === 0) return null;
    const table = yield* processRunner
      .run({
        command: "ps",
        args: ["-A", "-o", "pid=,ppid=,pcpu=,rss="],
        env: { LC_ALL: "C" },
        timeout: "5 seconds",
      })
      .pipe(
        Effect.map((result) => (result.code === 0 ? parsePsRows(result.stdout) : [])),
        Effect.orElseSucceed(() => []),
      );
    return sumOwnedPsUsage(roots, table);
  });

  const sampleFromCgroup = Effect.fn("ThreadProcessRegistry.sampleFromCgroup")(function* (
    threadId: string,
  ) {
    if (platform !== "linux") return null;
    const agents = yield* agentScope.controlGroups;
    if (agents === undefined) return null;
    const scopes = agents.scopes.filter((scope) => scope.threadId === threadId);
    if (scopes.length === 0) return null;
    const now = yield* Clock.currentTimeMillis;
    const cpuUsage = yield* Effect.forEach(scopes, (scope) =>
      fileSystem.readFileString(`/sys/fs/cgroup${scope.path}/cpu.stat`).pipe(
        Effect.map((stat) => [scope.path, cgroupNumber(stat, /^usage_usec (\d+)$/m)] as const),
        Effect.orElseSucceed(() => [scope.path, null] as const),
      ),
    );
    const previousCpu = yield* Ref.getAndSet(lastAgentCpu, {
      at: now,
      usage: new Map(
        cpuUsage.flatMap(([path, usage]) => (usage === null ? [] : [[path, usage] as const])),
      ),
    });
    const elapsedMicros =
      previousCpu === null || now - previousCpu.at > CPU_SAMPLE_MAX_AGE_MS
        ? null
        : (now - previousCpu.at) * 1000;
    const memories = yield* Effect.forEach(scopes, (scope) =>
      fileSystem.readFileString(`/sys/fs/cgroup${scope.path}/memory.current`).pipe(
        Effect.map((text) => Number(text.trim()) || 0),
        Effect.orElseSucceed(() => 0),
      ),
    );
    let cpuCores = 0;
    let rssBytes = 0;
    for (let index = 0; index < scopes.length; index += 1) {
      const scope = scopes[index]!;
      const usage = cpuUsage[index]?.[1];
      const before = previousCpu?.usage.get(scope.path);
      rssBytes += memories[index] ?? 0;
      if (
        elapsedMicros !== null &&
        elapsedMicros > 0 &&
        usage !== null &&
        usage !== undefined &&
        before !== undefined
      ) {
        cpuCores += Math.max(0, usage - before) / elapsedMicros;
      }
    }
    if (rssBytes <= 0 && cpuCores <= 0) return null;
    return {
      agent: scopes[0]!.agent,
      cpuPercent: cpuCores * 100,
      rssBytes: roundRssBytes(rssBytes),
    } satisfies ThreadProcessUsage;
  });

  const sample: ThreadProcessRegistryShape["sample"] = Effect.fn("ThreadProcessRegistry.sample")(
    function* (threadId: string) {
      const fromCgroup = yield* sampleFromCgroup(threadId);
      if (fromCgroup !== null) return fromCgroup;
      const roots = yield* rootsFor(threadId);
      return yield* sampleFromPs(roots);
    },
  );

  const titleBarStats: ThreadProcessRegistryShape["titleBarStats"] = Effect.fn(
    "ThreadProcessRegistry.titleBarStats",
  )(function* (threadId: string) {
    const usage = yield* sample(threadId);
    return {
      sampledAt: yield* Clock.currentTimeMillis,
      thread:
        usage === null
          ? null
          : {
              agent: usage.agent,
              cpuPercent: usage.cpuPercent,
              rssBytes: usage.rssBytes,
            },
    };
  });

  return {
    register,
    clear,
    rootsFor,
    sample,
    titleBarStats,
  } satisfies ThreadProcessRegistryShape;
});

export const layer = Layer.effect(ThreadProcessRegistry, make()).pipe(
  Layer.provide(ProcessRunner.layer),
);

import * as Context from "effect/Context";
import * as Effect from "effect/Effect";

export interface ThreadProcessRoot {
  readonly threadId: string;
  readonly agent: string;
  readonly rootPid: number;
  readonly startTimeMs: number;
}

export interface ThreadProcessUsage {
  readonly agent: string;
  readonly cpuPercent: number;
  readonly rssBytes: number;
}

export interface TitleBarThreadResourceStats {
  readonly agent: string;
  readonly cpuPercent: number;
  readonly rssBytes: number;
}

export interface TitleBarResourceStatsResult {
  readonly sampledAt: number;
  readonly thread: TitleBarThreadResourceStats | null;
}

export interface ThreadProcessRegistryShape {
  readonly register: (input: ThreadProcessRoot) => Effect.Effect<void>;
  readonly clear: (threadId: string) => Effect.Effect<void>;
  readonly rootsFor: (threadId: string) => Effect.Effect<ReadonlyArray<ThreadProcessRoot>>;
  /** Best-effort CPU%/RSS for the thread's agent tree; null when idle or unreadable. */
  readonly sample: (threadId: string) => Effect.Effect<ThreadProcessUsage | null>;
  readonly titleBarStats: (threadId: string) => Effect.Effect<TitleBarResourceStatsResult>;
}

export const ThreadProcessRegistry = Context.Reference<ThreadProcessRegistryShape>(
  "@t3tools/shared/ThreadProcessRegistry",
  {
    defaultValue: () => ({
      register: () => Effect.void,
      clear: () => Effect.void,
      rootsFor: () => Effect.succeed([]),
      sample: () => Effect.succeed(null),
      titleBarStats: () => Effect.succeed({ sampledAt: 0, thread: null }),
    }),
  },
);

import { useAtomValue } from "@effect/atom-react";
import type {
  DesktopElectronAggregate,
  DesktopTitleBarResourceStats,
  EnvironmentId,
  ThreadId,
  TitleBarResourceStats as TitleBarThreadStats,
} from "@t3tools/contracts";
import { AsyncResult, Atom } from "effect/reactivity";
import { useGT } from "gt-react";
import { useEffect, useState, useSyncExternalStore } from "react";

import { formatBytes } from "../../lib/formatBytes";
import { cn } from "../../lib/utils";
import { serverEnvironment } from "../../state/server";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

const IDLE_THREAD_STATS_ATOM = Atom.make(AsyncResult.initial<TitleBarThreadStats, never>()).pipe(
  Atom.withLabel("title-bar:thread-stats:idle"),
);

function subscribeDocumentVisibility(onStoreChange: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  document.addEventListener("visibilitychange", onStoreChange);
  return () => document.removeEventListener("visibilitychange", onStoreChange);
}

function readDocumentVisible(): boolean {
  return typeof document === "undefined" || document.visibilityState !== "hidden";
}

function formatCpuPercent(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "-";
  if (value < 10) return `${value.toFixed(1)}%`;
  return `${Math.round(value)}%`;
}

function formatCompactBytes(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "-";
  return formatBytes(value).replace(/ /g, "");
}

function StatPair({
  label,
  cpuPercent,
  rssBytes,
}: {
  readonly label: string;
  readonly cpuPercent: number | null;
  readonly rssBytes: number | null;
}) {
  const value =
    cpuPercent === null || rssBytes === null
      ? "-"
      : `${formatCpuPercent(cpuPercent)} · ${formatCompactBytes(rssBytes)}`;
  return (
    <span className="inline-flex items-baseline gap-1.5 tabular-nums">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-foreground/90">{value}</span>
    </span>
  );
}

export function TitleBarResourceStats({
  environmentId,
  threadId,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
}) {
  const gt = useGT();
  const documentVisible = useSyncExternalStore(
    subscribeDocumentVisibility,
    readDocumentVisible,
    () => true,
  );
  const [appStats, setAppStats] = useState<DesktopElectronAggregate | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- desktopBridge IPC push for Electron process aggregates while the title bar is mounted
  useEffect(() => {
    const bridge = window.desktopBridge;
    if (
      bridge?.getTitleBarResourceStats === undefined ||
      bridge.setTitleBarResourceStatsDemand === undefined
    ) {
      return;
    }
    let cancelled = false;
    void bridge.setTitleBarResourceStatsDemand(true);
    void bridge.getTitleBarResourceStats().then((stats) => {
      if (!cancelled && stats !== null) setAppStats(stats.electronAggregate);
    });
    const unsubscribe = bridge.onTitleBarResourceStats?.((stats: DesktopTitleBarResourceStats) => {
      setAppStats(stats.electronAggregate);
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
      void bridge.setTitleBarResourceStatsDemand?.(false);
    };
  }, []);

  const threadResult = useAtomValue(
    documentVisible
      ? serverEnvironment.titleBarResourceStats({
          environmentId,
          input: { threadId },
        })
      : IDLE_THREAD_STATS_ATOM,
  );
  const threadStats = threadResult._tag === "Success" ? threadResult.value.thread : null;

  return (
    <div
      data-title-bar-resource-stats
      className={cn(
        "pointer-events-auto absolute top-1/2 left-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 sm:block",
        "[-webkit-app-region:no-drag]",
      )}
    >
      <SharedTooltipTrigger
        side="bottom"
        render={
          <div className="flex items-center gap-3 rounded-md px-2 py-0.5 text-3xs text-muted-foreground/90" />
        }
        label={
          <span className="text-foreground">
            {gt`App is this desktop window’s Electron processes. Thread is the agent process tree for the open chat.`}
          </span>
        }
      >
        <StatPair
          label={gt({ context: "title bar resource label" })`App`}
          cpuPercent={appStats?.cpuPercent ?? null}
          rssBytes={appStats?.workingSetBytes ?? null}
        />
        <StatPair
          label={gt({ context: "title bar resource label" })`Thread`}
          cpuPercent={threadStats?.cpuPercent ?? null}
          rssBytes={threadStats?.rssBytes ?? null}
        />
      </SharedTooltipTrigger>
    </div>
  );
}

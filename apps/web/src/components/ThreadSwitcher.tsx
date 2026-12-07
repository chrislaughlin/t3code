import { scopeThreadRef, scopedThreadKey } from "@t3tools/client-runtime/environment";
import {
  presentThreadShell,
  type EnvironmentThreadShell,
} from "@t3tools/client-runtime/state/shell";
import { partitionThreadList } from "@t3tools/client-runtime/state/thread-list";
import type { ArchivedSnapshotEntry } from "@t3tools/client-runtime/state/threads";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { useAtomValue } from "@effect/atom-react";
import { useNavigate } from "@tanstack/react-router";
import type { LegendListRef } from "@legendapp/list/react";
import { msg, useGT, useMessages } from "gt-react";
import { MessageSquareIcon } from "lucide-react";
import { useEffect, useRef, useState, type AnimationEvent } from "react";

import { cn } from "../lib/utils";
import { useSnoozeWakeClock } from "./Sidebar.logic";
import { useArchivedThreadSnapshots } from "../lib/archivedThreadsState";
import { primaryServerKeybindingsAtom } from "../state/server";
import {
  useDelegatedUnderParent,
  useProjects,
  useQuietThreadShells,
  useServerConfigs,
} from "../state/entities";
import { useConnectedEnvironmentIds } from "../state/environments";
import { buildThreadRouteParams } from "../threadRoutes";
import {
  getThreadSwitcherReturnFocus,
  setThreadSwitcherOpen,
  useThreadSwitcherStore,
} from "../threadSwitcherStore";
import {
  buildCommandPaletteRows,
  findHighlightedCommandPaletteItem,
  type CommandPaletteActionItem,
  type CommandPaletteGroup,
} from "./CommandPalette.logic";
import { CommandPaletteContent } from "./CommandPaletteContent";
import {
  CommandPaletteVirtualizedResults,
  scrollCommandPaletteRowIntoView,
} from "./CommandPaletteResults";
import { CommandDialog, CommandDialogPopup } from "./ui/command";
import {
  groupThreadSwitcherEntries,
  threadSwitcherInProgress,
  threadSwitcherSection,
  type ThreadSwitcherEntry,
} from "./ThreadSwitcher.logic";

const SECTION_LABEL = {
  working: msg({ context: "thread switcher section" })`Working`,
  settled: msg({ context: "thread switcher section" })`Settled`,
  archived: msg({ context: "thread switcher section" })`Archived`,
  snoozed: msg({ context: "thread switcher section" })`Snoozed`,
};

const UNTITLED_THREAD = msg("Untitled thread");

interface SwitcherRow {
  readonly entry: ThreadSwitcherEntry;
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly projectTitle: string | null;
  readonly inProgress: boolean;
}

function alignThreadLive(event: AnimationEvent<HTMLSpanElement>) {
  if (event.animationName !== "thread-live") return;
  for (const animation of event.currentTarget.getAnimations()) {
    if ("animationName" in animation && animation.animationName === "thread-live") {
      animation.startTime = 0;
    }
  }
}

function ThreadSwitcherIcon({ inProgress, label }: { inProgress: boolean; label: string }) {
  return (
    <span className="relative grid size-4 shrink-0 place-items-center">
      {inProgress ? (
        <span
          aria-hidden
          data-thread-in-progress=""
          className="pointer-events-none absolute inset-[-6px] rounded-full opacity-80 thread-live-glow motion-safe:animate-thread-live"
          onAnimationStart={alignThreadLive}
        />
      ) : null}
      <MessageSquareIcon
        aria-hidden
        className={cn("relative size-4", inProgress ? "text-thread-live" : "text-icon-muted")}
      />
      {inProgress ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}

function threadKey(thread: Pick<EnvironmentThreadShell, "environmentId" | "id">): string {
  return scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id));
}

function collectSwitcherRows(input: {
  readonly threads: readonly EnvironmentThreadShell[];
  readonly delegatedUnderParent: ReadonlySet<string>;
  readonly serverConfigs: { readonly has: (environmentId: EnvironmentId) => boolean };
  readonly now: string;
  readonly untitled: string;
  readonly projectTitleByKey: ReadonlyMap<string, string>;
  readonly archivedSnapshots: readonly ArchivedSnapshotEntry[];
}): readonly SwitcherRow[] {
  const partition = partitionThreadList({
    threads: input.threads,
    now: input.now,
    delegatedUnderParent: input.delegatedUnderParent,
    snoozeEnvironmentIds: input.serverConfigs,
    settlementEnvironmentIds: input.serverConfigs,
    workingShelfEnabled: true,
  });
  const snoozed = new Set(partition.snoozedThreads.map(threadKey));
  const settled = new Set(partition.settledThreads.map(threadKey));
  const seen = new Set<string>();
  const rows: SwitcherRow[] = [];
  const push = (thread: EnvironmentThreadShell, archived: boolean) => {
    const key = threadKey(thread);
    if (seen.has(key)) return;
    seen.add(key);
    const section = threadSwitcherSection({
      archived: archived || thread.archivedAt !== null,
      snoozed: snoozed.has(key),
      settled: settled.has(key),
    });
    rows.push({
      entry: {
        key,
        title: thread.title.trim() || input.untitled,
        section,
      },
      environmentId: thread.environmentId,
      threadId: thread.id,
      projectTitle:
        input.projectTitleByKey.get(`${thread.environmentId}:${thread.projectId}`) ?? null,
      inProgress: threadSwitcherInProgress(thread, section),
    });
  };
  for (const thread of [
    ...partition.pinnedThreads,
    ...partition.activeThreads,
    ...partition.workingThreads,
    ...partition.settledThreads,
    ...partition.snoozedThreads,
  ]) {
    push(thread, false);
  }
  for (const snapshot of input.archivedSnapshots) {
    for (const thread of snapshot.snapshot.threads) {
      push(presentThreadShell(snapshot.environmentId, thread), true);
    }
  }
  return rows;
}

export function ThreadSwitcher() {
  const gt = useGT();
  const open = useThreadSwitcherStore((state) => state.open);
  const session = useThreadSwitcherStore((state) => state.session);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- leaving the app shell unmounts the dialog without a close event, so the shortcut state has to reset here
  useEffect(
    () => () => {
      useThreadSwitcherStore.setState((state) => ({ ...state, open: false }));
    },
    [],
  );

  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => {
        setThreadSwitcherOpen(next);
      }}
    >
      <CommandDialogPopup
        aria-label={gt`Thread switcher`}
        className="overflow-hidden"
        data-testid="thread-switcher"
        data-thread-switcher="true"
        finalFocus={() => getThreadSwitcherReturnFocus()}
      >
        {open ? <ThreadSwitcherPanel key={session} /> : null}
      </CommandDialogPopup>
    </CommandDialog>
  );
}

function ThreadSwitcherPanel() {
  const gt = useGT();
  const messages = useMessages();
  const navigate = useNavigate();
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  const threads = useQuietThreadShells();
  const delegatedUnderParent = useDelegatedUnderParent();
  const serverConfigs = useServerConfigs();
  const projects = useProjects();
  const environmentIds = useConnectedEnvironmentIds();
  const archived = useArchivedThreadSnapshots(environmentIds);
  // A minute clock would keep a thread snoozed for up to a minute after it wakes.
  const now = new Date(useSnoozeWakeClock(threads)).toISOString();
  const [query, setQuery] = useState("");
  const [highlightedItemValue, setHighlightedItemValue] = useState<string | null>(null);
  const listRef = useRef<LegendListRef | null>(null);
  const untitled = messages(UNTITLED_THREAD);
  const projectTitleByKey = new Map(
    projects.map((project) => [`${project.environmentId}:${project.id}`, project.title] as const),
  );
  const rows = collectSwitcherRows({
    threads,
    delegatedUnderParent,
    serverConfigs,
    now,
    untitled,
    projectTitleByKey,
    archivedSnapshots: archived.snapshots,
  });
  const byKey = new Map(rows.map((row) => [row.entry.key, row]));
  const groups: CommandPaletteGroup[] = groupThreadSwitcherEntries(
    rows.map((row) => row.entry),
    query,
  ).map((group) => ({
    value: group.section,
    label: messages(SECTION_LABEL[group.section]),
    items: group.entries.flatMap((entry) => {
      const row = byKey.get(entry.key);
      if (!row) return [];
      const item: CommandPaletteActionItem = {
        kind: "action",
        value: entry.key,
        searchTerms: [entry.title],
        title: entry.title,
        ...(row.projectTitle ? { description: row.projectTitle } : {}),
        icon: (
          <ThreadSwitcherIcon inProgress={row.inProgress} label={messages(SECTION_LABEL.working)} />
        ),
        run: async () => {
          await navigate({
            to: "/$environmentId/$threadId",
            params: buildThreadRouteParams(scopeThreadRef(row.environmentId, row.threadId)),
          });
        },
      };
      return [item];
    }),
  }));
  const resultRows = buildCommandPaletteRows(groups);
  const activeItemValue = resultRows.itemValues.includes(highlightedItemValue ?? "")
    ? highlightedItemValue
    : (resultRows.itemValues[0] ?? null);

  const executeItem = (item: CommandPaletteActionItem | { kind: "submenu" }) => {
    if (item.kind !== "action") return;
    setThreadSwitcherOpen(false);
    void item.run();
  };

  return (
    <CommandPaletteContent
      aria-label={gt`Thread switcher`}
      autoHighlight="always"
      footerActionLabel={gt`Open thread`}
      inputProps={{
        placeholder: gt`Search threads`,
        onKeyDown: (event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) {
            return;
          }
          const highlighted = findHighlightedCommandPaletteItem(groups, activeItemValue);
          if (!highlighted) return;
          (event as typeof event & { preventBaseUIHandler?: () => void }).preventBaseUIHandler?.();
          event.preventDefault();
          event.stopPropagation();
          executeItem(highlighted);
        },
      }}
      items={resultRows.itemValues}
      mode="none"
      onItemHighlighted={(value, eventDetails) => {
        setHighlightedItemValue(typeof value === "string" ? value : null);
        const rowIndex = resultRows.rowIndexByItemIndex[eventDetails.index];
        if (eventDetails.reason === "keyboard" && rowIndex !== undefined) {
          scrollCommandPaletteRowIntoView(listRef.current, rowIndex, eventDetails.index === 0);
        }
      }}
      onValueChange={(nextQuery) => {
        setHighlightedItemValue(null);
        setQuery(nextQuery);
      }}
      value={query}
      virtualized
    >
      <CommandPaletteVirtualizedResults
        rows={resultRows.rows}
        listRef={listRef}
        highlightedItemValue={activeItemValue}
        isActionsOnly={false}
        keybindings={keybindings}
        onExecuteItem={executeItem}
        emptyStateMessage={gt`No matching threads.`}
      />
    </CommandPaletteContent>
  );
}

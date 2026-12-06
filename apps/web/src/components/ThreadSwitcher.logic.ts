export const THREAD_SWITCHER_SECTIONS = ["working", "settled", "archived", "snoozed"] as const;

export type ThreadSwitcherSection = (typeof THREAD_SWITCHER_SECTIONS)[number];

export interface ThreadSwitcherEntry {
  readonly key: string;
  readonly title: string;
  readonly section: ThreadSwitcherSection;
}

export interface ThreadSwitcherSectionFlags {
  readonly archived: boolean;
  readonly snoozed: boolean;
  readonly settled: boolean;
}

export function threadSwitcherSection(flags: ThreadSwitcherSectionFlags): ThreadSwitcherSection {
  if (flags.archived) return "archived";
  if (flags.snoozed) return "snoozed";
  if (flags.settled) return "settled";
  return "working";
}

export interface ThreadSwitcherGroup {
  readonly section: ThreadSwitcherSection;
  readonly entries: readonly ThreadSwitcherEntry[];
}

export function groupThreadSwitcherEntries(
  entries: readonly ThreadSwitcherEntry[],
  query: string,
): readonly ThreadSwitcherGroup[] {
  const needle = query.trim().toLocaleLowerCase();
  const grouped = new Map<ThreadSwitcherSection, ThreadSwitcherEntry[]>();
  for (const entry of entries) {
    if (needle.length > 0 && !entry.title.toLocaleLowerCase().includes(needle)) continue;
    const section = grouped.get(entry.section);
    if (section) section.push(entry);
    else grouped.set(entry.section, [entry]);
  }
  return THREAD_SWITCHER_SECTIONS.flatMap((section) => {
    const sectionEntries = grouped.get(section);
    return sectionEntries === undefined ? [] : [{ section, entries: sectionEntries }];
  });
}

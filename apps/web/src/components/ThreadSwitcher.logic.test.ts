import { describe, expect, it } from "vite-plus/test";

import {
  groupThreadSwitcherEntries,
  threadSwitcherSection,
  type ThreadSwitcherEntry,
} from "./ThreadSwitcher.logic";

function entry(
  key: string,
  title: string,
  section: ThreadSwitcherEntry["section"],
): ThreadSwitcherEntry {
  return { key, title, section };
}

describe("thread switcher", () => {
  it("omits sections that have no threads", () => {
    expect(
      groupThreadSwitcherEntries([entry("working", "Current", "working")], "").map(
        (group) => group.section,
      ),
    ).toEqual(["working"]);
  });

  it("filters every section by title", () => {
    const grouped = groupThreadSwitcherEntries(
      [
        entry("working", "Alpha review", "working"),
        entry("settled", "Beta", "settled"),
        entry("archived", "Archive alpha", "archived"),
        entry("snoozed", "Snooze notes", "snoozed"),
      ],
      "alp",
    );

    expect(grouped.map((group) => [group.section, group.entries.map((item) => item.key)])).toEqual([
      ["working", ["working"]],
      ["archived", ["archived"]],
    ]);
  });

  it("puts an archived thread ahead of snooze and settle, and a snoozed thread ahead of settle", () => {
    expect(threadSwitcherSection({ archived: true, snoozed: true, settled: true })).toBe(
      "archived",
    );
    expect(threadSwitcherSection({ archived: false, snoozed: true, settled: true })).toBe(
      "snoozed",
    );
    expect(threadSwitcherSection({ archived: false, snoozed: false, settled: true })).toBe(
      "settled",
    );
    expect(threadSwitcherSection({ archived: false, snoozed: false, settled: false })).toBe(
      "working",
    );
  });
});

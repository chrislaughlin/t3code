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
  it("lists threads in Working, Settled, Archived, then Snoozed", () => {
    const grouped = groupThreadSwitcherEntries(
      [
        entry("snoozed", "Later", "snoozed"),
        entry("archived", "Old work", "archived"),
        entry("working", "Current", "working"),
        entry("settled", "Done", "settled"),
      ],
      "",
    );

    expect(grouped.map((group) => group.section)).toEqual([
      "working",
      "settled",
      "archived",
      "snoozed",
    ]);
    expect(grouped.map((group) => group.entries.map((item) => item.title))).toEqual([
      ["Current"],
      ["Done"],
      ["Old work"],
      ["Later"],
    ]);
  });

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

  it("matches titles regardless of case", () => {
    const grouped = groupThreadSwitcherEntries(
      [entry("working", "Alpha review", "working")],
      "ALPHA",
    );

    expect(grouped.flatMap((group) => group.entries.map((item) => item.key))).toEqual(["working"]);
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

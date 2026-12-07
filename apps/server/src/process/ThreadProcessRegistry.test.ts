import { assert, describe, it } from "@effect/vitest";

import { parsePsRows, sumOwnedPsUsage, treePids } from "./ThreadProcessRegistry.ts";

describe("ThreadProcessRegistry helpers", () => {
  it("parses ps rows and rolls up a process tree", () => {
    const rows = parsePsRows(["1 0 1.5 1024", "2 1 2.0 2048", "3 0 0.5 512", "bad"].join("\n"));
    assert.deepStrictEqual(rows, [
      { pid: 1, ppid: 0, cpuPercent: 1.5, rssKb: 1024 },
      { pid: 2, ppid: 1, cpuPercent: 2.0, rssKb: 2048 },
      { pid: 3, ppid: 0, cpuPercent: 0.5, rssKb: 512 },
    ]);
    assert.deepStrictEqual(
      [...treePids([1], rows)].toSorted((a, b) => a - b),
      [1, 2],
    );
    assert.deepStrictEqual(
      sumOwnedPsUsage([{ threadId: "t1", agent: "claude", rootPid: 1, startTimeMs: 0 }], rows),
      {
        agent: "claude",
        cpuPercent: 3.5,
        rssBytes: 3 * 1024 * 1024,
      },
    );
  });
});

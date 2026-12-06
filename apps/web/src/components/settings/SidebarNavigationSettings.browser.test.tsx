import { describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../../test/render";
import { SidebarNavigationSettings } from "./SidebarNavigationSettings";

const STORAGE_KEY = "t3code.hiddenNavigationEntries";

function withCleanHiddenEntries(): Disposable {
  localStorage.removeItem(STORAGE_KEY);
  return {
    [Symbol.dispose]() {
      localStorage.removeItem(STORAGE_KEY);
    },
  };
}

describe("SidebarNavigationSettings", () => {
  it("ignores pull requests and issues hidden before those links were removed", async () => {
    using _cleanup = withCleanHiddenEntries();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(["pullRequests", "issues"]));
    await using screen = await render(<SidebarNavigationSettings />);

    await expect
      .element(screen.getByRole("button", { name: "Navigation entries: 1 of 1 on" }))
      .toBeVisible();
    await expect
      .element(screen.getByRole("button", { name: "Show all navigation entries" }))
      .not.toBeInTheDocument();
  });

  it("toggles entries from the menu and resets hidden entries", async () => {
    using _cleanup = withCleanHiddenEntries();
    await page.viewport(900, 600);
    await using screen = await render(<SidebarNavigationSettings />);

    const trigger = screen.getByRole("button", { name: "Navigation entries: 1 of 1 on" });
    await expect.element(trigger).toBeVisible();
    await userEvent.click(trigger);

    const usageItem = page.getByRole("menuitemcheckbox", { name: "Usage" });
    await expect.element(usageItem).toHaveAttribute("aria-checked", "true");
    await expect
      .element(page.getByRole("menuitemcheckbox", { name: "Pull requests" }))
      .not.toBeInTheDocument();
    await expect
      .element(page.getByRole("menuitemcheckbox", { name: "Issues" }))
      .not.toBeInTheDocument();
    await userEvent.click(usageItem);
    await expect.element(usageItem).toHaveAttribute("aria-checked", "false");

    await expect
      .element(screen.getByRole("button", { name: "Navigation entries: 0 of 1 on" }))
      .toBeVisible();

    await userEvent.keyboard("{Escape}");
    const resetButton = screen.getByRole("button", { name: "Show all navigation entries" });
    await expect.element(resetButton).toBeVisible();
    await userEvent.click(resetButton);

    await expect
      .element(screen.getByRole("button", { name: "Navigation entries: 1 of 1 on" }))
      .toBeVisible();
    await expect.element(resetButton).not.toBeInTheDocument();
  });
});

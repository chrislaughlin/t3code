import { OPTIONAL_NAVIGATION_ENTRIES } from "@t3tools/client-runtime/navigation-entries";
import * as Schema from "effect/Schema";
import { useLocalStorage } from "./useLocalStorage";

const HiddenNavigationEntries = Schema.Array(Schema.Literals(OPTIONAL_NAVIGATION_ENTRIES));
const DEFAULT_HIDDEN_ENTRIES: typeof HiddenNavigationEntries.Type = [];

export const SIDEBAR_FOOTER_ENTRIES = ["usage"] as const satisfies ReadonlyArray<
  (typeof OPTIONAL_NAVIGATION_ENTRIES)[number]
>;

export function useHiddenNavigationEntries() {
  const [stored, setStored] = useLocalStorage(
    "t3code.hiddenNavigationEntries",
    DEFAULT_HIDDEN_ENTRIES,
    HiddenNavigationEntries,
  );
  const hidden = stored.filter((entry) =>
    SIDEBAR_FOOTER_ENTRIES.some((footerEntry) => footerEntry === entry),
  );
  return [hidden, setStored] as const;
}

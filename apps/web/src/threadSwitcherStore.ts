import { create } from "zustand";

import { getWorkspaceFocusRequestVersion } from "./lib/workspaceFocus";
import { dispatchCommandPalette, setCommandPaletteOpeningListener } from "./commandPaletteStore";

interface ThreadSwitcherState {
  readonly open: boolean;
  readonly session: number;
}

export const useThreadSwitcherStore = create<ThreadSwitcherState>(() => ({
  open: false,
  session: 0,
}));

let returnFocus: { element: HTMLElement | null; href: string; focusRequest: number } | null = null;

setCommandPaletteOpeningListener(() => {
  const state = useThreadSwitcherStore.getState();
  if (!state.open) return;
  useThreadSwitcherStore.setState({ open: false, session: state.session });
});

export function setThreadSwitcherOpen(open: boolean): void {
  const state = useThreadSwitcherStore.getState();
  if (state.open === open) return;
  if (open) {
    returnFocus =
      typeof document === "undefined"
        ? null
        : {
            element: document.activeElement instanceof HTMLElement ? document.activeElement : null,
            href: window.location.href,
            focusRequest: getWorkspaceFocusRequestVersion(),
          };
    dispatchCommandPalette({ _tag: "SetOpen", open: false });
  }
  useThreadSwitcherStore.setState({
    open,
    session: open ? state.session + 1 : state.session,
  });
}

export function toggleThreadSwitcher(): void {
  setThreadSwitcherOpen(!useThreadSwitcherStore.getState().open);
}

/** Where the closing switcher should return focus, or `false` when navigation took it. */
export function getThreadSwitcherReturnFocus(): HTMLElement | boolean {
  if (
    !returnFocus ||
    window.location.href !== returnFocus.href ||
    getWorkspaceFocusRequestVersion() !== returnFocus.focusRequest
  ) {
    return false;
  }
  const { element } = returnFocus;
  return element?.isConnected && !element.matches(":disabled") ? element : true;
}

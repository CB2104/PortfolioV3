export type DesktopMenuState = Readonly<{
  mode: "closed" | "hover" | "pinned";
  destination: string;
}>;

export type DesktopMenuAction =
  | { type: "hover-open"; destination?: string }
  | { type: "select"; destination: string }
  | { type: "toggle" }
  | { type: "hover-close" }
  | { type: "close" };

export function desktopMenuReducer(state: DesktopMenuState, action: DesktopMenuAction): DesktopMenuState {
  switch (action.type) {
    case "hover-open":
      return { mode: state.mode === "pinned" ? "pinned" : "hover", destination: action.destination ?? state.destination };
    case "select":
      return { ...state, destination: action.destination };
    case "toggle":
      return { ...state, mode: state.mode === "closed" ? "pinned" : "closed" };
    case "hover-close":
      return state.mode === "hover" ? { ...state, mode: "closed" } : state;
    case "close":
      return state.mode === "closed" ? state : { ...state, mode: "closed" };
  }
}

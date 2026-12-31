/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Type/ReverseTerminalPhase.ts: ReverseTerminalPhase.
 *
 * @module Protocol/Reverse/Contract/Type/ReverseTerminalPhase
 */

// =========================================================================
// Extension pseudoterminal input/lifecycle reverse flow.
// =========================================================================
//
// State machine for one extension-owned pseudoterminal:
//
//   PTYTerminalCreated -> Input -> Resize/Selection -> CWDRequest
//     -> Shutdown -> Closed
//
// Invariants enforced here:
// - `$acceptTerminalOpened` records the terminal id and `$acceptTerminalClosed`
//   / `$acceptTerminalProcessExit` retire it; every id-targeted route below
//   answers `Cocoon:Reverse:UnknownTerminalID:<method>` for ids that were never
//   opened or were already closed.
// - `$acceptProcessInput` forwards to `ExtHostTerminalService.$acceptProcessInput`
//   so the ext host reaches `Pseudoterminal.handleInput` through
//   `ExtHostPseudoterminal.input`.
// - `$acceptProcessShutdown` forwards to `$acceptProcessShutdown`, whose
//   `ExtHostPseudoterminal.shutdown` calls `Pseudoterminal.close`.
// - `$acceptDefaultProfile` stores and forwards both profiles before the
//   ext host creates a terminal, so `getDefaultShell`/`getDefaultShellArgs`
//   resolve the workbench's default profile.
// - `$acceptTerminalSelection` / `$acceptTerminalShellType` /
//   `$acceptTerminalInteraction` update the ext host terminal state.
// - No route is an empty ack: every mapped method awaits the ext host proxy
//   call and propagates its result or failure.
//
// Both payload shapes are accepted: Mountain's positional arrays (the shape
// `localPty:*`/Sky xterm callers produce, e.g. `[id, data]`, `[id, cols, rows]`)
// and the workbench's object records (`{ id, ... }`). The native PTY path
// (`localPty:input` -> `TerminalProvider::SendTextToTerminal`) stays separate
// from this extension-PTY path; no native PTY is merged into the ext host.

/** Lifecycle phase of one extension-owned pseudoterminal. */

type TypeReverseTerminalPhase =
	| "PTYTerminalCreated"
	| "Input"
	| "Resize"
	| "Selection"
	| "CWDRequest"
	| "Shutdown"
	| "Closed";

export type { TypeReverseTerminalPhase as default };

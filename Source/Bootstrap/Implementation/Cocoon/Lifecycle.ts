/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Lifecycle.ts: extension-host lifecycle parity helpers.
 *
 * @module Bootstrap/Cocoon/Lifecycle
 *
 * ## Contract
 *
 * - `ExitCodeName(Code) -> string`: mirrors vanilla `ExtensionHostExitCode`:
 *   `55` -> `"VersionMismatch"`, `81` -> `"UnexpectedError"`, `> 128` ->
 *   `"Signal"`, otherwise `"Unexpected"`.
 * - `TerminationBudgetMs`: vanilla extension-host termination budget (`5000`).
 * - `ReconnectionGraceMs(Env?) -> number`: reads
 *   `VSCODE_RECONNECTION_GRACE_TIME` (non-negative integer ms; default `0`).
 * - `WatchParent(ParentPid, IntervalMs?, IsAlive?, OnGone?) -> () => void`:
 *   polls parent liveness (default `process.kill(pid, 0)`); calls `OnGone` once
 *   when the parent is gone and stops; returns a stop function. A pid `<= 0`
 *   or non-integer is a no-op.
 * - `TerminateChild(Child, BudgetMs?) -> () => void`: schedules
 *   `Child.kill("SIGKILL")` after `TerminationBudgetMs` (or `BudgetMs`), unrefs
 *   the timer, and clears it when the child emits `exit`; returns the clear
 *   function. Used by `Stdio.ts` after ending child stdin so the child gets the
 *   budget to exit gracefully before being killed.
 * - `MUST` be pure/testable helpers; `Stdio.ts` embeds the equivalent
 *   `VSCODE_PARENT_PID` watchdog in its child source and exits on stdin end.
 *
 * ## Limits
 *
 * - No process spawning; the caller wires the helper into its host lifecycle.
 * - `ExitCodeName` mirrors the two vanilla codes plus signal/unknown buckets;
 *   new upstream codes need updating alongside Rest `ExtensionHostExitCode`.
 *
 * The implementation lives in `Bootstrap/Implementation/Cocoon/Lifecycle/`;
 * this module is the compatibility barrel re-exporting the value and functions.
 */

export { default as TerminationBudgetMs } from "./Lifecycle/Value/TerminationBudgetMs.js";

export { default as ExitCodeName } from "./Lifecycle/Function/ExitCodeName.js";

export { default as ReconnectionGraceMs } from "./Lifecycle/Function/ReconnectionGraceMs.js";

export { default as WatchParent } from "./Lifecycle/Function/WatchParent.js";

export { default as TerminateChild } from "./Lifecycle/Function/TerminateChild.js";

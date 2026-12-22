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
 */

/** Vanilla extension-host termination budget in milliseconds. */
export const TerminationBudgetMs = 5000;

/** Maps a vanilla extension-host exit code to a stable name. */
export function ExitCodeName(Code: number): string {

	if (Code === 55) return "VersionMismatch";

	if (Code === 81) return "UnexpectedError";

	if (Code > 128) return "Signal";

	return "Unexpected";
}

/** Reads the reconnection grace window from the environment (ms). */
export function ReconnectionGraceMs(
	Env: NodeJS.ProcessEnv = process.env,
): number {

	const Raw = Env["VSCODE_RECONNECTION_GRACE_TIME"]?.trim();

	if (!Raw) return 0;

	const Value = Number(Raw);

	return Number.isInteger(Value) && Value >= 0 ? Value : 0;
}

/** Polls parent liveness and calls `OnGone` once when the parent disappears. */
export function WatchParent(
	ParentPid: number,

	IntervalMs: number = 1000,

	IsAlive: (Pid: number) => boolean = (Pid) => {
		try {
			process.kill(Pid, 0);

			return true;
		} catch {
			return false;
		}
	},

	OnGone: () => void = () => process.exit(0),
): () => void {

	if (!Number.isInteger(ParentPid) || ParentPid <= 0) return () => {};

	let Stopped = false;

	const Timer = setInterval(() => {
		if (Stopped) return;

		if (!IsAlive(ParentPid)) {
			Stopped = true;

			clearInterval(Timer);

			OnGone();
		}
	}, IntervalMs);

	Timer.unref?.();

	return () => {
		Stopped = true;

		clearInterval(Timer);
	};
}

/** Kills `Child` after the termination budget unless it exits first. */
export function TerminateChild(
	Child: {
		once(Event: string, Listener: () => void): void;

		kill(Signal?: NodeJS.Signals | number): boolean | void;
	},

	BudgetMs: number = TerminationBudgetMs,
): () => void {

	const Timer = setTimeout(() => {
		try {
			Child.kill("SIGKILL");
		} catch {}
	}, BudgetMs);

	Timer.unref?.();

	const Clear = (): void => {
		clearTimeout(Timer);
	};

	Child.once("exit", Clear);

	return Clear;
}

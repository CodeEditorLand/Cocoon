/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Child.ts: extension-host child variant.
 *
 * @module Bootstrap/Cocoon/Child
 *
 * ## Contract
 *
 * - `ChildEnvironment(Out, ParentPid?) -> Record<string, string>`: the child
 *   environment map - `LAND_VSCODE_OUT`, `VSCODE_EXTHOST_IPC_HOOK`,
 *   `VSCODE_PARENT_PID` and `_VSCODE_FILE_ROOT` - with `VSCODE_PARENT_PID`
 *   defaulting to the current process id.
 * - `RunChild(Out, ParentPid?) -> Promise<void>`: applies the child environment
 *   (`_VSCODE_FILE_ROOT`, `LAND_VSCODE_OUT`, `VSCODE_PARENT_PID`) and imports
 *   the vanilla `vs/workbench/api/node/extensionHostProcess.js` from `Out`; no
 *   listener, no `RPCProtocol` and no `MainContext` handlers.
 * - `MUST` be selected only when the route/hosting variant is `Child`
 *   (`LAND_EXTHOST_CHILD=1`); `Main.ts` delegates to it and returns.
 *
 * ## Limits
 *
 * - Imports the compiled extension host from the Rest output; it does not
 *   verify the entry exists before importing (the import error is explicit).
 * - Inherits the current `process.env` plus the child keys; no sandboxing.
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

/** Environment keys applied to the extension-host child process. */
export function ChildEnvironment(
	Out: string,

	ParentPid: number = process.pid,
): Record<string, string> {

	return {
		LAND_VSCODE_OUT: Out,

		VSCODE_EXTHOST_IPC_HOOK: process.env["VSCODE_EXTHOST_IPC_HOOK"] ?? "",

		VSCODE_PARENT_PID: String(ParentPid),

		_VSCODE_FILE_ROOT: Out,
	};
}

/** Runs the extension-host child variant against the resolved Rest output. */
export async function RunChild(
	Out: string,

	ParentPid: number = process.pid,
): Promise<void> {

	const Child = ChildEnvironment(Out, ParentPid);

	process.env["LAND_VSCODE_OUT"] = Child["LAND_VSCODE_OUT"]!;

	process.env["VSCODE_PARENT_PID"] = Child["VSCODE_PARENT_PID"]!;

	(globalThis as any)._VSCODE_FILE_ROOT = Out;

	await import(
		pathToFileURL(
			path.join(
				Out,

				"vs/workbench/api/node/extensionHostProcess.js",
			),
		).href
	);
}

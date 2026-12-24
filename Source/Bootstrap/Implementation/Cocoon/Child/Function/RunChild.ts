/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Child/Function/RunChild.ts: runs the extension-host child variant.
 *
 * @module Bootstrap/Cocoon/Child/Function/RunChild
 */

import path from "node:path";

import { pathToFileURL } from "node:url";

import ChildEnvironment from "./ChildEnvironment.js";

/** Runs the extension-host child variant against the resolved Rest output. */
export default (async (
	Out: string,

	ParentPid: number = process.pid,
): Promise<void> => {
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
});

/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Child/Function/ChildEnvironment.ts: child environment map.
 *
 * @module Bootstrap/Cocoon/Child/Function/ChildEnvironment
 */

import { ReadVSCodeExtensionHostIPCHook } from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

/** Environment keys applied to the extension-host child process. */
export default (
	Out: string,

	ParentPID: number = process.pid,
): Record<string, string> => {

	return {
		LAND_VSCODE_OUT: Out,

		VSCODE_EXTHOST_IPC_HOOK: ReadVSCodeExtensionHostIPCHook() ?? "",

		VSCODE_PARENT_PID: String(ParentPID),

		_VSCODE_FILE_ROOT: Out,
	};
};

/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Child/Function/ChildEnvironment.ts: child environment map.
 *
 * @module Bootstrap/Cocoon/Child/Function/ChildEnvironment
 */

/** Environment keys applied to the extension-host child process. */
export default (
	Out: string,

	ParentPid: number = process.pid,
): Record<string, string> => {

	return {
		LAND_VSCODE_OUT: Out,

		VSCODE_EXTHOST_IPC_HOOK: process.env["VSCODE_EXTHOST_IPC_HOOK"] ?? "",

		VSCODE_PARENT_PID: String(ParentPid),

		_VSCODE_FILE_ROOT: Out,
	};
};

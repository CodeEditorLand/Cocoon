/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Lifecycle/Function/ExitCodeName.ts: maps an exit code to a stable name.
 *
 * @module Bootstrap/Cocoon/Lifecycle/Function/ExitCodeName
 */

/** Maps a vanilla extension-host exit code to a stable name. */
export default (Code: number): string => {

	if (Code === 55) return "VersionMismatch";

	if (Code === 81) return "UnexpectedError";

	if (Code > 128) return "Signal";

	return "Unexpected";
};

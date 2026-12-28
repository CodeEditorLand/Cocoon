/**
 * # Cocoon/Source/Protocol/Reverse/Task/Function/NewTaskMirror.ts: NewTaskMirror.
 *
 * @module Protocol/Reverse/Task/Function/NewTaskMirror
 */

import type ReverseTaskMirror from "../../Contract/Interface/ReverseTaskMirror.js";

/** Creates an empty per-dispatcher task mirror. */

export default (): ReverseTaskMirror => {

	return {
		Executions: new Map(),

		Fetched: 0,

		Providers: new Map(),

		Tasks: new Map(),
	};
};

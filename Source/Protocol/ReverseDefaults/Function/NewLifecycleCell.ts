/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/NewLifecycleCell.ts: builds a fresh Running lifecycle cell.
 *
 * @module Protocol/ReverseDefaults/Function/NewLifecycleCell
 */

import { SystemClock } from "@codeeditorland/common/Target/Function/Clock.js";

import type LifecycleCell from "../Interface/LifecycleCell.js";

/** Builds a fresh `Running` lifecycle cell. */
export default (): LifecycleCell => {
	return {
		Method: null,

		Previous: null,

		SessionID: null,

		Since: SystemClock.WallMillis(),

		State: "Running",

		TerminateSent: false,

		Transitions: 0,
	};
};

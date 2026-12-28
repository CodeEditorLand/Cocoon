/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugActiveSessionOf.ts: DebugActiveSessionOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugActiveSessionOf
 */

import UnwrapValue from "../../Core/Identity/Function/UnwrapValue.js";

import DebugSessionDTOOf from "./DebugSessionDTOOf.js";

// =====================================================================
// Debug session active/custom-event notifications.
//
// ## Contract
//
// - `ExtHostDebugService$acceptDebugSessionActiveChanged` (notification) ->
//   `ExtHostDebugService.$acceptDebugSessionActiveChanged(sessionDto)`.
//   Mountain's `DebugProvider` sends `[sessionDto]` (or `[null]` when no
//   session is focused); a null/absent payload clears the active session with
//   `undefined`. The legacy alias `ExtHostDebug$onDidChangeActiveDebugSession`
//   maps to the same ext-host method.
// - `ExtHostDebugService$acceptDebugSessionCustomEvent` (notification) ->
//   `ExtHostDebugService.$acceptDebugSessionCustomEvent(sessionDto, event)`.
//   Mountain sends `[sessionDto, { event, body }]`; the event envelope is
//   forwarded as `{ event, body }`. The legacy alias
//   `ExtHostDebug$onDidReceiveDebugSessionCustomEvent` maps to the same
//   ext-host method.
// - Verified against the compiled Rest ext host
//   (`out/vs/workbench/api/common/extHostDebugService.js`):
//   `$acceptDebugSessionActiveChanged(sessionDto)` and
//   `$acceptDebugSessionCustomEvent(sessionDto, event)`; Mountain's
//   `Configuration/Source/Environment/DebugProvider.rs` emits both under the
//   `ExtHostDebugService$` prefix. Session DTOs are normalized by
//   `DebugSessionDTOOf` (`folderUri` becomes URI components for `URI.revive`).
// =====================================================================

/** Extracts the optional active debug-session DTO (`null` clears it). */

export default (Payload: any, Method: string): any => {

	let Raw = UnwrapValue(Payload);

	if (Raw && typeof Raw === "object" && !Array.isArray(Raw)) {
		if (Object.prototype.hasOwnProperty.call(Raw, "sessionDto")) {
			Raw = Raw.sessionDto;
		} else if (Object.prototype.hasOwnProperty.call(Raw, "session")) {
			Raw = Raw.session;
		}
	}

	if (
		Raw === null ||
		Raw === undefined ||
		(Array.isArray(Raw) && Raw.length === 0)
	) {
		return undefined;
	}

	return DebugSessionDTOOf(Raw, Method);
};

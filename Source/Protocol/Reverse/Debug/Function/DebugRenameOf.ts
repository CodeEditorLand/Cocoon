/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugRenameOf.ts: DebugRenameOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugRenameOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import DebugSessionDTOOf from "./DebugSessionDTOOf.js";

// =========================================================================
// END comments reverse callbacks, auth session/dynamic-provider
// callbacks and notebook search/execution callbacks
// =========================================================================

// ============================================================================
// Debug session rename callback.
//
// ## Contract
//
// - `ExtHostDebugService$acceptDebugSessionNameChanged` (notification, the
//   spelling Mountain's `Track::Effect::CreateEffectForRequest::Debug`
//   `setDebugSessionName` sends) and the vanilla bare alias
//   `$acceptDebugSessionNameChanged` -> `ExtHostDebugService.
//   $acceptDebugSessionNameChanged(sessionDto, name)`, verified against the
//   compiled `vs/workbench/api/common/extHostDebugService.js` (the ext host
//   resolves the session through `getSession(sessionDto)` and calls
//   `session._acceptNameChanged(name)`; compiled
//   `mainThreadDebugService.js` invokes it from `session.onDidChangeName`).
//   Payloads accept `[sessionDto, name]`, `{ sessionDto | session, name }` or
//   a single DTO carrying `name`; the session DTO is normalized by
//   `DebugSessionDTOOf` (the ext host needs `id` and `type` for an unknown
//   session) and a missing string `name` answers
//   `Cocoon:Reverse:MissingDebugSessionName:<method>`.
// ============================================================================

/** Extracts `(sessionDto, name)` for `$acceptDebugSessionNameChanged`. */

export default (
	Payload: any,

	Method: string,
): { Session: any; Name: string } => {

	let SessionRaw: any;

	let NameRaw: any;

	if (Array.isArray(Payload)) {
		SessionRaw = Payload[0];

		NameRaw = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		SessionRaw = Payload.sessionDto ?? Payload.session ?? Payload;

		NameRaw = Payload.name;
	} else {
		SessionRaw = Payload;

		NameRaw = undefined;
	}

	if (typeof NameRaw !== "string") {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDebugSessionName:${Method}`,
		);
	}

	return {
		Name: NameRaw,

		Session: DebugSessionDTOOf(SessionRaw, Method),
	};
};

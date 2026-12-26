/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/FocusDTOOf.ts: FocusDTOOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/FocusDTOOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts the debug focus DTO (`undefined` clears the active stack item). */

export default (Payload: any, Method: string): any => {

	const Raw =
		Payload &&
		typeof Payload === "object" &&
		Object.prototype.hasOwnProperty.call(Payload, "focus")

			? Payload.focus
			: Payload &&
				  typeof Payload === "object" &&
				  Object.prototype.hasOwnProperty.call(Payload, "focusDto")

				? Payload.focusDto
				: Payload;

	if (Raw === null || Raw === undefined) return undefined;

	if (typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidFocus:${Method}`,
		);
	}

	if (
		Raw.kind === undefined &&
		Raw.sessionId === undefined &&
		Raw.threadId === undefined &&
		Raw.frameId === undefined
	) {
		return undefined;
	}

	const SessionID =
		typeof Raw.sessionId === "string"
			? Raw.sessionId
			: typeof Raw.sessionId === "number"
				? String(Raw.sessionId)

				: "";

	const ThreadID = Number(Raw.threadId);

	const FrameID = Number(Raw.frameId);

	const Kind =
		Raw.kind === "thread"
			? "thread"
			: Raw.kind === "stackFrame"
				? "stackFrame"
				: undefined;

	if (!SessionID || !Number.isFinite(ThreadID) || ThreadID < 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidFocus:${Method}`,
		);
	}

	if (Kind === "thread") {
		return { kind: "thread", sessionId: SessionID, threadId: ThreadID };
	}

	if (
		Kind === "stackFrame" ||
		(Kind === undefined && Raw.frameId !== undefined)
	) {
		if (!Number.isFinite(FrameID) || FrameID < 0) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidFocus:${Method}`,
			);
		}

		return {
			frameId: FrameID,

			kind: "stackFrame",

			sessionId: SessionID,

			threadId: ThreadID,
		};
	}

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:InvalidFocus:${Method}`,
	);
};

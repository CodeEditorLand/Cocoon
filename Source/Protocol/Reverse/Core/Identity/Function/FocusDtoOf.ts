/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/FocusDtoOf.ts: FocusDtoOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/FocusDtoOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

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
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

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

	const SessionId =
		typeof Raw.sessionId === "string"
			? Raw.sessionId
			: typeof Raw.sessionId === "number"
				? String(Raw.sessionId)
				: "";

	const ThreadId = Number(Raw.threadId);

	const FrameId = Number(Raw.frameId);

	const Kind =
		Raw.kind === "thread"
			? "thread"
			: Raw.kind === "stackFrame"
				? "stackFrame"
				: undefined;

	if (!SessionId || !Number.isFinite(ThreadId) || ThreadId < 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidFocus:${Method}`,
		);
	}

	if (Kind === "thread") {
		return { kind: "thread", sessionId: SessionId, threadId: ThreadId };
	}

	if (
		Kind === "stackFrame" ||
		(Kind === undefined && Raw.frameId !== undefined)
	) {
		if (!Number.isFinite(FrameId) || FrameId < 0) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidFocus:${Method}`,
			);
		}

		return {
			frameId: FrameId,

			kind: "stackFrame",

			sessionId: SessionId,

			threadId: ThreadId,
		};
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:InvalidFocus:${Method}`,
	);
};

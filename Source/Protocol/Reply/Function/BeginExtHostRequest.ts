/**
 * # Cocoon/Source/Protocol/Reply/Function/BeginExtHostRequest.ts: records one incoming ext-host request and its correlation.
 *
 * @module Protocol/Reply/Function/BeginExtHostRequest
 */

import { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy/Constants.js";

import {
	CreateExtHostRequestContext,
	type ExtHostRequestContext,
} from "../Interface/ExtHostRequestContext.js";

import ReplyState from "../Value/ReplyState.js";

import CreateReplyError from "./CreateReplyError.js";

import PruneReplyState from "./PruneReplyState.js";

/** Records request ownership and returns its generation-fenced correlation context. */
export default (
	RequestID: number,

	MessageType: number,

	Method: string,

	RPCID?: number,

	Shape?: string,
): ExtHostRequestContext => {
	PruneReplyState();

	const Existing = ReplyState.Pending.get(RequestID);

	if (Existing && Existing.Generation !== ReplyState.Generation) {
		Existing.Cancel(
			CreateReplyError(
				ErrorCode.Unavailable,

				`Cocoon:ReplyRouting:StaleGeneration:${Existing.Surface}/${Existing.Method}`,

				{
					Method: Existing.Method,

					RequestID: String(RequestID),

					Surface: Existing.Surface,
				},

				"Unavailable",
			),
		);

		ReplyState.Pending.delete(RequestID);
	}

	ReplyState.Owned.set(RequestID, ReplyState.Clock.Uptime());

	ReplyState.Forwarded.delete(RequestID);

	return CreateExtHostRequestContext({
		Generation: ReplyState.Generation,

		MessageType,

		Method,

		RequestID,

		...(RPCID === undefined ? {} : { RPCID }),

		...(Shape === undefined ? {} : { Shape }),
	});
};

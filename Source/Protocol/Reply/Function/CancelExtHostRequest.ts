/**
 * # Cocoon/Source/Protocol/Reply/Function/CancelExtHostRequest.ts: cancels one pending renderer-reply wait.
 *
 * @module Protocol/Reply/Function/CancelExtHostRequest
 */

import { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy/Constants.js";

import ReplyState from "../Value/ReplyState.js";

import CreateReplyError from "./CreateReplyError.js";

/** Cancels a pending wait with `common.transport.cancelled`; false when none matches. */
export default (RequestID: number): boolean => {
	const Pending = ReplyState.Pending.get(RequestID);

	if (!Pending || Pending.Generation !== ReplyState.Generation) return false;

	Pending.Cancel(
		CreateReplyError(
			ErrorCode.Cancelled,

			`Cocoon:ReplyRouting:Cancelled:${Pending.Surface}/${Pending.Method}`,

			{
				Method: Pending.Method,

				RequestID: String(RequestID),

				Surface: Pending.Surface,
			},

			"Canceled",
		),
	);

	return true;
};

/**
 * # Cocoon/Source/Protocol/Reply/Function/CreateNoRendererError.ts: typed refusal for a stock-owned AwaitRenderer row with no renderer sink.
 *
 * @module Protocol/Reply/Function/CreateNoRendererError
 */

import { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy/Constants.js";

import CreateReplyError, { type ReplyRoutingError } from "./CreateReplyError.js";

import { RecordSurfaceRefusal } from "../../Ownership/SurfaceDescriptorOwnership.js";

/** Creates the typed refusal for a stock-owned call with no renderer relay sink. */
export default (Surface: string, Method: string): ReplyRoutingError => {
	RecordSurfaceRefusal(Surface, Method);

	return CreateReplyError(
		ErrorCode.Unavailable,

		`Cocoon:ReplyRouting:NoRendererSink:${Surface}/${Method}`,

		{
			Method,

			Surface,
		},

		"Unavailable",
	);
};

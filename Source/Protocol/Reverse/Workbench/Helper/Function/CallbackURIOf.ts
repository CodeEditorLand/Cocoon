/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Helper/Function/CallbackURIOf.ts: CallbackURIOf.
 *
 * @module Protocol/Reverse/Workbench/Helper/Function/CallbackURIOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import { NormalizeURI } from "../../../../InitData.js";

/** Normalizes an optional URI-shaped argument to URI components. */

export default (Value: any, Method: string): any => {

	if (Value === undefined || Value === null) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	const Uri = NormalizeURI(Value);

	if (Uri === undefined || Uri === null) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
};

/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Helper/Function/CallbackURIOf.ts: CallbackURIOf.
 *
 * @module Protocol/Reverse/Workbench/Helper/Function/CallbackURIOf
 */

import { NormalizeURI } from "../../../../InitData.js";

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Normalizes an optional URI-shaped argument to URI components. */

export default (Value: any, Method: string): any => {
	if (Value === undefined || Value === null) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingURI:${Method}`,
		);
	}

	const URI = NormalizeURI(Value);

	if (URI === undefined || URI === null) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingURI:${Method}`,
		);
	}

	return URI;
};

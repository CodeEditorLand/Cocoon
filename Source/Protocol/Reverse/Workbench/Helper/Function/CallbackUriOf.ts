/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Helper/Function/CallbackUriOf.ts: CallbackUriOf.
 *
 * @module Protocol/Reverse/Workbench/Helper/Function/CallbackUriOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import { NormalizeUri } from "../../../../InitData.js";

/** Normalizes an optional URI-shaped argument to URI components. */

export default (Value: any, Method: string): any => {
	if (Value === undefined || Value === null) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	const Uri = NormalizeUri(Value);

	if (Uri === undefined || Uri === null) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
};

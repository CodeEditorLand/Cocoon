/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/LanguageArgumentsOf.ts: LanguageArgumentsOf.
 *
 * @module Protocol/Reverse/Language/Function/LanguageArgumentsOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

/** Extracts Mountain's positional language-feature argument array. */

const Fn = function (Payload: any, Method: string): any[] {
	if (Array.isArray(Payload)) return Payload;

	if (Payload && typeof Payload === "object") {
		if (Array.isArray(Payload.arguments)) return Payload.arguments;

		if (Array.isArray(Payload.args)) return Payload.args;
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:InvalidArguments:${Method}`,
	);
};

export default Fn;

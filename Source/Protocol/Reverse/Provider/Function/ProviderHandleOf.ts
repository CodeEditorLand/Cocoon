/**
 * # Cocoon/Source/Protocol/Reverse/Provider/Function/ProviderHandleOf.ts: ProviderHandleOf.
 *
 * @module Protocol/Reverse/Provider/Function/ProviderHandleOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

/** Reads a required ext-host handle (number or numeric/string key). */

export default (Value: any, Method: string): any => {

	if (typeof Value === "number" && Number.isFinite(Value)) {
		return Value;
	}

	if (typeof Value === "string" && Value.length > 0) {
		const Numeric = Number(Value);

		return Number.isFinite(Numeric) && String(Numeric) === Value
			? Numeric
			: Value;
	}

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHandle:${Method}`,
	);
};

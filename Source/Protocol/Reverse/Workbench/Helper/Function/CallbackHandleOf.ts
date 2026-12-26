/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Helper/Function/CallbackHandleOf.ts: CallbackHandleOf.
 *
 * @module Protocol/Reverse/Workbench/Helper/Function/CallbackHandleOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Coerces a numeric handle (number or numeric string) for a workbench callback route. */

export default (Value: any, Method: string): number => {

	const Raw =
		typeof Value === "string" && /^\d+$/.test(Value)

			? Number(Value)

			: Value;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHandle:${Method}`,
	);
};

/**
 * # Cocoon/Source/Protocol/Reverse/Documents/FileOperation/Function/FileOperationOf.ts: FileOperationOf.
 *
 * @module Protocol/Reverse/Documents/FileOperation/Function/FileOperationOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Normalizes the FileOperation discriminant (number, numeric or name). */

export default (Payload: any): number => {

	const Raw = Array.isArray(Payload)

		? Payload[0]
		: (Payload?.operation ?? Payload?.kind);

	const Named: Record<string, number> = {
		copy: 3,

		create: 0,

		delete: 1,

		move: 2,

		rename: 2,

		write: 4,
	};

	if (typeof Raw === "string") {
		const Lowered = Raw.toLowerCase();

		if (Lowered in Named) {
			const NamedValue = Named[Lowered];

			if (NamedValue !== undefined) {
				return NamedValue;
			}
		}

		const Numeric = Number(Raw);

		if (Number.isInteger(Numeric) && Numeric >= 0 && Numeric <= 4) {
			return Numeric;
		}
	}

	if (
		typeof Raw === "number" &&
		Number.isInteger(Raw) &&
		Raw >= 0 &&
		Raw <= 4
	) {
		return Raw;
	}

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		"Cocoon:Reverse:MissingOperation:$onWillRunFileOperation",
	);
};

/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/FS/Function/FSNumberFieldOf.ts: FSNumberFieldOf.
 *
 * @module Protocol/Reverse/FileSystem/FS/Function/FSNumberFieldOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import FSRecordOf from "./FSRecordOf.js";

/** Extracts a numeric field (`pos`, `length`) from a file-system request. */

export default (
	Payload: any,

	Keys: string[],

	Method: string,

	Required: boolean,
): number => {

	const Record = FSRecordOf(Payload);

	let Raw: any;

	for (const Key of Keys) {
		if (Record[Key] !== undefined) {
			Raw = Record[Key];

			break;
		}
	}

	const Num =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^-?\d+$/.test(Raw)

				? Number(Raw)

				: NaN;

	if (!Number.isFinite(Num) || Num < 0) {
		if (!Required) return 0;

		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingArgument:${Method}:${Keys[0]}`,
		);
	}

	return Num;
};

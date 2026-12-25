/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Fs/Function/FsNumberFieldOf.ts: FsNumberFieldOf.
 *
 * @module Protocol/Reverse/FileSystem/Fs/Function/FsNumberFieldOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import FsRecordOf from "./FsRecordOf.js";

/** Extracts a numeric field (`pos`, `length`) from a file-system request. */

export default (
	Payload: any,

	Keys: string[],

	Method: string,

	Required: boolean,
): number => {
	const Record = FsRecordOf(Payload);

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

		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingArgument:${Method}:${Keys[0]}`,
		);
	}

	return Num;
};

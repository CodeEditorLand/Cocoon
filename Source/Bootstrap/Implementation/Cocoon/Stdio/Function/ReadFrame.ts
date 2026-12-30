/** Read one complete length-prefixed stdio frame from `Source`, or `undefined` when incomplete. */

import { LENGTH_PREFIX_HEADER_BYTES } from "@codeeditorland/common/Generated/TransportPolicy/Constants.js";

export interface Frame {

	readonly Payload: Uint8Array;

	readonly Rest: Buffer;
}

export default (Source: Buffer): Frame | undefined => {

	if (Source.length < LENGTH_PREFIX_HEADER_BYTES) return undefined;

	const Length = Source.readUInt32BE(0);

	if (Source.length < LENGTH_PREFIX_HEADER_BYTES + Length) return undefined;

	return {
		Payload: new Uint8Array(
			Source.subarray(
				LENGTH_PREFIX_HEADER_BYTES,

				LENGTH_PREFIX_HEADER_BYTES + Length,
			),
		),

		Rest: Source.subarray(LENGTH_PREFIX_HEADER_BYTES + Length),
	};
};

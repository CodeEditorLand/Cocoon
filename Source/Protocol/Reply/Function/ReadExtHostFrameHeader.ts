/**
 * # Cocoon/Source/Protocol/Reply/Function/ReadExtHostFrameHeader.ts: reads the RPCProtocol frame header without decoding the payload.
 *
 * @module Protocol/Reply/Function/ReadExtHostFrameHeader
 */

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

/** Typed body of one serialized RPCProtocol frame header Container row. */
export interface ExtHostFrameHeaderBody {
	readonly Type: number;

	readonly RequestID: number;

	readonly RPCID?: number;

	readonly Method?: string;
}

export interface ExtHostFrameHeaderKind extends Kind {
	readonly Body: ExtHostFrameHeaderBody;

	readonly Name: "ExtHostFrameHeader";

	readonly Facets: NoFacets;
}

/** Header fields of one serialized RPCProtocol frame Container row. */
export type ExtHostFrameHeader = Container<ExtHostFrameHeaderKind>;

const CreateExtHostFrameHeader = (
	Body: ExtHostFrameHeaderBody,
): ExtHostFrameHeader =>
	CreateContainer<ExtHostFrameHeaderKind>(
		`ExtHostFrameHeader:${Body.Type}:${Body.RequestID}`,

		Body,
	);

const Decoder = new TextDecoder();

const AsBytes = (Input: unknown): Uint8Array | undefined => {
	if (Input instanceof Uint8Array) return Input;

	if (Input instanceof ArrayBuffer) return new Uint8Array(Input);

	if (Input && typeof Input === "object") {
		const Buffer = (Input as { buffer?: unknown }).buffer;

		if (Buffer instanceof Uint8Array) return Buffer;

		if (Buffer instanceof ArrayBuffer) return new Uint8Array(Buffer);
	}

	return undefined;
};

/** Reads type, request ID, and for requests the rpcId and method name. */
export default (Input: unknown): ExtHostFrameHeader | undefined => {
	const Bytes = AsBytes(Input);

	if (!Bytes || Bytes.length < 5) return undefined;

	const Type = Bytes[0]!;

	const RequestID =
		Bytes[1]! * 0x1000000 +
		((Bytes[2]! << 16) | (Bytes[3]! << 8) | Bytes[4]!);

	if (Type >= 1 && Type <= 4) {
		const RPCID = Bytes.length > 5 ? Bytes[5] : undefined;

		let Method: string | undefined;

		if (Bytes.length > 6) {
			const Length = Bytes[6]!;

			if (Length > 0 && Bytes.length >= 7 + Length) {
				try {
					Method = Decoder.decode(Bytes.subarray(7, 7 + Length));
				} catch {
					/* swallow-policy: justified malformed header falls back to the RPCProtocol validator */
					Method = undefined;
				}
			}
		}

		return CreateExtHostFrameHeader({
			...(Method === undefined ? {} : { Method }),

			...(RPCID === undefined ? {} : { RPCID }),

			RequestID,

			Type,
		});
	}

	return CreateExtHostFrameHeader({ RequestID, Type });
};

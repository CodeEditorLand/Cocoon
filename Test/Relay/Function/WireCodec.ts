/**
 * # Cocoon/Test/Relay/Function/WireCodec.ts: test body proving the `GenericRequest`/`GenericResponse` wire codec round-trips.
 *
 * @module Test/Relay/Function/WireCodec
 */

import { expect } from "vitest";

import DecodeRequest from "../../../Source/Protocol/Relay/Function/Codec/DecodeRequest.js";

import DecodeResponse from "../../../Source/Protocol/Relay/Function/Codec/DecodeResponse.js";

import EncodeRequest from "../../../Source/Protocol/Relay/Function/Codec/EncodeRequest.js";

import EncodeResponse from "../../../Source/Protocol/Relay/Function/Codec/EncodeResponse.js";

import Frame from "../../../Source/Protocol/Relay/Function/Codec/Frame.js";

import Unframe from "../../../Source/Protocol/Relay/Function/Codec/Unframe.js";

/** Assert request/response round-trips, RPCError decoding and frame corruption refusals. */
export default (): void => {
	const Request = DecodeRequest(
		EncodeRequest(
			7,

			"executeCommand",

			Buffer.from('[{"title":"x"}]', "utf8"),
		),
	);

	expect(Request.RequestIdentifier).toBe(7);

	expect(Request.Method).toBe("executeCommand");

	expect(Request.Parameter.toString("utf8")).toBe('[{"title":"x"}]');

	const Success = DecodeResponse(
		EncodeResponse(9, Buffer.from('{"ok":true}', "utf8")),
	);

	expect(Success.RequestIdentifier).toBe(9);

	expect(Success.Result.toString("utf8")).toBe('{"ok":true}');

	expect(Success.Error).toBeUndefined();

	const Failure = DecodeResponse(
		EncodeResponse(11, Buffer.alloc(0), {
			Code: -32601,

			Message: "Method 'x' not found",
		}),
	);

	expect(Failure.Error?.Code).toBe(-32601);

	expect(Failure.Error?.Message).toBe("Method 'x' not found");

	const Framed = Frame(Buffer.from("hello", "utf8"));

	expect(Unframe(Framed)?.toString("utf8")).toBe("hello");

	expect(Unframe(Buffer.from([1, 0, 0]))).toBeUndefined();

	const Compressed = Buffer.from(Framed);

	Compressed[0] = 1;

	expect(() => Unframe(Compressed)).toThrow(
		"Relay:Frame:compressed_unsupported",
	);
};

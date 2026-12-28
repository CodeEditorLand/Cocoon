/**
 * # Cocoon/Test/Protocol/BoundaryCodec.test.ts: reverse/server/debug decoders use the shared boundary runtime.
 *
 * @module Test/Protocol/BoundaryCodec
 *
 * ## Contract
 *
 * - `ParseParameters` keeps empty/whitespace -> `undefined` and maps every
 *   boundary rejection (malformed, forbidden key, over-depth) to the same
 *   `InvalidArgument` `Cocoon:Reverse:InvalidJSON:<Method>` error before a
 *   handler runs.
 * - `DecodeExtensionHostMessage` keeps `InvalidJSON` for malformed text,
 *   `MissingData` for a non-object or non-array `data`, accepts unknown
 *   fields, and converts array entries with `Number(Value) & 0xff`.
 * - `ReadJSONBody` keeps the explicit `{}` default for an empty, malformed or
 *   boundary-rejected body and returns the decoded value otherwise.
 * - `MUST` fail on any violation; no silent skip.
 *
 * ## Limits
 *
 * - Exercises the decoders directly; no HTTP or extension-host process.
 */

import { Readable } from "node:stream";

import { describe, expect, it } from "vitest";

import ReadJSONBody from "../../Source/Debug/Server/Function/ReadJSONBody.js";

import ParseParameters from "../../Source/Protocol/Reverse/Core/Dispatch/Function/ParseParameters.js";

import DecodeExtensionHostMessage from "../../Source/Protocol/Server/Function/ExtHost/DecodeExtensionHostMessage.js";

import { gRPCStatus } from "../../Source/Protocol/Server.js";

const DeepJSON = (Depth: number): string =>
	"[".repeat(Depth) + "]".repeat(Depth);

const BodyOf = (...Parts: string[]): any =>
	Readable.from(Parts.map((Part) => Buffer.from(Part, "utf8")));

describe("Boundary codec migration", () => {
	it("ParseParameters keeps empty/whitespace as undefined and decodes valid JSON", () => {
		expect(ParseParameters("", "webview.message")).toBeUndefined();

		expect(ParseParameters("   ", "webview.message")).toBeUndefined();

		expect(
			ParseParameters('{"a":[1,null]}', "webview.message"),
		).toEqual({ a: [1, null] });

		expect(ParseParameters("null", "webview.message")).toBeNull();
	});

	it("ParseParameters maps boundary rejections to InvalidArgument InvalidJSON", () => {
		for (const Bad of [
			"{not-json",
			'{"__proto__":{"polluted":true}}',
			DeepJSON(80),
		]) {
			try {
				ParseParameters(Bad, "webview.message");

				expect.unreachable("boundary rejection must throw");
			} catch (Failure: unknown) {
				expect(Failure).toMatchObject({
					Status: gRPCStatus.InvalidArgument,

					message: "Cocoon:Reverse:InvalidJSON:webview.message",
				});
			}
		}
	});

	it("DecodeExtensionHostMessage decodes data bytes and keeps error codes", () => {
		expect(
			Array.from(
				DecodeExtensionHostMessage('{"data":[1,256,-1],"extra":true}'),
			),
		).toEqual([1, 0, 255]);

		try {
			DecodeExtensionHostMessage("{not-json");

			expect.unreachable("malformed JSON must throw");
		} catch (Failure: unknown) {
			expect(Failure).toMatchObject({
				Status: gRPCStatus.InvalidArgument,

				message: "Cocoon:Server:ExtensionHostMessage:InvalidJSON",
			});
		}

		for (const Missing of ["{}", "null", '{"data":1}']) {
			try {
				DecodeExtensionHostMessage(Missing);

				expect.unreachable("missing data must throw");
			} catch (Failure: unknown) {
				expect(Failure).toMatchObject({
					Status: gRPCStatus.InvalidArgument,

					message: "Cocoon:Server:ExtensionHostMessage:MissingData",
				});
			}
		}
	});

	it("ReadJSONBody keeps the {} default and returns decoded values", async () => {
		expect(await ReadJSONBody(BodyOf())).toEqual({});

		expect(await ReadJSONBody(BodyOf("{not-json"))).toEqual({});

		expect(await ReadJSONBody(BodyOf(DeepJSON(80)))).toEqual({});

		expect(await ReadJSONBody(BodyOf('{"js":"1+1"}'))).toEqual({
			js: "1+1",
		});
	});
});

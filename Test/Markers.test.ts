/**
 * # Cocoon/Test/Markers.test.ts: diagnostics marker reverse routes
 *
 * @module Test/Markers
 *
 * ## Contract
 *
 * - `$acceptMarkersChange` accepts vanilla `[[uriComponents, markers], ...]`,
 *   a single `[uriComponents, markers]` pair, and `{ data | entries | markers |
 *   changes }` wrappers, normalizing URIs and marker DTOs before calling
 *   `ExtHostDiagnostics.$acceptMarkersChange`.
 * - `$acceptDiagnosticsChanged` keeps accepting Mountain's legacy
 *   `{ owner, uris, entries }` payload; `uris` entries with no markers forward
 *   an empty marker array (a clear), and every changed URI is forwarded once
 *   with the last marker set winning.
 * - Malformed markers (empty message or non-object) are dropped without
 *   breaking the batch; markers missing positions/severity fall back to the
 *   vanilla defaults (`1` / `8`).
 * - `MUST` fail on any violation; no silent skip.
 *
 * ## Limits
 *
 * - Uses a fake RPC proxy that records calls; no compiled ext-host module is
 *   imported and no live gRPC transport is exercised.
 */

import { describe, expect, it } from "vitest";

import {
	CreateReverse,
	ReverseNotifications,
} from "../Source/Protocol/Reverse.js";

interface Call {

	Shape: string;

	Method: string;

	Args: any[];
}

const ExtHostContext: Record<string, { nid: number; sid: string }> = {

	ExtHostDiagnostics: { nid: 27, sid: "ExtHostDiagnostics" },
};

function FakeRPC(): { Calls: Call[]; getProxy(Identifier: any): any } {

	const Calls: Call[] = [];

	const Proxies = new Map<string, any>();

	for (const [Shape, Identifier] of Object.entries(ExtHostContext)) {
		Proxies.set(
			Identifier.sid,

			new Proxy(
				{},

				{
					get: (Target: any, Name: string | symbol) => {
						if (
							typeof Name !== "string" ||
							Name.charCodeAt(0) !== 36
						) {
							return Target[Name];
						}

						return async (...Args: any[]) => {
							Calls.push({ Args, Method: Name, Shape });

							return undefined;
						};
					},
				},
			),
		);
	}

	return {
		Calls,

		getProxy: (Identifier: any) => Proxies.get(Identifier.sid),
	};
}

const Uri = {
	authority: "",

	fragment: "",

	path: "/tmp/a.ts",

	query: "",

	scheme: "file",
};

const Marker = {
	code: "E1",

	endColumn: 7,

	endLineNumber: 2,

	message: "bad",

	severity: 4,

	source: "ts",

	startColumn: 3,

	startLineNumber: 2,

	tags: [1],
};

describe("diagnostics marker reverse routes", () => {
	it("declares the vanilla alias on ExtHostDiagnostics", () => {
		const Route = ReverseNotifications["$acceptMarkersChange"];

		expect(Route).toBeDefined();

		expect(Route.Shape).toBe("ExtHostDiagnostics");

		expect(Route.Proxy).toBe("$acceptMarkersChange");
	});

	it("forwards vanilla marker pairs with normalized markers", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$acceptMarkersChange",

			JSON.stringify([[Uri, [Marker]]]),
		);

		expect(RPC.Calls).toHaveLength(1);

		expect(RPC.Calls[0]!.Shape).toBe("ExtHostDiagnostics");

		expect(RPC.Calls[0]!.Method).toBe("$acceptMarkersChange");

		expect(RPC.Calls[0]!.Args).toEqual([
			[[Uri, [Marker]]],
		]);
	});

	it("accepts a single pair, data/entries wrappers and object entries", async () => {
		const Payloads = [
			[Uri, [Marker]],

			{ data: [[Uri, [Marker]]] },

			{ entries: [[Uri, [Marker]]] },

			{ entries: [{ uri: Uri, markers: [Marker] }] },
		];

		for (const Payload of Payloads) {
			const RPC = FakeRPC();

			const Reverse = CreateReverse(RPC, ExtHostContext);

			await Reverse.Notification(
				"$acceptMarkersChange",

				JSON.stringify(Payload),
			);

			expect(RPC.Calls).toHaveLength(1);

			expect(RPC.Calls[0]!.Args).toEqual([
				[[Uri, [Marker]]],
			]);
		}
	});

	it("forwards empty marker arrays as a clear", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$acceptMarkersChange",

			JSON.stringify([[Uri, []]]),
		);

		expect(RPC.Calls[0]!.Args).toEqual([[[Uri, []]]]);

		const Legacy = FakeRPC();

		const LegacyReverse = CreateReverse(Legacy, ExtHostContext);

		await LegacyReverse.Notification(
			"$acceptDiagnosticsChanged",

			JSON.stringify({ owner: "ts", uris: [Uri] }),
		);

		expect(Legacy.Calls).toHaveLength(1);

		expect(Legacy.Calls[0]!.Method).toBe("$acceptMarkersChange");

		expect(Legacy.Calls[0]!.Args).toEqual([[[Uri, []]]]);
	});

	it("forwards each changed URI once with the last marker set winning", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$acceptMarkersChange",

			JSON.stringify([
				[Uri, [Marker]],

				[Uri, [{ ...Marker, message: "second" }]],
			]),
		);

		const Pairs = RPC.Calls[0]!.Args[0];

		expect(Pairs).toHaveLength(1);

		expect(Pairs[0][0]).toEqual(Uri);

		expect(Pairs[0][1]).toHaveLength(1);

		expect(Pairs[0][1][0].message).toBe("second");
	});

	it("drops malformed markers and applies vanilla defaults", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$acceptMarkersChange",

			JSON.stringify([
				[
					Uri,
					[
						{ message: "" },

						null,

						{ message: "minimal" },
					],
				],
			]),
		);

		const Pairs = RPC.Calls[0]!.Args[0];

		expect(Pairs[0][1]).toEqual([
			{
				endColumn: 1,

				endLineNumber: 1,

				message: "minimal",

				severity: 8,

				startColumn: 1,

				startLineNumber: 1,
			},
		]);
	});

	it("skips entries with an unusable URI", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, ExtHostContext);

		await Reverse.Notification(
			"$acceptMarkersChange",

			JSON.stringify([
				[null, [Marker]],

				[Uri, [Marker]],
			]),
		);

		expect(RPC.Calls[0]!.Args[0]).toEqual([[Uri, [Marker]]]);
	});
});

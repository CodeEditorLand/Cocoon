/**
 * # Cocoon/Test/URIPathConsolidation.test.ts: shared URI converter, URI map-key and storage-text codec wiring.
 *
 * @module Test/URIPathConsolidation
 *
 * ## Contract
 *
 * - `NormalizeURI` delegates to the shared `NormalizeURIComponents` owner:
 *   Windows drive URL text, percent escapes, tagged `{external}`/`{href}` and
 *   native `{fsPath}` records all become the five-field component record.
 * - EditorFlow `KeyOf` and Reverse `DocumentKeyOf` return the same canonical
 *   `NormalizeURIKey` key for the same document URI, with the legacy tuple
 *   fallback only for records without a URI shape.
 * - The `$acceptValue` route persists JSON state text through the shared
 *   `EncodeStorageValue` owner: strings are quoted JSON, objects keep JSON
 *   text, and a non-storable value is persisted as `null`.
 *
 * ## Limits
 *
 * - Uses a fake RPC proxy; no live transport or ext-host module is exercised.
 */

import NormalizeURIKey from "@codeeditorland/common/Target/Function/NormalizeURIKey.js";

import { describe, expect, it } from "vitest";

import { NormalizeURI } from "../Source/Protocol/InitData.js";

import { CreateReverse } from "../Source/Protocol/Reverse.js";

import DocumentKeyOf from "../Source/Protocol/Reverse/Documents/Function/DocumentKeyOf.js";

import NormalizeWorkspaceURIValue from "../Source/Protocol/Reverse/Workspace/Accept/Function/NormalizeWorkspaceURIValue.js";

interface Call {

	Shape: string;

	Method: string;

	Args: any[];
}

function FakeRPC(): { Calls: Call[]; getProxy(Identifier: any): any } {

	const Calls: Call[] = [];

	const ExtHostContext: Record<string, { nid: number; sid: string }> = {
		ExtHostStorage: { nid: 35, sid: "ExtHostStorage" },
	};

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

describe("URI/path consolidation wiring", () => {
	it("NormalizeURI converts Windows drive URLs, percent escapes, tagged and fsPath records through the shared owner", () => {
		const Expected = {
			authority: "",

			fragment: "",

			path: "/D:/Developer/work/a b.ts",

			query: "",

			scheme: "file",
		};

		expect(NormalizeURI("file:///D%3A/Developer/work/a%20b.ts")).toEqual(
			Expected,
		);

		expect(
			NormalizeURI({ external: "file:///D:/Developer/work/a%20b.ts" }),
		).toEqual(Expected);

		expect(
			NormalizeURI({ href: "file:///D:/Developer/work/a%20b.ts" }),
		).toEqual(Expected);

		expect(NormalizeURI({ fsPath: "D:\\Developer\\work\\a b.ts" })).toEqual(
			Expected,
		);

		expect(
			NormalizeURI({
				authority: "SERVER",

				fragment: "L2",

				path: "/D%3A/a%20b.ts",

				query: "x=1",

				scheme: "FILE",
			}),
		).toEqual({
			authority: "SERVER",

			fragment: "L2",

			path: "/D%3A/a%20b.ts",

			query: "x=1",

			scheme: "FILE",
		});

		expect(NormalizeURI("not a uri")).toBe("not a uri");

		expect(
			NormalizeWorkspaceURIValue("D:\\Developer\\work\\a b.ts"),
		).toEqual(Expected);

		expect(NormalizeWorkspaceURIValue("/tmp/a b.ts")).toEqual({
			authority: "",

			fragment: "",

			path: "/tmp/a b.ts",

			query: "",

			scheme: "file",
		});

		expect(
			NormalizeWorkspaceURIValue({
				external: "file:///D:/Developer/work/a%20b.ts",
			}),
		).toEqual(Expected);
	});

	it("the document map key uses the shared canonical URI key", () => {
		const Shapes = [
			{
				authority: "",

				fragment: "",

				path: "/D:/Developer/work/a.ts",

				query: "",

				scheme: "file",
			},
			{ external: "file:///d%3A/Developer/work/a.ts" },
			{ href: "file:///D:/Developer/work/a.ts" },
			{ fsPath: "D:\\Developer\\work\\a.ts" },
		];

		for (const Shape of Shapes) {
			expect(DocumentKeyOf(Shape)).toBe("file:///d:/Developer/work/a.ts");

			expect(DocumentKeyOf(Shape)).toBe(NormalizeURIKey(Shape));
		}

		// Records without a recognized URI shape keep the legacy tuple fallback.
		const Opaque = { label: "x", scheme: "custom" };

		expect(DocumentKeyOf(Opaque)).toBe('["custom","","","",""]');
	});

	it("$acceptValue persists JSON state text through the shared storage encoder", async () => {
		const RPC = FakeRPC();

		const Reverse = CreateReverse(RPC, {
			ExtHostStorage: { nid: 35, sid: "ExtHostStorage" },
		});

		await Reverse.Notification(
			"$acceptValue",

			JSON.stringify({
				key: "memento",
				shared: true,
				value: "hello",
			}),
		);

		await Reverse.Notification(
			"$acceptValue",

			JSON.stringify({
				key: "memento",
				shared: false,
				value: { a: 1 },
			}),
		);

		await Reverse.Notification(
			"$acceptValue",

			JSON.stringify({ key: "memento", shared: true }),
		);

		expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
			[
				"ExtHostStorage.$acceptValue",

				"ExtHostStorage.$acceptValue",

				"ExtHostStorage.$acceptValue",
			],
		);

		expect(RPC.Calls[0]!.Args).toEqual([true, "memento", '"hello"']);

		expect(RPC.Calls[1]!.Args).toEqual([false, "memento", '{"a":1}']);

		expect(RPC.Calls[2]!.Args).toEqual([true, "memento", "null"]);
	});
});

/**
 * # Cocoon/Test/Protocol/ReactorProtocolParity.test.ts: cross-language parity with the Rust reactor protocol catalog.
 *
 * @module Test/Protocol/ReactorProtocolParity
 *
 * ## Contract
 *
 * - Reads the checked-in generated Mountain transport manifest
 *   (`Element/Mountain/Configuration/Generated/Transport/Manifest.rs`) and
 *   derives every `Reverse/...` entry's declared kind, shape and handler wire.
 * - Every manifest reverse entry (655: 546 `$` method wires and 109 legacy
 *   sender spellings such as `quickInput.*`/`scm.*`) is present in the
 *   effective rows (generated `ReverseRoutes` overlaid by `RetainedRoutes`)
 *   with the same `Key` and `Shape`, and is dispatchable through the derived
 *   `ReverseRegistry` table for its kind (with the same handler identity as
 *   the live hand table). The four pinned `$accept*Changed` rows are declared
 *   `Request` by the Rust transport manifest but `Notification` by the sender
 *   scan (`SendDocumentMetadata` calls `SendNotificationToSideCar`);
 *   `ExtHostDebug$sendDAPRequest` is declared `Notification` by the manifest
 *   but sent as a Request through `DebugProvider/SendDebugRequest`; Cocoon
 *   dispatches them with the sender-scan kind and rejects any other kind
 *   drift.
 * - The Rust `Provider_Reverse_Request_Wires` list
 *   (`ExtHostChatProvider$provideLanguageModelChatInfo`,
 *   `ExtHostChatProvider$isFileIgnored`,
 *   `ExtHostLanguageModelTools$invokeTool`,
 *   `ExtHostEmbeddings$provideEmbeddings`,
 *   `ExtHostAiEmbeddingVector$provideAiEmbeddingVector`,
 *   `ExtHostAiSettingsSearch$startSearch`) is a manifest request on each
 *   protocol and is exposed by the derived `Requests` table; the same holds
 *   for the nine `ExtHostAuthentication` requests and the six
 *   `ExtHostComments` requests, while the two authentication notifications and
 *   `ExtHostComments$deleteCommentThread` stay in `Notifications` only.
 * - `ExtHostAiSettingsSearch$startSearch` (and its legacy bare alias
 *   `$startSearch`) dispatch through the hand `StartSearchRoute` to
 *   `ExtHostAiSettingsSearch.$startSearch(handle, query, option, token)`.
 * - `MUST` stay deterministic and static: reads the checked-in generated Rust
 *   manifest and generated TS routes; no server, RPC or extension host is
 *   started.
 *
 * ## Limits
 *
 * - The manifest reader is a line-oriented extractor for the generated
 *   `Entry::Entry` layout, not a Rust parser; the generated TS manifest is
 *   trusted for the rows it already carries and `ReverseAudit.test.ts` covers
 *   the Rest protocol-facts direction.
 * - The manifest only lists transport-declared reverse wires; hand-table-only
 *   and policy-only rows are covered by `ReverseRoutes.test.ts` and
 *   `ReverseRegistry.test.ts`.
 */

import fs from "node:fs";

import path from "node:path";

import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
	CancellationTokenStub,
	CreateReverse,
	RetainedRoutes,
	ReverseNotifications,
	ReverseRegistry,
	ReverseRequests,
} from "../../Source/Protocol/Reverse.js";

import { ReverseRoutes } from "../../Source/Protocol/Generated/ReverseRoutes.js";

/** One generated reverse-route row, reduced to the audited fields. */
interface Row {
	readonly Family: string;

	readonly HandlerId: string;

	readonly Key: string;

	readonly Kind: "Notification" | "Request";

	readonly Proxy: string;

	readonly Shape: string;

	readonly Source: string;
}

/** One `Reverse/...` entry parsed from the Rust transport manifest. */
interface ManifestEntry {
	readonly Id: string;

	readonly Kind: "Notification" | "Request";

	readonly Shape: string;

	readonly Wire: string;
}

const Here = path.dirname(fileURLToPath(import.meta.url));

const Cocoon = path.resolve(Here, "../..");

const Workspace = path.resolve(Cocoon, "../..");

const MountainManifest = path.join(
	Workspace,

	"Element/Mountain/Configuration/Generated/Transport/Manifest.rs",
);

const Rows = ReverseRoutes as readonly Row[];

const RetainedKeys = new Set(RetainedRoutes.map((Each) => Each.Key));

/** Generated rows with the live retained overlay applied by key. */
const EffectiveRows: readonly Row[] = [
	...Rows.filter((Each) => !RetainedKeys.has(Each.Key)),

	...RetainedRoutes,
];

/** Manifest rows whose Rust `/Request` spelling is a sender-scan notification. */
const SenderScanNotifications = [
	"$acceptDirtyStateChanged",

	"$acceptEncodingChanged",

	"$acceptModelLanguageChanged",

	"$acceptReadonlyStateChanged",
];

/** Manifest rows whose Rust `/Notification` spelling is a sender-scan request. */
const SenderScanRequests = ["ExtHostDebug$sendDAPRequest"];

/** Extracts every `Reverse/...` entry from the generated Rust manifest. */
function ReadManifestReverseEntries(): ManifestEntry[] {
	const Lines = fs.readFileSync(MountainManifest, "utf8").split(/\r?\n/);

	const Entries: ManifestEntry[] = [];

	for (let Index = 0; Index < Lines.length; Index++) {
		const Id = /^\s*String::from\("(Reverse\/[^"]+)"\)/.exec(
			Lines[Index] ?? "",
		);

		if (!Id) continue;

		const Value = Id[1]!;

		let Shape = "";

		let Wire = "";

		for (
			let Next = Index + 1;
			Next < Math.min(Index + 24, Lines.length);
			Next++
		) {
			const Line = Lines[Next] ?? "";

			if (!Shape) {
				const Match = /ShapeRef::New\("([^"]+)"/.exec(Line);

				if (Match) Shape = Match[1]!;
			}

			if (!Wire) {
				const Match = /HandlerRef::New\("([^"]+)"/.exec(Line);

				if (Match) Wire = Match[1]!;
			}

			if (Line.includes("EffectClaim :")) break;
		}

		Entries.push({
			Id: Value,

			Kind: Value.endsWith("/Request") ? "Request" : "Notification",

			Shape,

			Wire,
		});
	}

	return Entries;
}

/** Finds the generated rows that declare one manifest entry's wire. */
function RowsFor(Entry: ManifestEntry): Row[] {
	return EffectiveRows.filter(
		(Row) => Row.Key === Entry.Wire && Row.Shape === Entry.Shape,
	);
}

const ManifestEntries = ReadManifestReverseEntries();

const MethodWires = ManifestEntries.filter((Entry) => Entry.Wire.includes("$"));

const LegacyWires = ManifestEntries.filter(
	(Entry) => !Entry.Wire.includes("$"),
);

const ProtocolRequestWires = [
	"ExtHostChatProvider$provideLanguageModelChatInfo",

	"ExtHostChatProvider$isFileIgnored",

	"ExtHostLanguageModelTools$invokeTool",

	"ExtHostEmbeddings$provideEmbeddings",

	"ExtHostAiEmbeddingVector$provideAiEmbeddingVector",

	"ExtHostAiSettingsSearch$startSearch",
];

const AuthenticationRequests = [
	"ExtHostAuthentication$getSession",

	"ExtHostAuthentication$getAccounts",

	"ExtHostAuthentication$getSessions",

	"ExtHostAuthentication$createSession",

	"ExtHostAuthentication$removeSession",

	"ExtHostAuthentication$getSessionsFromChallenges",

	"ExtHostAuthentication$createSessionFromChallenges",

	"ExtHostAuthentication$registerDynamicAuthProvider",

	"ExtHostAuthentication$registerXaaAuthProvider",
];

const AuthenticationNotifications = [
	"ExtHostAuthentication$onDidChangeDynamicAuthProviderTokens",

	"ExtHostAuthentication$onDidUnregisterAuthenticationProvider",
];

const CommentsRequests = [
	"ExtHostComments$provideCommentingRanges",

	"ExtHostComments$createCommentThreadTemplate",

	"ExtHostComments$updateCommentThreadTemplate",

	"ExtHostComments$updateCommentThread",

	"ExtHostComments$setActiveComment",

	"ExtHostComments$toggleReaction",
];

const CommentsNotifications = ["ExtHostComments$deleteCommentThread"];

describe("Cocoon parity with the Rust reactor protocol catalog", () => {
	it("reads the generated Mountain manifest reverse entries", () => {
		expect(ManifestEntries.length, "manifest reverse entries").toBe(655);

		expect(MethodWires.length, "manifest method wires").toBe(546);

		expect(LegacyWires.length, "manifest legacy sender wires").toBe(109);

		for (const Entry of ManifestEntries) {
			expect(Entry.Shape.length, `${Entry.Id} shape`).toBeGreaterThan(0);

			expect(Entry.Wire.length, `${Entry.Id} wire`).toBeGreaterThan(0);
		}
	});

	it("registers every manifest reverse wire in the generated rows and derived registry", () => {
		const Missing: string[] = [];

		const KindDrift: string[] = [];

		const Undispatchable: string[] = [];

		for (const Entry of ManifestEntries) {
			const Matches = RowsFor(Entry);

			if (Matches.length === 0) {
				Missing.push(`${Entry.Id} (${Entry.Shape} ${Entry.Wire})`);

				continue;
			}

			const SameKind = Matches.filter((Row) => Row.Kind === Entry.Kind);

			if (SameKind.length === 0) {
				KindDrift.push(
					`${Entry.Wire}: manifest ${Entry.Kind} vs generated ${Matches.map((Row) => Row.Kind).join(",")}`,
				);

				continue;
			}

			for (const Row of SameKind) {
				const Table =
					Row.Kind === "Request"
						? ReverseRegistry.Requests
						: ReverseRegistry.Notifications;

				const Hand =
					Row.Kind === "Request"
						? ReverseRequests[Row.Key]
						: ReverseNotifications[Row.Key];

				if (!Table[Row.Key] || Table[Row.Key] !== Hand) {
					Undispatchable.push(`${Row.Key} (${Row.Kind})`);
				}
			}
		}

		expect(Missing, "manifest wires without a generated TS row").toEqual(
			[],
		);

		expect(
			KindDrift.sort(),

			"manifest/effective kind drift",
		).toEqual(
			[
				...SenderScanNotifications.map(
					(Key) =>
						`${Key}: manifest Request vs generated Notification`,
				),

				...SenderScanRequests.map(
					(Key) =>
						`${Key}: manifest Notification vs effective Request`,
				),
			].sort(),
		);

		expect(
			Undispatchable,

			"generated rows absent from the derived dispatch registry",
		).toEqual([]);
	});

	it("dispatches the pinned provider reverse-request wires as requests", () => {
		for (const Wire of [
			...ProtocolRequestWires,
			...AuthenticationRequests,
			...CommentsRequests,
		]) {
			expect(
				ManifestEntries.find(
					(Each) => Each.Wire === Wire && Each.Kind === "Request",
				),

				`${Wire} manifest request entry`,
			).toBeDefined();

			expect(
				Rows.find(
					(Each) => Each.Key === Wire && Each.Kind === "Request",
				),

				`${Wire} generated request row`,
			).toBeDefined();

			expect(
				ReverseRegistry.Requests[Wire],

				`${Wire} derived request handler`,
			).toBeDefined();

			expect(
				ReverseRegistry.Requests[Wire],

				`${Wire} derived request handler identity`,
			).toBe(ReverseRequests[Wire]);

			expect(
				ReverseRegistry.Notifications[Wire],

				`${Wire} must not be dispatchable as a notification`,
			).toBeUndefined();
		}
	});

	it("keeps protocol notifications out of the request table", () => {
		for (const Wire of [
			...AuthenticationNotifications,
			...CommentsNotifications,
		]) {
			expect(
				ManifestEntries.find(
					(Each) =>
						Each.Wire === Wire && Each.Kind === "Notification",
				),

				`${Wire} manifest notification entry`,
			).toBeDefined();

			expect(
				Rows.find(
					(Each) => Each.Key === Wire && Each.Kind === "Notification",
				),

				`${Wire} generated notification row`,
			).toBeDefined();

			expect(
				ReverseRegistry.Notifications[Wire],

				`${Wire} derived notification handler`,
			).toBe(ReverseNotifications[Wire]);

			expect(
				ReverseRegistry.Requests[Wire],

				`${Wire} must not be dispatchable as a request`,
			).toBeUndefined();
		}
	});

	it("dispatches ExtHostAiSettingsSearch startSearch to the ext-host proxy", async () => {
		const Calls: Array<{
			Args: any[];

			Identifier: any;

			Method: string;
		}> = [];

		const Reverse = CreateReverse(
			{
				getProxy: (Identifier: any) =>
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
									Calls.push({
										Args,
										Identifier,
										Method: Name,
									});

									return [{ score: 1, uri: "file:///a.ts" }];
								};
							},
						},
					),
			},

			{
				ExtHostAiSettingsSearch: { sid: "ExtHostAiSettingsSearch" },
			},
		);

		const Result = await Reverse.Request(
			"ExtHostAiSettingsSearch$startSearch",

			JSON.stringify([
				"handle-1",

				"needle",

				{ embeddingsOnly: true, limit: 3 },
			]),
		);

		expect(JSON.parse(Result)).toEqual([{ score: 1, uri: "file:///a.ts" }]);

		expect(Calls).toHaveLength(1);

		expect(Calls[0]!.Identifier).toEqual({
			sid: "ExtHostAiSettingsSearch",
		});

		expect(Calls[0]!.Method).toBe("$startSearch");

		expect(Calls[0]!.Args).toEqual([
			"handle-1",

			"needle",

			{ embeddingsOnly: true, limit: 3 },

			CancellationTokenStub,
		]);

		const Alias = await Reverse.Request(
			"$startSearch",

			JSON.stringify({ handle: "handle-2", query: "other" }),
		);

		expect(JSON.parse(Alias)).toEqual([{ score: 1, uri: "file:///a.ts" }]);

		expect(Calls).toHaveLength(2);

		expect(Calls[1]!.Method).toBe("$startSearch");

		expect(Calls[1]!.Args).toEqual([
			"handle-2",

			"other",

			{ embeddingsOnly: false, limit: 5 },

			CancellationTokenStub,
		]);
	});
});

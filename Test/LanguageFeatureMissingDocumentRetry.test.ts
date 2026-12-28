/**
 * # Cocoon/Test/LanguageFeatureMissingDocumentRetry.test.ts: document-relay readiness and transient missing-document provider retry.
 *
 * @module Test/LanguageFeatureMissingDocumentRetry
 *
 * ## Contract
 *
 * - `RetryMissingDocument` retries a provider invocation only when it rejects
 *   with the ext host's `Unable to retrieve document from URI` error, waits
 *   between attempts and rethrows after its budget.
 * - Other errors are rethrown immediately without a retry.
 * - `LanguageFeatureRequests()` routes wait (bounded) until the renderer's
 *   `$acceptDocumentsAndEditorsDelta` frame for the provider's resource has
 *   been written to the ext-host socket, so the ext host has the document
 *   before the provider request reads it; they also route the proxy call
 *   through `RetryMissingDocument` as a safety net.
 * - `SendToExtHost` queues document deltas until `MarkExtHostReady` flushes
 *   them; only a flushed frame marks its documents delivered. A removed
 *   document drops that state again.
 */

import { beforeEach, describe, expect, it } from "vitest";

import LanguageFeatureRequests from "../Source/Protocol/Reverse/Language/Feature/Function/LanguageFeatureRequests.js";

import RetryMissingDocument from "../Source/Protocol/Reverse/Language/Feature/Function/RetryMissingDocument.js";

import AttachExtHost from "../Source/Protocol/Server/Function/ExtHost/AttachExtHost.js";

import DetachExtHost from "../Source/Protocol/Server/Function/ExtHost/DetachExtHost.js";

import {
	ConfirmDeliveredRelayedFrame,
	KeyOfRelayedDocument,
	ResetDocumentRelayReadiness,
	WaitForRelayedDocument,
} from "../Source/Protocol/Server/Function/ExtHost/DocumentRelayReadiness.js";

import MarkExtHostReady from "../Source/Protocol/Server/Function/ExtHost/MarkExtHostReady.js";

import SendToExtHost from "../Source/Protocol/Server/Function/ExtHost/SendToExtHost.js";

import State from "../Source/Protocol/Server/Value/State.js";

const MissingDocumentError = (Resource: string): Error =>
	new Error(`Unable to retrieve document from URI '${Resource}'`);

/** Builds one RPCProtocol `$acceptDocumentsAndEditorsDelta` frame (JSON args). */
function DocumentDeltaFrame(
	Added: any[],

	Removed: any[] = [],
): Uint8Array {

	const Encoder = new TextEncoder();

	const MethodBytes = Encoder.encode("$acceptDocumentsAndEditorsDelta");

	const ArgsBytes = Encoder.encode(
		JSON.stringify([
			{
				addedDocuments: Added.map((Uri) => ({ uri: Uri })),

				removedDocuments: Removed,
			},
		]),
	);

	const Frame = new Uint8Array(7 + MethodBytes.length + 4 + ArgsBytes.length);

	Frame[0] = 1; // RequestJSONArgs

	Frame[4] = 1; // req id

	Frame[5] = 1; // rpcId

	Frame[6] = MethodBytes.length;

	Frame.set(MethodBytes, 7);

	const ArgsOffset = 7 + MethodBytes.length;

	Frame[ArgsOffset] = (ArgsBytes.length >>> 24) & 0xff;

	Frame[ArgsOffset + 1] = (ArgsBytes.length >>> 16) & 0xff;

	Frame[ArgsOffset + 2] = (ArgsBytes.length >>> 8) & 0xff;

	Frame[ArgsOffset + 3] = ArgsBytes.length & 0xff;

	Frame.set(ArgsBytes, ArgsOffset + 4);

	return Frame;
}

const Sleep = (Milliseconds: number): Promise<void> =>
	new Promise((Resolve) => setTimeout(Resolve, Milliseconds));

const FileURI = (Path: string): any => ({
	authority: "",

	fragment: "",

	path: Path,

	query: "",

	scheme: "file",
});

const TaggedFileURI = (Path: string): any => ({
	$mid: 1,

	external: Path,
});

beforeEach(() => {
	DetachExtHost();

	ResetDocumentRelayReadiness();

	State.ExtHost = undefined;

	State.ExtHostReady = false;

	State.PendingExtHostFrames = [];

	State.PendingExtHostBytes = 0;
});

describe("RetryMissingDocument", () => {
	it("retries a transient missing-document failure until the provider succeeds", async () => {
		let Calls = 0;

		const Result = await RetryMissingDocument(
			async () => {
				Calls++;

				if (Calls < 3) throw MissingDocumentError("file:///a.ts");

				return "provider-result";
			},

			500,

			5,
		);

		expect(Result).toBe("provider-result");

		expect(Calls).toBe(3);
	});

	it("rethrows non-missing-document failures immediately without retrying", async () => {
		let Calls = 0;

		await expect(
			RetryMissingDocument(
				async () => {
					Calls++;

					throw new Error("provider exploded");
				},

				500,

				5,
			),
		).rejects.toThrow("provider exploded");

		expect(Calls).toBe(1);
	});

	it("gives up after the budget when the document never arrives", async () => {
		let Calls = 0;

		await expect(
			RetryMissingDocument(
				async () => {
					Calls++;

					throw MissingDocumentError("file:///never.ts");
				},

				60,

				10,
			),
		).rejects.toThrow("Unable to retrieve document from URI");

		expect(Calls).toBeGreaterThan(1);
	});

	it("caps attempts with exponential backoff so a missing document cannot storm the provider log", async () => {
		let Calls = 0;

		await expect(
			RetryMissingDocument(
				async () => {
					Calls++;

					throw MissingDocumentError("file:///gone.ts");
				},

				400,

				80,
			),
		).rejects.toThrow("Unable to retrieve document from URI");

		// Attempts at 0, 80, 240 and 560 ms: four attempts total, not 75.
		expect(Calls).toBeLessThanOrEqual(4);

		expect(Calls).toBeGreaterThanOrEqual(2);
	});
});

describe("document relay readiness", () => {
	it("matches renderer URI components and Mountain tagged external URIs", () => {
		expect(KeyOfRelayedDocument(FileURI("/d:/Developer/work/a.ts"))).toBe(
			KeyOfRelayedDocument(
				TaggedFileURI("file:///d%3A/Developer/work/a.ts"),
			),
		);

		expect(KeyOfRelayedDocument(FileURI("/D:/Developer/work/a.ts"))).toBe(
			KeyOfRelayedDocument(
				TaggedFileURI("file:///d%3A/Developer/work/a.ts"),
			),
		);
	});

	it("queued deltas become delivered only after MarkExtHostReady flushes them", async () => {
		const Frames: Uint8Array[] = [];

		AttachExtHost({
			OnData: () => {},

			Send: (Bytes: Uint8Array) => Frames.push(Uint8Array.from(Bytes)),
		});

		const Frame = DocumentDeltaFrame([FileURI("/d:/Developer/work/a.ts")]);

		expect(SendToExtHost(Frame)).toBe(true);

		const Key = KeyOfRelayedDocument(
			TaggedFileURI("file:///d%3A/Developer/work/a.ts"),
		)!;

		// Attached but not ready: the frame is queued, not written to the ext host.
		expect(await WaitForRelayedDocument(Key, 30)).toBe("Unknown");

		expect(Frames).toEqual([]);

		MarkExtHostReady();

		expect(Frames).toHaveLength(1);

		expect(await WaitForRelayedDocument(Key, 30)).toBe("Delivered");
	});

	it("a removed document drops delivered state again", async () => {
		const Key = KeyOfRelayedDocument(
			TaggedFileURI("file:///d%3A/Developer/work/a.ts"),
		)!;

		ConfirmDeliveredRelayedFrame(
			DocumentDeltaFrame([FileURI("/d:/Developer/work/a.ts")]),
		);

		expect(await WaitForRelayedDocument(Key, 30)).toBe("Delivered");

		ConfirmDeliveredRelayedFrame(
			DocumentDeltaFrame([], [FileURI("/d:/Developer/work/a.ts")]),
		);

		expect(await WaitForRelayedDocument(Key, 30)).toBe("Removed");
	});
});

describe("language-feature reverse routes wait for the document delta", () => {
	it("dispatches document symbols only after the delta frame is delivered", async () => {
		const Route = LanguageFeatureRequests()["$provideDocumentSymbols"]!;

		expect(Route).toBeDefined();

		let ProviderCalls = 0;

		const State: any = {
			ExtHostContext: {
				ExtHostLanguageFeatures: "ExtHostLanguageFeaturesShape",
			},

			RPC: {
				getProxy: () => ({
					$provideDocumentSymbols: async () => {
						ProviderCalls++;

						return [{ kind: 12, name: "symbol" }];
					},
				}),
			},
		};

		const Running = Route.Run(
			[7, TaggedFileURI("file:///d%3A/Developer/work/a.ts")],

			State,
		);

		await Sleep(40);

		// The provider request arrived before the renderer's delta: it waits
		// instead of reaching the ext host without a document.
		expect(ProviderCalls).toBe(0);

		ConfirmDeliveredRelayedFrame(
			DocumentDeltaFrame([FileURI("/d:/Developer/work/a.ts")]),
		);

		expect(await Running).toEqual([{ kind: 12, name: "symbol" }]);

		expect(ProviderCalls).toBe(1);
	});

	it("returns document symbols after a transient missing-document retry", async () => {
		ConfirmDeliveredRelayedFrame(
			DocumentDeltaFrame([FileURI("/d:/Developer/work/a.ts")]),
		);

		const Route = LanguageFeatureRequests()["$provideDocumentSymbols"]!;

		let ProviderCalls = 0;

		const State: any = {
			ExtHostContext: {
				ExtHostLanguageFeatures: "ExtHostLanguageFeaturesShape",
			},

			RPC: {
				getProxy: () => ({
					$provideDocumentSymbols: async () => {
						ProviderCalls++;

						if (ProviderCalls < 2)

							throw MissingDocumentError("file:///a.ts");

						return [{ kind: 12, name: "symbol" }];
					},
				}),
			},
		};

		const Result = await Route.Run(
			[7, TaggedFileURI("file:///d%3A/Developer/work/a.ts")],

			State,
		);

		expect(ProviderCalls).toBe(2);

		expect(Result).toEqual([{ kind: 12, name: "symbol" }]);
	});

	it("skips the ext-host provider for a removed preview document instead of storming failures", async () => {
		ConfirmDeliveredRelayedFrame(
			DocumentDeltaFrame([FileURI("/d:/Developer/work/src/math.js")]),
		);

		// Opening the next preview replaces math.js: the renderer removes it.
		ConfirmDeliveredRelayedFrame(
			DocumentDeltaFrame(
				[FileURI("/d:/Developer/work/data/sample.json")],

				[FileURI("/d:/Developer/work/src/math.js")],
			),
		);

		const Route = LanguageFeatureRequests()["$provideDocumentSymbols"]!;

		let ProviderCalls = 0;

		const State: any = {
			ExtHostContext: {
				ExtHostLanguageFeatures: "ExtHostLanguageFeaturesShape",
			},

			RPC: {
				getProxy: () => ({
					$provideDocumentSymbols: async () => {
						ProviderCalls++;

						throw MissingDocumentError("file:///math.js");
					},
				}),
			},
		};

		const StartedAt = Date.now();

		// Stale provider requests for the removed document must return null
		// without invoking the ext-host provider (and without retrying).
		for (let Attempt = 0; Attempt < 5; Attempt++) {
			expect(
				await Route.Run(
					[
						7,

						TaggedFileURI(
							"file:///d%3A/Developer/work/src/math.js",
						),
					],

					State,
				),
			).toBeUndefined();
		}

		expect(ProviderCalls).toBe(0);

		expect(Date.now() - StartedAt).toBeLessThan(600);
	});

	it("waits briefly for a re-add after removal before invoking the provider", async () => {
		ConfirmDeliveredRelayedFrame(
			DocumentDeltaFrame([
				FileURI("/d:/Developer/work/data/sample.json"),
			]),
		);

		ConfirmDeliveredRelayedFrame(
			DocumentDeltaFrame(
				[],

				[FileURI("/d:/Developer/work/data/sample.json")],
			),
		);

		const Route = LanguageFeatureRequests()["$provideDocumentSymbols"]!;

		let ProviderCalls = 0;

		const State: any = {
			ExtHostContext: {
				ExtHostLanguageFeatures: "ExtHostLanguageFeaturesShape",
			},

			RPC: {
				getProxy: () => ({
					$provideDocumentSymbols: async () => {
						ProviderCalls++;

						return [{ kind: 12, name: "readded" }];
					},
				}),
			},
		};

		const Running = Route.Run(
			[7, TaggedFileURI("file:///d%3A/Developer/work/data/sample.json")],

			State,
		);

		// The user reopens the file inside the removal grace window.
		await Sleep(15);

		ConfirmDeliveredRelayedFrame(
			DocumentDeltaFrame([
				FileURI("/d:/Developer/work/data/sample.json"),
			]),
		);

		expect(await Running).toEqual([{ kind: 12, name: "readded" }]);

		expect(ProviderCalls).toBe(1);
	});

	it("does not invoke the provider for a document that was never synced", async () => {
		const Route = LanguageFeatureRequests()["$provideDocumentSymbols"]!;

		let ProviderCalls = 0;

		const State: any = {
			ExtHostContext: {
				ExtHostLanguageFeatures: "ExtHostLanguageFeaturesShape",
			},

			RPC: {
				getProxy: () => ({
					$provideDocumentSymbols: async () => {
						ProviderCalls++;

						return [{ kind: 12, name: "never" }];
					},
				}),
			},
		};

		expect(
			await Route.Run(
				[
					7,

					TaggedFileURI(
						"file:///d%3A/Developer/work/src/never-opened.js",
					),
				],

				State,
			),
		).toBeUndefined();

		expect(ProviderCalls).toBe(0);
	});

	it("returns code actions after the delta arrives (prettier/eslint path)", async () => {
		ConfirmDeliveredRelayedFrame(
			DocumentDeltaFrame([FileURI("/d:/Developer/work/sample.json")]),
		);

		const Route = LanguageFeatureRequests()["$provideCodeActions"]!;

		expect(Route).toBeDefined();

		let ProviderCalls = 0;

		const State: any = {
			ExtHostContext: {
				ExtHostLanguageFeatures: "ExtHostLanguageFeaturesShape",
			},

			RPC: {
				getProxy: () => ({
					$provideCodeActions: async () => {
						ProviderCalls++;

						if (ProviderCalls < 3)

							throw MissingDocumentError("file:///sample.json");

						return [{ title: "Format Document" }];
					},
				}),
			},
		};

		const Result = await Route.Run(
			[
				3,

				TaggedFileURI("file:///d%3A/Developer/work/sample.json"),

				{
					endColumn: 5,

					endLineNumber: 2,

					startColumn: 1,

					startLineNumber: 2,
				},

				{ diagnostics: [] },
			],

			State,
		);

		expect(ProviderCalls).toBe(3);

		expect(Result).toEqual([{ title: "Format Document" }]);
	});
});

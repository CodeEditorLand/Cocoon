/**
 * # Cocoon/Test/DropFileData.test.ts: tree drop-file reply revival gate.
 *
 * @module Test/DropFileData
 *
 * ## Contract
 *
 * - `DecodeDropFileData revives base64 JSON into a VSBuffer`: `{ buffer:
 *   base64 }`, a bare base64 string and a byte array all produce an instance
 *   of the supplied `VSBuffer` class with the original bytes; `null` passes
 *   through.
 * - `CreateRelay converts $tree:resolveDropFileData to a VSBuffer`: with
 *   `node:http2` mocked, an explicit Mountain route fixture, and
 *   `_VSCODE_FILE_ROOT` pointing at the Rest fixture, the Relay hook returns
 *   an instance of the fixture's `VSBuffer` whose `.buffer` holds the decoded
 *   bytes.
 * - `MUST` restore `process.env` and `globalThis._VSCODE_FILE_ROOT` after every
 *   test.
 *
 * ## Limits
 *
 * - Uses the fixture `vs/base/common/buffer.js`, not the compiled workbench
 *   module; no live Mountain gRPC server is contacted.
 */

import path from "node:path";

import { fileURLToPath, pathToFileURL } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

const Here = path.dirname(fileURLToPath(import.meta.url));

const FixtureRoot = path.resolve(Here, "Fixtures/Rest");

const OriginalRoot = (globalThis as any)._VSCODE_FILE_ROOT;

/** Explicit Mountain route fixture for the Relay drop-file codec test. */
const MountainRoute = {
	Deferred: false,

	MountainForward: true,

	MountainReply: "RelayResult",

	Owner: "Mountain",

	RawRelay: false,

	Reason: "test: explicit Mountain route for Relay transport",

	Register: false,

	StockReply: "None",
} as const;

const Saved = new Map<string, string | undefined>();

function SetEnv(Key: string, Value: string | undefined): void {
	if (!Saved.has(Key)) Saved.set(Key, process.env[Key]);

	if (Value === undefined) delete process.env[Key];
	else process.env[Key] = Value;
}

afterEach(() => {
	for (const [Key, Value] of Saved) {
		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}

	Saved.clear();

	(globalThis as any)._VSCODE_FILE_ROOT = OriginalRoot;

	vi.resetModules();

	vi.doUnmock("node:http2");
});

describe("tree drop-file reply revival", () => {
	it("DecodeDropFileData revives base64 JSON into a VSBuffer", async () => {
		const Relay = await import("../Source/Protocol/Relay.js");

		class FakeVSBuffer {
			buffer: Uint8Array;

			constructor(Value: Uint8Array) {
				this.buffer = new Uint8Array(Value);
			}

			static wrap(Value: Uint8Array): FakeVSBuffer {
				return new FakeVSBuffer(Value);
			}
		}

		const Hello = Buffer.from("hello", "utf8").toString("base64");

		const FromObject = (await Relay.DecodeDropFileData(
			{ buffer: Hello },

			FakeVSBuffer,
		)) as FakeVSBuffer;

		expect(FromObject).toBeInstanceOf(FakeVSBuffer);

		expect(Buffer.from(FromObject.buffer).toString("utf8")).toBe("hello");

		const FromString = (await Relay.DecodeDropFileData(
			Hello,

			FakeVSBuffer,
		)) as FakeVSBuffer;

		expect(Buffer.from(FromString.buffer).toString("utf8")).toBe("hello");

		const FromArray = (await Relay.DecodeDropFileData(
			[104, 105],

			FakeVSBuffer,
		)) as FakeVSBuffer;

		expect(Buffer.from(FromArray.buffer).toString("utf8")).toBe("hi");

		expect(await Relay.DecodeDropFileData(null, FakeVSBuffer)).toBeNull();
	});

	it("CreateRelay converts $tree:resolveDropFileData to a VSBuffer", async () => {
		const Payload = Buffer.from("drop-bytes", "utf8");

		let RelayModule: any;

		const FakeSession = () => ({
			close: () => {},

			destroy: () => {},

			on: () => {},

			request: () => {
				const Stream: any = {
					Listeners: {} as Record<string, (Value: any) => void>,

					end: () => {
						queueMicrotask(() => {
							Stream.Listeners["response"]?.({
								"content-type": "application/grpc",
							});

							Stream.Listeners["data"]?.(
								RelayModule.Frame(
									RelayModule.EncodeResponse(
										1,

										Buffer.from(
											JSON.stringify({
												buffer: Payload.toString(
													"base64",
												),
											}),

											"utf8",
										),
									),
								),
							);

							Stream.Listeners["trailers"]?.({
								"grpc-status": "0",
							});

							Stream.Listeners["end"]?.();
						});
					},

					on: (Event: string, Fn: (Value: any) => void) => {
						Stream.Listeners[Event] = Fn;
					},
				};

				return Stream;
			},
		});

		vi.doMock("node:http2", () => ({
			connect: () => FakeSession(),
		}));

		vi.resetModules();

		SetEnv("LAND_MOUNTAIN_GRPC", "127.0.0.1:50051");

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		SetEnv("LandRoute", undefined);

		SetEnv("MOUNTAIN_ENABLE_TLS", undefined);

		(globalThis as any)._VSCODE_FILE_ROOT = FixtureRoot;

		RelayModule = await import("../Source/Protocol/Relay.js");

		const Result = await RelayModule.CreateRelay({ Timeout: 1000 })(
			"ExtHostRPC/MainThreadTreeViewsShape",

			"$resolveDropFileData",

			["land.view", 1, "file-1"],

			MountainRoute,
		);

		const { VSBuffer } = await import(
			pathToFileURL(path.join(FixtureRoot, "vs/base/common/buffer.js"))
				.href
		);

		expect(Result).toBeInstanceOf(VSBuffer);

		expect(Buffer.from(Result.buffer).toString("utf8")).toBe("drop-bytes");
	});
});

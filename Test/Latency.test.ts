/**
 * # Cocoon/Test/Latency.test.ts: latency budget gate.
 *
 * @module Test/Latency
 *
 * ## Contract
 *
 * - `budgets are declared in one table`: `LatencyBudgets` equals
 *   `{ DispatchMs: 50, DriveDefaultMs: 0, RelayExecuteCommandMs: 5000,
 *   RelayProvideHoverMs: 5000, RelayProvideCompletionItemsMs: 5000 }`.
 * - `in-process MainContext dispatch stays within DispatchMs`: 200 calls to a
 *   registered `MainContext` handler measure p95 below `DispatchMs`.
 * - `Measure` reports monotonic uptime from the injected clock and ignores
 *   wall-clock jumps.
 * - `live HTTP/2 Relay calls stay within their budgets`: real `node:http2`
 *   server; `$executeCommand` (explicit Mountain route fixture),
 *   `$provideHover` and `$provideCompletionItems` each complete under their
 *   declared budget (one call each).
 * - `MUST` close every server and restore `process.env` after each test.
 *
 * ## Limits
 *
 * - Local loopback `node:http2` server, not Mountain; no cross-process
 *   histogram (single wall-clock elapsed per call).
 * - Budgets are generous enough for loaded CI machines; the gate catches
 *   order-of-magnitude regressions, not micro-jitter.
 */

import * as http2 from "node:http2";

import { CreateManualClock } from "@codeeditorland/common/Target/Function/Clock.js";

import { afterEach, describe, expect, it } from "vitest";

import { LatencyBudgets, Measure } from "../Source/Protocol/Latency.js";

import {
	NewLedger,
	RegisterMainContext,
} from "../Source/Protocol/MainContext.js";

import { CreateRelay } from "../Source/Protocol/Relay.js";

/** Explicit Mountain route fixture for transport latency measurement. */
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
});

interface LiveServer {
	readonly Port: number;

	readonly Requests: number;

	Close(): Promise<void>;
}

describe("Latency budget gate", () => {
	it("budgets are declared in one table", () => {
		expect(LatencyBudgets).toEqual({
			DispatchMs: 50,

			DriveDefaultMs: 0,

			RelayExecuteCommandMs: 5000,

			RelayProvideCompletionItemsMs: 5000,

			RelayProvideHoverMs: 5000,
		});
	});

	it("Measure reports monotonic uptime and ignores wall-clock jumps", async () => {
		const Clock = CreateManualClock(0, 0);

		const { Ms, Result } = await Measure(() => {
			Clock.SetWallMillis(1_000_000);

			Clock.Advance(25);

			return "done";
		}, Clock);

		expect(Result).toBe("done");

		expect(Ms).toBe(25);
	});

	it("in-process MainContext dispatch stays within DispatchMs", async () => {
		const Registered = new Map<string, any>();

		RegisterMainContext(
			{
				set: (Identifier: string, Handler: any) =>
					Registered.set(Identifier, Handler),
			},

			{ MainThreadCommandsShape: "MainThreadCommandsShape" },

			NewLedger(),
		);

		const Handler = Registered.get("MainThreadCommandsShape");

		for (let Warmup = 0; Warmup < 20; Warmup++) {
			await Handler.$getCommands();
		}

		const Samples: number[] = [];

		for (let Index = 0; Index < 200; Index++) {
			const { Ms } = await Measure(() => Handler.$getCommands());

			Samples.push(Ms);
		}

		Samples.sort((Left, Right) => Left - Right);

		expect(Samples[Math.floor(Samples.length * 0.95)]!).toBeLessThan(
			LatencyBudgets.DispatchMs,
		);
	});

	it("live HTTP/2 Relay calls stay within their budgets", async () => {
		SetEnv("LandRoute", "R3");

		SetEnv("LandShell", "Tauri");

		SetEnv("LandWorkbench", "Static");

		SetEnv("LandExtensionHost", "CocoonNode");

		SetEnv("LandTransport", "TauriIPC");

		SetEnv("LandCompile", "Static,ExtensionHost");

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		const Server = await (async (Token: string): Promise<LiveServer> => {
			const Relay = await import("../Source/Protocol/Relay.js");

			const State = { Requests: 0 };

			const Handler = (
				Stream: http2.ServerHttp2Stream,

				Headers: http2.IncomingHttpHeaders,
			) => {
				const Chunks: Buffer[] = [];

				Stream.on("data", (Chunk: Buffer) =>
					Chunks.push(Buffer.from(Chunk)),
				);

				Stream.on("error", () => {});

				Stream.on("end", () => {
					const Message = Relay.Unframe(Buffer.concat(Chunks))!;

					const Decoded = Relay.DecodeRequest(Message);

					if (Headers["x-vine-auth-token"] !== Token) {
						Stream.respond(
							{
								":status": 200,
								"content-type": "application/grpc",
							},

							{ waitForTrailers: true },
						);

						Stream.on("wantTrailers", () => {
							Stream.sendTrailers({ "grpc-status": "16" });
						});

						Stream.end();

						return;
					}

					State.Requests += 1;

					Stream.respond(
						{ ":status": 200, "content-type": "application/grpc" },

						{ waitForTrailers: true },
					);

					Stream.on("wantTrailers", () => {
						Stream.sendTrailers({ "grpc-status": "0" });
					});

					Stream.end(
						Relay.Frame(
							Relay.EncodeResponse(
								Decoded.RequestIdentifier,

								Buffer.from(
									JSON.stringify({ method: Decoded.Method }),

									"utf8",
								),
							),
						),
					);
				});
			};

			const Server = http2.createServer();

			Server.on("error", () => {});

			Server.on("stream", Handler);

			await new Promise<void>((Resolve) =>
				Server.listen(0, "127.0.0.1", () => Resolve()),
			);

			return {
				Close: () =>
					new Promise<void>((Resolve) => {
						Server.close(() => Resolve());
					}),

				Port: (Server.address() as any).port,

				get Requests() {
					return State.Requests;
				},
			};
		})("session-secret");

		try {
			SetEnv("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

			const Hook = CreateRelay({ Timeout: 10000 });

			const Cases: Array<[string, string, any[], number]> = [
				[
					"ExtHostRPC/MainThreadCommandsShape",
					"$executeCommand",
					["latency.command"],
					LatencyBudgets.RelayExecuteCommandMs,
				],

				[
					"ExtHostRPC/ExtHostLanguageFeaturesShape",
					"$provideHover",
					[1, { character: 1, line: 1 }],
					LatencyBudgets.RelayProvideHoverMs,
				],

				[
					"ExtHostRPC/ExtHostLanguageFeaturesShape",
					"$provideCompletionItems",
					[1, { character: 1, line: 1 }, 0],
					LatencyBudgets.RelayProvideCompletionItemsMs,
				],
			];

			for (const [Shape, Method, Args, Budget] of Cases) {
				const { Ms, Result } = await Measure(() =>
					Hook(Shape, Method, Args, MountainRoute),
				);

				expect((Result as any).method, Method).toBe(
					Method.replace(/^\$/, ""),
				);

				expect(Ms, `${Method} budget`).toBeLessThan(Budget);
			}

			expect(Server.Requests).toBe(3);
		} finally {
			await Server.Close();
		}
	}, 30000);
});

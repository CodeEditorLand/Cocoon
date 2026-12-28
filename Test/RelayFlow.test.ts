/**
 * # Cocoon/Test/RelayFlow.test.ts: Relay HTTP/2 flow-control and coalescing gate.
 *
 * @module Test/RelayFlow
 *
 * ## Contract
 *
 * - `CreateScheduler bounds in-flight HTTP/2 requests`: at most `MaxInFlight`
 *   sends run at once; the rest wait FIFO in a bounded queue and every caller
 *   resolves with its own attempt's result.
 * - `CreateScheduler folds consecutive same-key calls`: consecutive SCM
 *   `spliceResourceStates` calls for one provider, decoration `onDidChange`
 *   calls for one handle and diagnostics `changeMany` calls for one owner fold
 *   into the pending tail so one stream carries the burst; an intervening call
 *   with a different key is never overtaken.
 * - `CreateScheduler retries only idempotent calls`: an `ENHANCE_YOUR_CALM` /
 *   GOAWAY / session reset is retried with backoff for decoration, diagnostics
 *   and SCM snapshot calls, and is surfaced for SCM splices and registrations.
 * - `CreateScheduler refuses overflow explicitly`: a full pending queue
 *   rejects with `Relay:Backpressure:...` instead of dropping silently.
 *
 * ## Limits
 *
 * - Uses an injected `Send`; no HTTP/2 session or Mountain process is needed.
 * - Does not test `SendRequest`/`CreateRelay` wire encoding (covered by
 *   `Relay.test.ts`).
 */

import { describe, expect, it } from "vitest";

import CreateScheduler from "../Source/Protocol/Relay/Function/Flow/CreateScheduler.js";

import Fold from "../Source/Protocol/Relay/Function/Flow/Fold.js";

import IsTransient from "../Source/Protocol/Relay/Function/Flow/IsTransient.js";

const Bounds = {

	MaxAttempts: 3,

	MaxInFlight: 2,

	MaxQueued: 8,

	MaxQueuedBytes: 1 << 20,

	RetryBaseDelayMs: 1,

	RetryMaxDelayMs: 4,
};

const SCM = "ExtHostRPC/MainThreadSCMShape";

const Decorations = "ExtHostRPC/MainThreadDecorationsShape";

const Diagnostics = "ExtHostRPC/MainThreadDiagnosticsShape";

const Request = (
	WireMethod: string,

	Surface: string,

	Parameters: any,
): any => ({
	Arguments: [],

	Method: WireMethod,

	Options: undefined,

	ParamText: JSON.stringify(Parameters),

	Parameters,

	Surface,

	Timeout: 5000,

	Token: undefined,

	URL: "http://127.0.0.1:1",

	WireMethod,
});

const Tick = (): Promise<void> =>
	new Promise((Resolve) => setTimeout(Resolve, 0));

describe("Relay flow controller", () => {
	it("caps in-flight HTTP/2 requests and drains FIFO", async () => {
		let Active = 0;

		let Peak = 0;

		const Release: Array<() => void> = [];

		const Send = (Entry: any): Promise<any> => {
			Active += 1;

			Peak = Math.max(Peak, Active);

			return new Promise((Resolve) => {
				Release.push(() => {
					Active -= 1;

					Resolve(Entry);
				});
			});
		};

		const Scheduler = CreateScheduler(Send, Bounds);

		const Calls = [1, 2, 3, 4, 5].map((Value) =>
			Scheduler.Submit(
				Request("getCommands", "ExtHostRPC/MainThreadCommandsShape", [
					Value,
				]),
			),
		);

		await Tick();

		expect(Peak).toBe(2);

		expect(Scheduler.Snapshot().InFlight).toBe(2);

		expect(Scheduler.Snapshot().Queued).toBe(3);

		for (let Index = 0; Index < 5; Index += 1) {
			Release.shift()?.();

			await Tick();
		}

		await Promise.all(Calls);

		expect(Peak).toBe(2);

		expect(Scheduler.Snapshot().Delivered).toBe(5);

		expect(Scheduler.Snapshot().Queued).toBe(0);
	});

	it("folds consecutive SCM splices for one provider into one request", async () => {
		const Seen: any[] = [];

		let Release!: () => void;

		const Send = (Entry: any): Promise<any> => {
			Seen.push(Entry);

			return new Promise((Resolve) => {
				Release = () => Resolve({ ok: true });
			});
		};

		const Scheduler = CreateScheduler(Send, {
			...Bounds,
			MaxInFlight: 1,
		});

		const Block = Scheduler.Submit(
			Request("$scm:registerSourceControl", SCM, [
				0,

				null,

				"git",

				"Git",

				"file:///w",
			]),
		);

		await Tick();

		const Splices = [
			[[0, 1]],
			[[1, 0, { resourceUri: "file:///a" }]],
			[[2, 0, { resourceUri: "file:///b" }]],
		].map((Splices_) =>
			Scheduler.Submit(
				Request("$scm:spliceResourceStates", SCM, [0, Splices_]),
			),
		);

		expect(Scheduler.Snapshot().Coalesced).toBe(2);

		expect(Scheduler.Snapshot().InFlight).toBe(1);

		expect(Scheduler.Snapshot().Queued).toBe(1);

		Release();

		await Block;

		await Tick();

		Release();

		await Promise.all(Splices);

		expect(Seen.length).toBe(2);

		expect(Seen[1].Parameters).toEqual([
			0,

			[
				[0, 1],

				[1, 0, { resourceUri: "file:///a" }],

				[2, 0, { resourceUri: "file:///b" }],
			],
		]);
	});

	it("merges decoration lists per handle and lets null supersede", () => {
		expect(
			Fold(
				"onDidChange",

				[1, ["file:///a"]],

				[
					[1, ["file:///b"]],

					[1, null],

					[1, ["file:///c"]],
				],
			),
		).toEqual([1, null]);

		expect(
			Fold(
				"onDidChange",

				[1, ["file:///a"]],

				[[1, ["file:///b"]]],
			),
		).toEqual([1, ["file:///a", "file:///b"]]);
	});

	it("merges diagnostics changeMany by URI with the later snapshot winning", () => {
		expect(
			Fold(
				"changeMany",

				["eslint", [["file:///a", [1]]]],

				[
					[
						"eslint",

						[
							["file:///a", []],

							["file:///b", [2]],
						],
					],
				],
			),
		).toEqual([
			"eslint",

			[
				["file:///a", []],

				["file:///b", [2]],
			],
		]);
	});

	it("shallow-merges partial SCM group features", () => {
		expect(
			Fold(
				"$scm:updateGroup",

				[0, 1, { hideWhenEmpty: false, label: "Changes" }],

				[[0, 1, { hideWhenEmpty: true }]],
			),
		).toEqual([0, 1, { hideWhenEmpty: true, label: "Changes" }]);
	});

	it("retries an idempotent request after ENHANCE_YOUR_CALM", async () => {
		let Attempts = 0;

		const Send = (): Promise<any> => {
			Attempts += 1;

			if (Attempts < 3) {
				return Promise.reject(
					new Error(
						"Relay:Stream:Stream closed with error code NGHTTP2_ENHANCE_YOUR_CALM",
					),
				);
			}

			return Promise.resolve({ success: true });
		};

		const Scheduler = CreateScheduler(Send, Bounds);

		const Result = await Scheduler.Submit(
			Request("onDidChange", Decorations, [1, null]),
		);

		expect(Result).toEqual({ success: true });

		expect(Attempts).toBe(3);

		expect(Scheduler.Snapshot().Retried).toBe(2);
	});

	it("does not replay a non-idempotent SCM splice after a reset", async () => {
		let Attempts = 0;

		const Send = (): Promise<any> => {
			Attempts += 1;

			return Promise.reject(
				new Error(
					"Relay:Stream:Stream closed with error code NGHTTP2_ENHANCE_YOUR_CALM",
				),
			);
		};

		const Scheduler = CreateScheduler(Send, Bounds);

		await expect(
			Scheduler.Submit(
				Request("$scm:spliceResourceStates", SCM, [0, [[0, 1]]]),
			),
		).rejects.toThrow(/ENHANCE_YOUR_CALM/);

		expect(Attempts).toBe(1);

		expect(Scheduler.Snapshot().Retried).toBe(0);
	});

	it("refuses queue overflow explicitly instead of dropping silently", async () => {
		let Release!: () => void;

		const Send = (): Promise<any> =>
			new Promise((Resolve) => {
				Release = () => Resolve(null);
			});

		const Scheduler = CreateScheduler(Send, {
			...Bounds,
			MaxInFlight: 1,
			MaxQueued: 1,
		});

		const Block = Scheduler.Submit(
			Request("getCommands", "ExtHostRPC/MainThreadCommandsShape", [0]),
		);

		await Tick();

		const Queued = Scheduler.Submit(
			Request("getCommands", "ExtHostRPC/MainThreadCommandsShape", [1]),
		);

		await expect(
			Scheduler.Submit(
				Request(
					"getCommands",

					"ExtHostRPC/MainThreadCommandsShape",

					[2],
				),
			),
		).rejects.toThrow(/Relay:Backpressure:queue_full/);

		Release();

		await Block;

		await Tick();

		Release();

		await Queued;

		expect(Scheduler.Snapshot().Rejected).toBe(1);

		expect(Scheduler.Snapshot().Delivered).toBe(2);
	});

	it("classifies transport resets as transient and remote errors as not", () => {
		expect(
			IsTransient(
				new Error(
					"Relay:Stream:Stream closed with error code NGHTTP2_ENHANCE_YOUR_CALM",
				),
			),
		).toBe(true);

		expect(IsTransient(new Error("Relay:Connect:socket hang up"))).toBe(
			true,
		);

		expect(
			IsTransient(new Error("Relay:Remote:-32601:Method not found")),
		).toBe(false);

		expect(IsTransient(new Error("Relay:Timeout:getCommands:5000ms"))).toBe(
			false,
		);
	});
});

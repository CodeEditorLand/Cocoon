/**
 * # Cocoon/Test/Reverse/Function/StorageTelemetryTunnelAndBrowserCallbacks.ts: test body proving storage, telemetry, tunnel and browser callbacks reach their proxies.
 *
 * @module Test/Reverse/Function/StorageTelemetryTunnelAndBrowserCallbacks
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert storage, telemetry, tunnel and browser callbacks reach their proxies. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"$acceptValue",

		JSON.stringify({
			key: "memento",
			shared: true,
			value: { a: 1 },
		}),
	);

	await Reverse.Notification(
		"ExtHostTelemetry$initializeTelemetryLevel",

		JSON.stringify({
			level: "all",
			productConfig: { usage: false },
			supportsTelemetry: true,
		}),
	);

	await Reverse.Notification(
		"$onDidChangeTelemetryLevel",

		JSON.stringify({ level: "error" }),
	);

	await Reverse.Notification(
		"ExtHostTunnelService$closeTunnel",

		JSON.stringify({
			remote: { host: "localhost", port: 3000 },
			silent: true,
		}),
	);

	await Reverse.Notification("$onDidTunnelsChange", "{}");

	await Reverse.Notification(
		"ExtHostTunnelService$registerCandidateFinder",

		JSON.stringify({ enable: true }),
	);

	await Reverse.Request(
		"ExtHostTunnelService$providePortAttributes",

		JSON.stringify({
			commandLine: "node",
			handles: [1],
			pid: 42,
			ports: [3000],
		}),
	);

	await Reverse.Request(
		"ExtHostTunnelService$applyCandidateFilter",

		JSON.stringify({ candidates: [{ port: 3000 }] }),
	);

	await Reverse.Notification(
		"ExtHostBrowsers$onDidOpenBrowserTab",

		JSON.stringify({
			dto: {
				id: "b1",
				title: "Tab",
				url: "https://example.com",
			},
		}),
	);

	await Reverse.Notification(
		"ExtHostBrowsers$onDidCloseBrowserTab",

		JSON.stringify({ browserId: "b1" }),
	);

	await Reverse.Notification(
		"ExtHostBrowsers$onCDPSessionMessage",

		JSON.stringify({
			message: { method: "Runtime.evaluate" },
			sessionId: "s1",
		}),
	);

	await Reverse.Notification(
		"ExtHostBrowsers$onCDPSessionClosed",

		JSON.stringify({ sessionId: "s1" }),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostStorage.$acceptValue",

			"ExtHostTelemetry.$initializeTelemetryLevel",

			"ExtHostTelemetry.$onDidChangeTelemetryLevel",

			"ExtHostTunnelService.$closeTunnel",

			"ExtHostTunnelService.$onDidTunnelsChange",

			"ExtHostTunnelService.$registerCandidateFinder",

			"ExtHostTunnelService.$providePortAttributes",

			"ExtHostTunnelService.$applyCandidateFilter",

			"ExtHostBrowsers.$onDidOpenBrowserTab",

			"ExtHostBrowsers.$onDidCloseBrowserTab",

			"ExtHostBrowsers.$onCDPSessionMessage",

			"ExtHostBrowsers.$onCDPSessionClosed",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual([true, "memento", '{"a":1}']);

	expect(RPC.Calls[1]!.Args).toEqual([
		3,

		true,

		{ error: true, usage: false },
	]);

	expect(RPC.Calls[2]!.Args).toEqual([2]);

	expect(RPC.Calls[3]!.Args).toEqual([
		{ host: "localhost", port: 3000 },

		true,
	]);

	expect(RPC.Calls[4]!.Args).toEqual([]);

	expect(RPC.Calls[5]!.Args).toEqual([true]);

	expect(RPC.Calls[6]!.Args).toEqual([
		[1],

		[3000],

		42,

		"node",

		CancellationTokenStub,
	]);

	expect(RPC.Calls[7]!.Args).toEqual([[{ port: 3000 }]]);

	expect(RPC.Calls[8]!.Args).toEqual([
		{
			favicon: null,
			id: "b1",
			title: "Tab",
			url: "https://example.com",
		},
	]);

	expect(RPC.Calls[9]!.Args).toEqual(["b1"]);

	expect(RPC.Calls[10]!.Args).toEqual([
		"s1",

		{ method: "Runtime.evaluate" },
	]);

	expect(RPC.Calls[11]!.Args).toEqual(["s1"]);

	await expect(
		Reverse.Notification(
			"$acceptValue",

			JSON.stringify({ shared: true }),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:MissingKey:acceptValue",
	});
};

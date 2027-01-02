/**
 * # Cocoon/Test/MainThreadOwnership/Function/CreateRelayRendererReplyPath.ts: test body proving stock AwaitRenderer refusal, non-MainThread forwarding and the renderer reply path with a sink.
 *
 * @module Test/MainThreadOwnership/Function/CreateRelayRendererReplyPath
 */

import { expect, vi } from "vitest";

import MockSharedSubmit from "./MockSharedSubmit.js";

import SetEnvironment from "./SetEnvironment.js";

/** Assert no-sink refusals, Mountain forwarding, renderer-reply resolution and that stock rows never Submit. */
export default async (): Promise<void> => {
	const Submit = MockSharedSubmit();

	vi.resetModules();

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	SetEnvironment("MOUNTAIN_ENABLE_TLS", undefined);

	SetEnvironment("MOUNTAIN_TLS_CA", undefined);

	SetEnvironment("LAND_MOUNTAIN_GRPC", undefined);

	SetEnvironment("MOUNTAIN_GRPC_HOST", undefined);

	SetEnvironment("MOUNTAIN_GRPC_PORT", undefined);

	SetEnvironment("LandRoute", undefined);

	const { default: CreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	const { default: AttachExtHost } = await import(
		"../../../Source/Protocol/Server/Function/ExtHost/AttachExtHost.js"
	);

	const { default: DetachExtHost } = await import(
		"../../../Source/Protocol/Server/Function/ExtHost/DetachExtHost.js"
	);

	const Hook = CreateRelay({ Timeout: 1000 });

	// No ext-host sink is attached: stock-owned AwaitRenderer rows are
	// refused explicitly and never forwarded to Mountain's unconditional
	// stock-renderer refusal gate.
	for (const [Surface, Method, Arguments] of [
		["ExtHostRPC/MainThreadCommandsShape", "$executeCommand", ["cmd"]],

		[
			"ExtHostRPC/MainThreadOutputServiceShape",

			"$register",

			["Output"],
		],
	] as Array<[string, string, any[]]>) {
		await expect(
			Hook(Surface, Method, Arguments),

			`${Surface} ${Method}`,
		).rejects.toMatchObject({
			code: "common.transport.unavailable",

			message: `Cocoon:ReplyRouting:NoRendererSink:${Surface}/${Method}`,
		});
	}

	expect(Submit).not.toHaveBeenCalled();

	// Non-MainThread surfaces keep the Mountain Relay transport.
	await expect(
		Hook("ExtHostRPC/ExtHostLanguageFeaturesShape", "$provideHover", [1]),
	).resolves.toEqual({ ok: true });

	expect(Submit).toHaveBeenCalledTimes(1);

	// Unknown MainThread methods are explicit stock-only raw relay rows:
	// they never fall back to Mountain forwarding.
	await expect(
		Hook(
			"ExtHostRPC/MainThreadLanguageFeaturesShape",

			"$provideHover",

			[1, { character: 1, line: 1 }],
		),
	).resolves.toBeUndefined();

	expect(Submit).toHaveBeenCalledTimes(1);

	// With a renderer sink attached, explicit StockRenderer rows with
	// StockReply AwaitRenderer are settled by the renderer reply; Cocoon
	// does not forward them to Mountain.
	Submit.mockClear();

	const Sink = { OnData: () => {} } as any;

	AttachExtHost(Sink);

	for (const [Surface, Method, Arguments] of [
		["ExtHostRPC/MainThreadCommandsShape", "$executeCommand", ["cmd"]],

		[
			"ExtHostRPC/MainThreadOutputServiceShape",

			"$register",

			["Output"],
		],
	] as Array<[string, string, any[]]>) {
		await expect(
			Hook(Surface, Method, Arguments),

			`${Surface} ${Method}`,
		).resolves.toBeUndefined();
	}

	expect(Submit).not.toHaveBeenCalled();

	DetachExtHost(Sink);

	// StockRenderer must never reach Submit even when Mountain is unreachable.
	Submit.mockClear();

	await expect(
		Hook(
			"ExtHostRPC/MainThreadLanguageFeaturesShape",

			"$registerCompletionsProvider",

			[9, [{ language: "css" }], [], false, "ext", "1"],
		),
	).resolves.toBeUndefined();

	expect(Submit).not.toHaveBeenCalled();
};

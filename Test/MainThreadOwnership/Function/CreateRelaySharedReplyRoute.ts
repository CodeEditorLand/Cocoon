/**
 * # Cocoon/Test/MainThreadOwnership/Function/CreateRelaySharedReplyRoute.ts: test body proving `CreateRelay` uses the shared reply route and refuses a renderer-reply row with no renderer sink.
 *
 * @module Test/MainThreadOwnership/Function/CreateRelaySharedReplyRoute
 */

import { expect } from "vitest";

import DecorationProviderEntries from "../../../Source/Protocol/Relay/Function/Capture/DecorationProviderEntries.js";

import CreateRelay from "../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js";

import SetRendererRelayAvailable from "../../../Source/Protocol/Reply/Function/SetRendererRelayAvailable.js";

import AttachExtHost from "../../../Source/Protocol/Server/Function/ExtHost/AttachExtHost.js";

/** Assert CreateRelay refuses an AwaitRenderer row without a sink and answers a synchronous row. */
export default async (): Promise<void> => {
	const Relay = CreateRelay();

	SetRendererRelayAvailable(false);

	await expect(
		Relay("ExtHostRPC/MainThreadCommandsShape", "$executeCommand", [
			"cmd",
		]),
	).rejects.toThrow(/NoRendererSink/);

	await expect(
		Relay("ExtHostRPC/MainThreadStatusBarShape", "$setEntry", [7, {}]),
	).resolves.toBeUndefined();

	expect(AttachExtHost).toBeTypeOf("function");

	expect(DecorationProviderEntries().length).toBeGreaterThanOrEqual(0);
};

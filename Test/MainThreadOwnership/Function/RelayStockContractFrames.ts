/**
 * # Cocoon/Test/MainThreadOwnership/Function/RelayStockContractFrames.ts: test body proving every stock-contract raw frame is relayed byte-identically.
 *
 * @module Test/MainThreadOwnership/Function/RelayStockContractFrames
 */

import { expect, vi } from "vitest";

import FlushReplyQueue from "./FlushReplyQueue.js";
import MockRelayNotification from "./MockRelayNotification.js";
import RelayedMethod from "./RelayedMethod.js";
import RequestFrame from "./RequestFrame.js";

/** Queue stock-contract raw frames and assert each relays unchanged in source order. */
export default async (): Promise<void> => {
	const Relay = MockRelayNotification();

	vi.resetModules();

	const { default: QueueExtHostReply } =
		await import("../../../Source/Protocol/Server/Function/Notification/QueueExtHostReply.js");

	const { default: State } =
		await import("../../../Source/Protocol/Server/Value/State.js");

	const CSSSymbols = RequestFrame(
		"$registerDocumentSymbolProvider",

		[10, ["css", "scss", "less"], "CSS"],

		1,

		10,
	);

	const JsSymbols = RequestFrame(
		"$registerDocumentSymbolProvider",

		[11, [{ language: "javascript" }], "JS"],

		1,

		11,
	);

	const Hover = RequestFrame(
		"$registerHoverProvider",

		[12, [{ language: "javascript" }], "Hover"],

		1,

		12,
	);

	const Unregister = RequestFrame("$unregister", [10], 1, 13);

	const ChangeMany = RequestFrame("$changeMany", ["css", []], 1, 14);

	const Clear = RequestFrame("$clear", ["css"], 1, 15);

	const DecorationRegister = RequestFrame(
		"$registerDecorationProvider",

		[16, "acme.decorations"],

		1,

		16,
	);

	const DecorationChange = RequestFrame(
		"$onDidChange",

		[16, null],

		1,

		17,
	);

	const DecorationUnregister = RequestFrame(
		"$unregisterDecorationProvider",

		[16],

		1,

		18,
	);

	const UnknownProvide = RequestFrame(
		"$provideHover",

		[12, {}, {}],

		1,

		19,
	);

	const SplitCommand = RequestFrame(
		"$executeCommand",

		["workbench.action.files.save"],

		1,

		20,
	);

	const SplitEmit = RequestFrame("$emitCodeLensEvent", [21], 1, 21);

	const Frames = [
		CSSSymbols,

		JsSymbols,

		Hover,

		Unregister,

		ChangeMany,

		Clear,

		DecorationRegister,

		DecorationChange,

		DecorationUnregister,

		UnknownProvide,

		SplitCommand,

		SplitEmit,
	];

	for (const Frame of Frames) QueueExtHostReply(Frame);

	await FlushReplyQueue(State.ReplyQueue);

	const Methods = Relay.mock.calls.map(([Method, Parameter]) => {
		expect(Method).toBe("extensionHostMessage");

		return RelayedMethod(Parameter as Buffer);
	});

	expect(Methods).toEqual([
		"$registerDocumentSymbolProvider",

		"$registerDocumentSymbolProvider",

		"$registerHoverProvider",

		"$unregister",

		"$changeMany",

		"$clear",

		"$registerDecorationProvider",

		"$onDidChange",

		"$unregisterDecorationProvider",

		"$provideHover",

		"$executeCommand",

		"$emitCodeLensEvent",
	]);

	const RelayedBytes = Relay.mock.calls.map(([, Parameter]) =>
		Uint8Array.from(
			JSON.parse((Parameter as Buffer).toString("utf8")).data,
		),
	);

	expect(RelayedBytes[0]).toEqual(CSSSymbols);

	expect(RelayedBytes[1]).toEqual(JsSymbols);

	expect(RelayedBytes[2]).toEqual(Hover);

	expect(RelayedBytes[9]).toEqual(UnknownProvide);

	expect(RelayedBytes[10]).toEqual(SplitCommand);

	expect(RelayedBytes[11]).toEqual(SplitEmit);
};

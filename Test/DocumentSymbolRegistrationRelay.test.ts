/**
 * # Cocoon/Test/DocumentSymbolRegistrationRelay.test.ts: ext-host document-symbol registration relay filter.
 *
 * @module Test/DocumentSymbolRegistrationRelay
 *
 * ## Contract
 *
 * - `QueueExtHostReply` withholds only CSS-only `$registerDocumentSymbolProvider`
 *   frames and the unregister frames for handles it suppressed, because Sky's
 *   wildcard renderer provider serves CSS symbols while the stock renderer
 *   registration would duplicate them.
 * - JS/TS/JSON registrations and their `$unregister(handle)` frames still relay,
 *   as do `$provideDocumentSymbols`, `$acceptDocumentsAndEditorsDelta`, and
 *   other `$register*Provider` frames.
 * - Skipped handles are per-connection state and clear on reset (attach/detach).
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const { Relay } = vi.hoisted(() => ({
	Relay: vi.fn(async () => {}),
}));

vi.mock(
	"../Source/Protocol/Server/Function/Notification/RelayNotificationToMountain.js",

	() => ({ default: (...Arguments: unknown[]) => Relay(...Arguments) }),
);

import IsDuplicateDocumentSymbolRegistration, {
	ResetSkippedDocumentSymbolHandles,
} from "../Source/Protocol/Server/Function/Notification/IsDuplicateDocumentSymbolRegistration.js";

import QueueExtHostReply from "../Source/Protocol/Server/Function/Notification/QueueExtHostReply.js";

import State from "../Source/Protocol/Server/Value/State.js";

/**
 * Builds one simple-JSON RPCProtocol request frame:
 * type(1)+req(4)+rpcId(1)+methodLength(1)+method+argsLength(4 BE)+args JSON.
 */
function RequestFrame(
	Method: string,

	Arguments: unknown[] = [],

	Type: number = 1,

	RequestID: number = 1,
): Uint8Array {
	const MethodBytes = new TextEncoder().encode(Method);

	const ArgsBytes = new TextEncoder().encode(JSON.stringify(Arguments));

	const ArgsOffset = 7 + MethodBytes.length;

	const Frame = new Uint8Array(ArgsOffset + 4 + ArgsBytes.length);

	Frame[0] = Type;

	Frame[4] = RequestID & 0xff;

	Frame[5] = 1; // rpcId

	Frame[6] = MethodBytes.length;

	Frame.set(MethodBytes, 7);

	new DataView(Frame.buffer).setUint32(ArgsOffset, ArgsBytes.length, false);

	Frame.set(ArgsBytes, ArgsOffset + 4);

	return Frame;
}

/** Decodes the method name from one relayed `extensionHostMessage` parameter. */
function RelayedMethod(Parameter: Buffer): string {
	const Payload = JSON.parse(Parameter.toString("utf8"));

	const Bytes = Uint8Array.from(Payload.data);

	return new TextDecoder().decode(Bytes.subarray(7, 7 + (Bytes[6] ?? 0)));
}

const Flush = async (): Promise<void> => {
	await State.ReplyQueue;

	for (let Index = 0; Index < 8; Index++) await Promise.resolve();
};

beforeEach(() => {
	Relay.mockClear();

	State.ReplyQueue = Promise.resolve();

	State.LastReplyError = "";

	ResetSkippedDocumentSymbolHandles();
});

describe("CSS-only document-symbol registration relay filter", () => {
	it("classifies CSS-only registrations as duplicates and keeps other languages relaying", () => {
		const Register = (
			Handle: number,

			Selector: unknown,

			Type: number = 1,
		) =>
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame(
					"$registerDocumentSymbolProvider",

					[Handle, Selector, "label"],

					Type,
				),
			);

		// CSS extension selector and other CSS-only shapes.
		expect(Register(1, ["css", "scss", "less"])).toBe(true);

		expect(Register(2, [{ language: "css" }])).toBe(true);

		expect(Register(3, "css")).toBe(true);

		expect(Register(4, ["less", "scss"])).toBe(true);

		expect(Register(5, [{ language: "CSS" }])).toBe(true);

		// JS/TS/JSON registrations must relay so the stock renderer providers
		// serve their outlines.
		expect(Register(6, [{ language: "javascript" }])).toBe(false);

		expect(Register(7, ["typescript", "typescriptreact"])).toBe(false);

		expect(Register(8, [{ language: "json" }])).toBe(false);

		// Mixed or wildcard selectors are not CSS-only.
		expect(Register(9, ["css", "javascript"])).toBe(false);

		expect(Register(10, ["*"])).toBe(false);

		expect(Register(11, [{}])).toBe(false);

		expect(Register(12, [])).toBe(false);

		// Only simple-JSON request frames carry a parseable selector here.
		expect(Register(13, ["css"], 3)).toBe(false);

		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame("$registerDocumentSymbolProvider"),
			),
		).toBe(false);

		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame("$provideDocumentSymbols", [1, 2]),
			),
		).toBe(false);

		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame("$acceptDocumentsAndEditorsDelta", [{}]),
			),
		).toBe(false);

		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame("$registerHoverProvider", [1, ["css"], "hover"]),
			),
		).toBe(false);

		// Reply and short frames never match.
		expect(
			IsDuplicateDocumentSymbolRegistration(new Uint8Array([9, 1])),
		).toBe(false);

		expect(
			IsDuplicateDocumentSymbolRegistration(new Uint8Array([1, 0, 0])),
		).toBe(false);
	});

	it("skips unregister only for handles whose CSS registration was suppressed", () => {
		const CssRegister = RequestFrame(
			"$registerDocumentSymbolProvider",

			[20, ["css", "scss", "less"], "CSS"],
		);

		const JsRegister = RequestFrame(
			"$registerDocumentSymbolProvider",

			[21, [{ language: "javascript" }], "JS"],
		);

		expect(IsDuplicateDocumentSymbolRegistration(CssRegister)).toBe(true);

		expect(IsDuplicateDocumentSymbolRegistration(JsRegister)).toBe(false);

		// Generic ext-host unregister for the skipped CSS handle is withheld.
		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame("$unregister", [20]),
			),
		).toBe(true);

		// It is consumed once: later frames for that handle relay again.
		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame("$unregister", [20]),
			),
		).toBe(false);

		// JS handle unregister and untracked handles relay.
		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame("$unregister", [21]),
			),
		).toBe(false);

		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame("$unregister", [99]),
			),
		).toBe(false);

		// The explicit document-symbol unregister spelling follows the same
		// tracked-handle rule.
		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame(
					"$registerDocumentSymbolProvider",

					[22, [{ language: "css" }], "CSS"],
				),
			),
		).toBe(true);

		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame("$unregisterDocumentSymbolProvider", [22]),
			),
		).toBe(true);

		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame("$unregisterDocumentSymbolProvider", [23]),
			),
		).toBe(false);
	});

	it("clears tracked handles when the ext-host connection resets", () => {
		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame(
					"$registerDocumentSymbolProvider",

					[30, [{ language: "css" }], "CSS"],
				),
			),
		).toBe(true);

		ResetSkippedDocumentSymbolHandles();

		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame("$unregister", [30]),
			),
		).toBe(false);

		expect(
			IsDuplicateDocumentSymbolRegistration(
				RequestFrame(
					"$registerDocumentSymbolProvider",

					[30, [{ language: "css" }], "CSS"],
				),
			),
		).toBe(true);
	});

	it("relays JS/TS/JSON registrations and other provider traffic while withholding CSS duplicates", async () => {
		const CssRegister = RequestFrame(
			"$registerDocumentSymbolProvider",

			[40, ["css", "scss", "less"], "CSS"],

			1,

			10,
		);

		const JsRegister = RequestFrame(
			"$registerDocumentSymbolProvider",

			[41, [{ language: "javascript" }], "JS"],

			1,

			11,
		);

		const TsRegister = RequestFrame(
			"$registerDocumentSymbolProvider",

			[42, ["typescript", "typescriptreact"], "TS"],

			1,

			12,
		);

		const JsonRegister = RequestFrame(
			"$registerDocumentSymbolProvider",

			[43, [{ language: "json" }], "JSON"],

			1,

			13,
		);

		const CssUnregister = RequestFrame("$unregister", [40], 1, 14);

		const JsUnregister = RequestFrame("$unregister", [41], 1, 15);

		const UntrackedUnregister = RequestFrame("$unregister", [99], 1, 16);

		const Provide = RequestFrame(
			"$provideDocumentSymbols",

			[41, {}, {}],

			1,

			17,
		);

		const Delta = RequestFrame(
			"$acceptDocumentsAndEditorsDelta",

			[{}],

			1,

			18,
		);

		const HoverRegister = RequestFrame(
			"$registerHoverProvider",

			[44, ["css"], "Hover"],

			1,

			19,
		);

		for (const Frame of [
			CssRegister,

			JsRegister,

			TsRegister,

			JsonRegister,

			CssUnregister,

			JsUnregister,

			UntrackedUnregister,

			Provide,

			Delta,

			HoverRegister,
		]) {
			QueueExtHostReply(Frame);
		}

		await Flush();

		const Methods = Relay.mock.calls.map(([Method, Parameter]) => {
			expect(Method).toBe("extensionHostMessage");

			return RelayedMethod(Parameter as Buffer);
		});

		expect(Methods).toEqual([
			"$registerDocumentSymbolProvider",

			"$registerDocumentSymbolProvider",

			"$registerDocumentSymbolProvider",

			"$unregister",

			"$unregister",

			"$provideDocumentSymbols",

			"$acceptDocumentsAndEditorsDelta",

			"$registerHoverProvider",
		]);

		// Relayed payloads are byte-identical to the input frames.
		const RelayedBytes = Relay.mock.calls.map(([, Parameter]) =>
			Uint8Array.from(
				JSON.parse((Parameter as Buffer).toString("utf8")).data,
			),
		);

		expect(RelayedBytes[0]).toEqual(JsRegister);

		expect(RelayedBytes[1]).toEqual(TsRegister);

		expect(RelayedBytes[2]).toEqual(JsonRegister);

		expect(RelayedBytes[3]).toEqual(JsUnregister);

		expect(RelayedBytes[4]).toEqual(UntrackedUnregister);

		expect(RelayedBytes[5]).toEqual(Provide);

		expect(RelayedBytes[6]).toEqual(Delta);
	});

	it("still drops one-byte handshake control frames", async () => {
		QueueExtHostReply(new Uint8Array([2]));

		QueueExtHostReply(new Uint8Array([1]));

		await Flush();

		expect(Relay).not.toHaveBeenCalled();
	});
});

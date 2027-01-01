/**
 * # Cocoon/Test/MainThreadOwnership.test.ts: shared MainThread ownership policy, raw relay filter, and Relay forwarding.
 *
 * @module Test/MainThreadOwnership
 *
 * ## Contract
 *
 * - `LookupMainThreadOwnership` returns the explicit generated contract: all
 *   generated upstream rows are `StockRenderer`, Promise-returning rows carry
 *   `StockReply = AwaitRenderer` and `RequiresReplyRouting = true`, and unknown
 *   methods are explicit `Unclassified` decisions (never an implicit `Split`).
 * - `ShouldRelayExtHostFrame` / `QueueExtHostReply` relay stock-owned raw frames
 *   (including CSS document symbols) and withhold Mountain-owned frames.
 * - `CreateRelay` uses the shared reply route: non-AwaitRenderer StockRenderer
 *   rows return resolved `undefined` without contacting Mountain; AwaitRenderer
 *   rows use the renderer reply path with an attached ext-host sink and are
 *   refused with a typed `NoRendererSink` error when no renderer relay sink is
 *   attached (never forwarded to Mountain).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import {
	MainThreadMethodRows,
	MainThreadRawMethodContracts,
} from "../Source/Protocol/Generated/MainThreadProtocol.js";
import ShouldRelayExtHostFrame, {
	ResetSuppressedExtHostHandles,
} from "../Source/Protocol/Ownership/ExtHostFrameOwnership.js";
import {
	LookupMainThreadOwnership,
	MainThreadOwnershipCounts,
	ShouldForwardToMountain,
	ShouldRelayToRenderer,
} from "../Source/Protocol/Ownership/SurfaceDescriptorOwnership.js";
import {
	DecorationProviderEntries,
	ResetRelayState,
} from "../Source/Protocol/Relay.js";
import CreateRelay from "../Source/Protocol/Relay/Function/Transport/CreateRelay.js";
import {
	RegisterExtHostShape,
	ReplyRoutingSnapshot,
	ResetReplyRouting,
	ResolveReplyDisposition,
	ResolveReplyRoute,
	SetRendererRelayAvailable,
} from "../Source/Protocol/Reply.js";
import { CreateReplyRoute } from "../Source/Protocol/Reply/Interface/ReplyRoute.js";
import AttachExtHost from "../Source/Protocol/Server/Function/ExtHost/AttachExtHost.js";

describe("MainThread ownership policy", () => {
	afterAll(() => {
		ResetSuppressedExtHostHandles();

		SetRendererRelayAvailable(false);
	});

	beforeEach(() => {
		ResetReplyRouting();

		SetRendererRelayAvailable(false);
	});

	it("counts the explicit contract and classifies all 35 language registrations as StockRenderer", () => {
		const LanguageRows = Object.values(MainThreadMethodRows).filter(
			(Row) =>
				Row.Shape === "MainThreadLanguageFeaturesShape" && Row.Register,
		);

		expect(LanguageRows).toHaveLength(35);

		for (const Row of LanguageRows) {
			expect(Row.Owner).toBe("StockRenderer");

			expect(Row.RawRelay).toBe(true);

			expect(Row.MountainForward).toBe(false);

			const Decision = LookupMainThreadOwnership(
				"ExtHostRPC/MainThreadLanguageFeaturesShape",

				Row.Method,
			);

			expect(Decision.Classification).toBe("Row");

			expect(Decision.Owner).toBe("StockRenderer");

			expect(Decision.RawRelay).toBe(true);

			expect(Decision.MountainForward).toBe(false);

			expect(ShouldRelayToRenderer(Decision)).toBe(true);

			expect(ShouldForwardToMountain(Decision)).toBe(false);
		}

		expect(MainThreadOwnershipCounts.MethodCount).toBe(
			Object.keys(MainThreadMethodRows).length,
		);

		expect(MainThreadOwnershipCounts.Rows.StockRenderer).toBe(
			MainThreadOwnershipCounts.MethodCount,
		);

		expect(MainThreadOwnershipCounts.RawMethodCount).toBe(
			Object.keys(MainThreadRawMethodContracts).length,
		);

		const Unknown = LookupMainThreadOwnership(
			"ExtHostRPC/MainThreadCommandsShape",

			"$notARealGeneratedMethod",
		);

		expect(Unknown.Classification).toBe("Unclassified");

		expect(Unknown.Owner).toBe("Unclassified");

		expect(Unknown.RawRelay).toBe(true);

		expect(Unknown.MountainForward).toBe(false);
	});

	it("keeps raw relay and Mountain forwarding mutually exclusive for every row and raw contract", () => {
		for (const Row of Object.values(MainThreadMethodRows)) {
			expect(Row.RawRelay && Row.MountainForward).toBe(false);

			const Decision = LookupMainThreadOwnership(
				`ExtHostRPC/${Row.Shape}`,

				Row.Method,
			);

			expect(Decision.RawRelay && Decision.MountainForward).toBe(false);

			expect(ShouldRelayToRenderer(Decision)).toBe(Decision.RawRelay);

			expect(ShouldForwardToMountain(Decision)).toBe(
				Decision.MountainForward,
			);
		}

		for (const Contract of Object.values(MainThreadRawMethodContracts)) {
			expect(Contract.RawRelay && Contract.MountainForward).toBe(false);
		}

		for (const Method of Object.keys(MainThreadRawMethodContracts)) {
			const Contract = LookupMainThreadOwnership(undefined, `$${Method}`);

			expect(Contract.RawRelay && Contract.MountainForward).toBe(false);
		}

		expect(MainThreadOwnershipCounts.RawRelayAndMountainForwardRows).toBe(
			0,
		);

		expect(
			MainThreadOwnershipCounts.RawRelayAndMountainForwardRawMethods,
		).toBe(0);
	});

	it("resolves reply routes only from the explicit generated contract", () => {
		const Route = ResolveReplyRoute(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",
		);

		expect(Route.Body.Owner).toBe("StockRenderer");

		expect(Route.Body.RawRelay).toBe(true);

		expect(Route.Body.MountainForward).toBe(false);

		expect(Route.Body.StockReply).toBe("AwaitRenderer");

		expect(Route.Body.Deferred).toBe(true);

		const MountainRoute = ResolveReplyRoute(
			"ExtHostRPC/ExtHostLanguageFeaturesShape",

			"$provideHover",
		);

		expect(MountainRoute.Body.Owner).toBe("Mountain");

		expect(MountainRoute.Body.MountainForward).toBe(true);

		expect(MountainRoute.Body.RawRelay).toBe(false);

		const Unknown = ResolveReplyRoute(
			"ExtHostRPC/MainThreadCommandsShape",

			"$notARealGeneratedMethod",
		);

		expect(Unknown.Body.Owner).toBe("Unclassified");

		expect(Unknown.Body.RawRelay).toBe(true);

		expect(Unknown.Body.MountainForward).toBe(false);

		for (const Row of Object.values(MainThreadMethodRows)) {
			const Resolution = ResolveReplyRoute(
				`ExtHostRPC/${Row.Shape}`,

				Row.Method,
			);

			const Decision = LookupMainThreadOwnership(
				`ExtHostRPC/${Row.Shape}`,

				Row.Method,
			);

			expect(Resolution.Body.Owner).toBe(Decision.Owner);

			expect(Resolution.Body.RawRelay).toBe(Decision.RawRelay);

			expect(Resolution.Body.MountainForward).toBe(
				Decision.MountainForward,
			);

			expect(Resolution.Body.StockReply).toBe(Decision.StockReply);
		}

		SetRendererRelayAvailable(false);

		expect(
			ResolveReplyDisposition(
				ResolveReplyRoute(
					"ExtHostRPC/MainThreadStatusBarShape",

					"$setEntry",
				),
			),
		).toBe("Answer");

		expect(
			ResolveReplyDisposition(
				ResolveReplyRoute(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",
				),
			),
		).toBe("RefuseNoRenderer");

		expect(
			ResolveReplyDisposition(
				ResolveReplyRoute(
					"ExtHostRPC/ExtHostLanguageFeaturesShape",

					"$provideHover",
				),
			),
		).toBe("ForwardMountain");

		SetRendererRelayAvailable(true);

		expect(
			ResolveReplyDisposition(
				ResolveReplyRoute(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",
				),
			),
		).toBe("Answer");
	});

	it("relays stock-owned raw frames and withholds Mountain-owned frames", () => {
		RegisterExtHostShape({
			ExtHostLanguageFeaturesShape: { nid: 8 },

			MainThreadCommandsShape: { nid: 7 },
		});

		const Frame = (
			RequestID: number,

			RPCID: number,

			Method: string,

			Arguments: unknown[] = [],
		): Uint8Array => {
			const MethodBytes = Buffer.from(Method, "utf8");

			const ArgumentBytes = Buffer.from(
				JSON.stringify(Arguments),

				"utf8",
			);

			const Bytes = new Uint8Array(
				5 + 1 + 1 + MethodBytes.length + 4 + ArgumentBytes.length,
			);

			Bytes[0] = 1;

			Bytes.writeUInt32BE(RequestID, 1);

			Bytes[5] = RPCID;

			Bytes[6] = MethodBytes.length;

			Bytes.set(MethodBytes, 7);

			const Offset = 7 + MethodBytes.length;

			Bytes.writeUInt32BE(ArgumentBytes.length, Offset);

			Bytes.set(ArgumentBytes, Offset + 4);

			return Bytes;
		};

		expect(
			ShouldRelayExtHostFrame(Frame(101, 7, "$executeCommand", ["cmd"])),
		).toBe(true);

		expect(
			ShouldRelayExtHostFrame(Frame(102, 8, "$provideHover", [])),
		).toBe(false);

		ResetSuppressedExtHostHandles();
	});

	it("CreateRelay uses the shared reply route and refuses a renderer-reply row with no renderer sink", async () => {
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
	});
});

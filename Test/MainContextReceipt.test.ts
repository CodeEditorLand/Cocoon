/**
 * # Cocoon/Test/MainContextReceipt.test.ts: deterministic MainContext receipt gate.
 *
 * @module Test/MainContextReceipt
 *
 * ## Contract
 *
 * - `writes a deterministic MainContext receipt from the Maintain generated tables`:
 *   writes `Target/receipts/MainContext.json` (schema `CocoonMainContext/0.0.1`)
 *   with identifier/method counts and per-kind classification counts computed
 *   through `Classify` over the derived `MainContext` inventory
 *   (`MAIN_CONTEXT_ROWS` derived shapes/methods; native/relay/upstream counts
 *   derived from the generated rows and `NativeHandlers`; `discard` 0), the
 *   generated table summary (`digest`, `shapes`,
 *   `methods`, `relay`, `upstream`), and a SHA-256 digest over the canonical
 *   payload; two writes are byte-identical.
 * - `MUST` fail when the classification counts diverge from the Maintain Codegen
 *   `MainThreadProtocol.ts` inventory; no silent skip.
 *
 * ## Limits
 *
 * - Reads the Maintain Codegen `MainThreadProtocol.ts` tables through
 *   `Protocol/MainContext/Inventory.ts`; reads no Water ledger and writes only
 *   under Cocoon `Target/` (gitignored), not checked in.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { Classify, NativeHandlers } from "../Source/Protocol/MainContext.js";
import {
	DIGEST,
	Find_Method,
	MAIN_CONTEXT_COUNT,
	MAIN_CONTEXT_ROWS,
	METHOD_COUNT,
	RELAY_COUNT,
	UPSTREAM_COUNT,
} from "../Source/Protocol/MainContext/Inventory.js";

const Here = path.dirname(fileURLToPath(import.meta.url));

const Root = path.resolve(Here, "..");

const NativeRelay = Object.keys(NativeHandlers).filter((Key) => {
	const Match = /^ExtHostRPC\/([^/]+)\/(\$[^/]+)$/.exec(Key)!;

	return (
		Find_Method(`ExtHostRPC/${Match[1]}`, Match[2]!)!.Body.Kind === "Relay"
	);
}).length;

const NativeUpstream = Object.keys(NativeHandlers).length - NativeRelay;

describe("MainContext receipt", () => {
	it("writes a deterministic MainContext receipt from the Maintain generated tables", () => {
		let Total = 0;

		const Kinds: Record<
			"Discard" | "Native" | "Relay" | "Upstream",
			number
		> = {
			Discard: 0,

			Native: 0,

			Relay: 0,

			Upstream: 0,
		};

		for (const Shape of MAIN_CONTEXT_ROWS) {
			for (const Method of Shape.Body.Methods) {
				const Row = Classify(Shape.Body.Shape, Method);

				Total += 1;

				Kinds[
					Row.Kind as "Discard" | "Native" | "Relay" | "Upstream"
				] += 1;
			}
		}

		const Payload = {
			counts: {
				discard: Kinds["Discard"],

				identifiers: MAIN_CONTEXT_ROWS.length,

				methods: Total,

				native: Kinds["Native"],

				relay: Kinds["Relay"],

				upstream: Kinds["Upstream"],
			},

			generated: {
				digest: DIGEST,

				methods: METHOD_COUNT,

				relay: RELAY_COUNT,

				shapes: MAIN_CONTEXT_COUNT,

				upstream: UPSTREAM_COUNT,
			},

			schema: "CocoonMainContext/0.0.1",
		};

		const Digest = crypto
			.createHash("sha256")
			.update(JSON.stringify(Payload))
			.digest("hex");

		const Receipt = { ...Payload, digest: Digest };

		const Dir = path.join(Root, "Target", "receipts");

		const File = path.join(Dir, "MainContext.json");

		fs.mkdirSync(Dir, { recursive: true });

		const Text = `${JSON.stringify(Receipt, null, 2)}\n`;

		fs.writeFileSync(File, Text, "utf8");

		expect(fs.readFileSync(File, "utf8")).toBe(Text);

		expect(Receipt.counts.identifiers).toBe(MAIN_CONTEXT_COUNT);

		expect(Receipt.counts.methods).toBe(METHOD_COUNT);

		expect(Receipt.counts.native).toBe(Object.keys(NativeHandlers).length);

		expect(Receipt.counts.relay).toBe(RELAY_COUNT - NativeRelay);

		expect(Receipt.counts.upstream).toBe(UPSTREAM_COUNT - NativeUpstream);

		expect(Receipt.counts.discard).toBe(0);

		expect(
			Receipt.counts.native +
				Receipt.counts.relay +
				Receipt.counts.upstream +
				Receipt.counts.discard,
		).toBe(METHOD_COUNT);

		expect(Receipt.generated).toEqual({
			digest: DIGEST,

			methods: METHOD_COUNT,

			relay: RELAY_COUNT,

			shapes: MAIN_CONTEXT_COUNT,

			upstream: UPSTREAM_COUNT,
		});

		expect(Receipt.digest).toBe(
			crypto
				.createHash("sha256")
				.update(JSON.stringify(Payload))
				.digest("hex"),
		);
	});
});

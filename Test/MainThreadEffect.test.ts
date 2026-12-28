/**
 * # Cocoon/Test/MainThreadEffect.test.ts: effect expectations derived from the generated MainThread ownership contract.
 *
 * @module Test/MainThreadEffect
 *
 * ## Contract
 *
 * - `MainThreadEffectExpectations` is derived from the generated
 *   `MainThreadMethodRows` and covers the effect-producing rows (edits,
 *   workspace edits, dialogs/toasts, commands, provider registration).
 * - `MainThreadEffectRawExpectations` is derived from the generated raw method
 *   contracts for the same wires.
 * - `EffectKindsOfMainThreadWire` is the one derivation rule; unknown wires
 *   yield an empty kind list.
 * - Every effect expectation is assigned to exactly one path
 *   (`SinglePath === true`) and `MainThreadEffectViolations` is empty.
 * - `MainThreadEffectCounts` is derived at module load and every kind count is
 *   a non-negative number; `FileStaged` has no MainThread wire.
 *
 * ## Limits
 *
 * - Static projection only; no runtime ledger state, no process or DOM.
 */

import { describe, expect, it } from "vitest";

import {
	EffectKindsOfMainThreadWire,
	MainThreadEffectCounts,
	MainThreadEffectExpectations,
	MainThreadEffectKinds,
	MainThreadEffectRawExpectations,
	MainThreadEffectViolations,
} from "../Source/Protocol/Ownership/MainThreadEffect.js";

const Find = (Key: string) =>
	MainThreadEffectExpectations.find((Each) => Each.Key === Key);

describe("MainThreadEffect", () => {
	it("derives the closed effect kinds and the wire rule", () => {
		expect(MainThreadEffectKinds).toEqual([
			"EditApplied",

			"WorkspaceEdit",

			"Dialog",

			"Toast",

			"CommandExecuted",

			"FileStaged",

			"ProviderRegistered",
		]);

		expect(EffectKindsOfMainThreadWire("$tryApplyEdits")).toEqual([
			"EditApplied",
		]);

		expect(EffectKindsOfMainThreadWire("tryApplyWorkspaceEdit")).toEqual([
			"WorkspaceEdit",
		]);

		expect(EffectKindsOfMainThreadWire("$showMessage")).toEqual([
			"Toast",

			"Dialog",
		]);

		expect(EffectKindsOfMainThreadWire("$showOpenDialog")).toEqual([
			"Dialog",
		]);

		expect(EffectKindsOfMainThreadWire("$executeCommand")).toEqual([
			"CommandExecuted",
		]);

		expect(EffectKindsOfMainThreadWire("$registerHoverProvider")).toEqual([
			"ProviderRegistered",
		]);

		expect(EffectKindsOfMainThreadWire("$unknownMethod")).toEqual([]);
	});

	it("covers the generated effect rows", () => {
		expect(Find("MainThreadTextEditorsShape/$tryApplyEdits")).toMatchObject(
			{ Kinds: ["EditApplied"], Owner: "StockRenderer" },
		);

		expect(
			Find("MainThreadBulkEditsShape/$tryApplyWorkspaceEdit"),
		).toMatchObject({ Kinds: ["WorkspaceEdit"] });

		expect(Find("MainThreadCommandsShape/$executeCommand")).toMatchObject({
			Kinds: ["CommandExecuted"],
		});

		expect(Find("MainThreadDiaglogsShape/$showOpenDialog")).toMatchObject({
			Kinds: ["Dialog"],
		});

		expect(
			Find("MainThreadLanguageFeaturesShape/$registerHoverProvider"),
		).toMatchObject({ Kinds: ["ProviderRegistered"] });

		expect(MainThreadEffectExpectations.length).toBeGreaterThan(0);

		expect(MainThreadEffectRawExpectations.length).toBeGreaterThan(0);
	});

	it("assigns every effect expectation to exactly one path", () => {
		expect(MainThreadEffectViolations).toEqual([]);

		for (const Row of [
			...MainThreadEffectExpectations,
			...MainThreadEffectRawExpectations,
		]) {
			expect(Row.SinglePath).toBe(true);

			expect(Row.Kinds.length).toBeGreaterThan(0);

			expect(Row.Key.length).toBeGreaterThan(0);

			expect(Row.Wire.length).toBeGreaterThan(0);
		}
	});

	it("keeps raw expectations aligned with the generated raw contracts", () => {
		const Raw = MainThreadEffectRawExpectations.find(
			(Each) => Each.Wire === "tryApplyEdits",
		);

		expect(Raw).toMatchObject({
			Key: "RawMethodContract.tryApplyEdits",

			Kinds: ["EditApplied"],

			Method: "$tryApplyEdits",

			Shape: "*",
		});

		expect(
			MainThreadEffectRawExpectations.find(
				(Each) => Each.Wire === "executeCommand",
			),
		).toMatchObject({ Kinds: ["CommandExecuted"] });
	});

	it("reports derived counts and leaves FileStaged without a MainThread wire", () => {
		expect(MainThreadEffectCounts.Expectations).toBe(
			MainThreadEffectExpectations.length,
		);

		expect(MainThreadEffectCounts.RawExpectations).toBe(
			MainThreadEffectRawExpectations.length,
		);

		expect(MainThreadEffectCounts.Violations).toBe(0);

		expect(MainThreadEffectCounts.ByKind.FileStaged).toBe(0);

		expect(MainThreadEffectCounts.ByKind.EditApplied).toBeGreaterThan(0);

		expect(MainThreadEffectCounts.ByKind.WorkspaceEdit).toBeGreaterThan(0);

		expect(MainThreadEffectCounts.ByKind.CommandExecuted).toBeGreaterThan(
			0,
		);

		expect(
			MainThreadEffectCounts.ByKind.ProviderRegistered,
		).toBeGreaterThan(0);
	});
});

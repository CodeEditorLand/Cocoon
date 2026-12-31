/**
 * # Cocoon/Test/Tiles.test.ts: tile rows and InitData defaults gate.
 *
 * @module Test/Tiles
 *
 * ## Contract
 *
 * - `tile rows are unique, declared and evidenced`: every `CocoonTiles` row has
 *   a unique `ID` of the form `Cocoon/<Surface>/$<Method>`, a `Surface` in the
 *   Maintain Codegen `MainThreadProtocol.ts` shape rows (for `MainContext`) or
 *   the Maintain Codegen `ReverseProtocol.ts` `ExtHost*Shape` rows, a `Method`
 *   declared for that shape, a `Kind` in `Native`/`Relay`/`Discard`/`Upstream`,
 *   and a non-empty `Evidence`.
 * - `tile rows match the boundary tables`: `Relay` tiles equal `DriveCalls` (5) + `DeltaCalls` (1)
 *   and `Native` tiles equal `NativeHandlers` keys (6); every `Native` tile
 *   classifies as `Native`; `ReasonRules` carries the `Discard`, `Relay`,
 *   `RelayFailed`, `RelayPassthrough`, `Unknown` and `Upstream` reason
 *   prefixes.
 * - `tile surfaces carry Maintain product metadata`: every `Native` tile
 *   surface has a derived `MainContext` shape row (`Find_Shape`) with
 *   `State: "ProductTile"`, `Corroborated`/`Product` true and the tile method
 *   declared; every `Relay` tile surface is declared in `ReverseProtocolShapes`
 *   with the tile method declared.
 * - `InitData defaults match BuildInitData fallback output`: with no
 *   `product.json` and empty extension roots, `BuildInitData` returns every
 *   `InitDataDefaults` value (`autoStart`, `uiKind`, `workspace`,
 *   `remote.isRemote`, `logLevel`, `version`, `commit`, `quality`,
 *   `environment.appName`, telemetry seeds) and leaves `landConfiguration`
 *   absent so `Drive` falls back to empty configuration scopes.
 * - `MUST` fail with a clear message when a tile surface or method is not
 *   declared in the Maintain generated protocol tables; no silent skip.
 *
 * ## Limits
 *
 * - Reads the Maintain Codegen `MainThreadProtocol.ts` rows (through the derived
 *   `MainContext` inventory) and `ReverseProtocol.ts` shape rows; reads no Water
 *   ledger and does not promote or demote tiles.
 * - Does not enumerate the generated `Relay`/`Upstream` method rows (covered by
 *   `Test/MainContext.test.ts`).
 */

import fs from "node:fs";

import os from "node:os";

import path from "node:path";

import { describe, expect, it } from "vitest";

import { DeltaCalls, DriveCalls } from "../Source/Protocol/Drive.js";

import { ReverseProtocolShapes } from "../Source/Protocol/Generated/ReverseProtocol.js";

import { BuildInitData } from "../Source/Protocol/InitData.js";

import {
	Classify,
	NativeHandlers,
	ReasonRules,
} from "../Source/Protocol/MainContext.js";

import {
	Find_Shape,
	MAIN_CONTEXT_ROWS,
} from "../Source/Protocol/MainContext/Inventory.js";

import {
	CocoonTiles,
	Evidence_Errors,
	Evidence_Of,
	Handle,
	InitDataDefaults,
	Known,
	Path_Errors,
} from "../Source/Protocol/Tiles.js";

const Declared = new Map<string, readonly string[]>();

for (const Row of MAIN_CONTEXT_ROWS) Declared.set(Row.Body.Shape, Row.Body.Methods);

for (const Row of ReverseProtocolShapes) Declared.set(Row.Name, Row.Methods);

describe("Cocoon tile rows", () => {
	it("tile rows are unique, declared and evidenced", () => {
		expect(CocoonTiles.length).toBe(12);

		const IDs = new Set<string>();

		for (const Tile of CocoonTiles) {
			expect(Tile.ID, Tile.ID).toBe(
				`Cocoon/${Tile.Surface}/${Tile.Method}`,
			);

			expect(IDs.has(Tile.ID), Tile.ID).toBe(false);

			IDs.add(Tile.ID);

			expect(["Native", "Relay", "Discard", "Upstream"]).toContain(
				Tile.Kind,
			);

			expect(Tile.Evidence.length, Tile.ID).toBeGreaterThan(0);

			const Shape = Tile.Surface.replace(/^ExtHostRPC\//, "");

			expect(Declared.has(Shape), Tile.ID).toBe(true);

			expect(
				(Declared.get(Shape) ?? []).includes(Tile.Method),

				Tile.ID,
			).toBe(true);
		}
	});

	it("tile rows match the boundary tables", () => {
		const Relay = CocoonTiles.filter((Tile) => Tile.Kind === "Relay");

		const Native = CocoonTiles.filter((Tile) => Tile.Kind === "Native");

		expect(Relay).toHaveLength(6);

		expect(Native).toHaveLength(6);

		expect(
			Relay.map(
				(Tile) =>
					`${Tile.Surface.replace(/^ExtHostRPC\//, "")}/${Tile.Method}`,
			).sort(),
		).toEqual(
			[...DriveCalls, ...DeltaCalls]
				.map(({ Shape, Method }) => `${Shape}/${Method}`)
				.sort(),
		);

		expect(
			Native.map((Tile) => `${Tile.Surface}/${Tile.Method}`).sort(),
		).toEqual(Object.keys(NativeHandlers).sort());

		for (const Tile of Native) {
			expect(
				Classify(Tile.Surface.replace(/^ExtHostRPC\//, ""), Tile.Method)
					.Kind,

				Tile.ID,
			).toBe("Native");
		}

		expect(ReasonRules).toEqual({
			Discard: "Cocoon:MainContext:Discard:",

			Relay: "Cocoon:MainContext:Relay:",

			RelayFailed: "Cocoon:MainContext:Relay:Failed:",

			RelayPassthrough: "Cocoon:MainContext:Relay:Passthrough:",

			Unknown: "Cocoon:MainContext:Unknown:",

			Upstream: "Cocoon:MainContext:Upstream:",
		});
	});

	it("registry lookup and evidence/path checks", () => {
		expect(Evidence_Errors()).toEqual([]);

		expect(Path_Errors()).toEqual([]);

		for (const Tile of CocoonTiles) {
			expect(Known(Tile.Surface, Tile.Method), Tile.ID).toBe(true);

			expect(Handle(Tile.Surface, Tile.Method), Tile.ID).toEqual(Tile);

			expect(Evidence_Of(Tile), Tile.ID).toBe(Tile.Evidence);
		}

		expect(Known("ExtHostRPC/MainThreadWindowShape", "$missing")).toBe(
			false,
		);

		expect(Handle("ExtHostRPC/MainThreadWindowShape", "$missing")).toBe(
			undefined,
		);
	});

	it("tile surfaces carry Maintain product metadata", () => {
		for (const Tile of CocoonTiles) {
			const Shape = Tile.Surface.replace(/^ExtHostRPC\//, "");

			const MainRow = Find_Shape(Tile.Surface);

			if (Tile.Kind === "Native") {
				expect(MainRow, Tile.ID).toBeDefined();

				expect(MainRow!.Body.State, Tile.ID).toBe("ProductTile");

				expect(MainRow!.Body.Corroborated, Tile.ID).toBe(true);

				expect(MainRow!.Body.Product, Tile.ID).toBe(true);

				expect(MainRow!.Body.Methods, Tile.ID).toContain(Tile.Method);
			} else {
				expect(MainRow, Tile.ID).toBeUndefined();

				const ReverseRow = ReverseProtocolShapes.find(
					(Row) => Row.Name === Shape,
				);

				expect(ReverseRow, Tile.ID).toBeDefined();

				expect(ReverseRow!.Methods, Tile.ID).toContain(Tile.Method);
			}
		}
	});

	it("InitData defaults match BuildInitData fallback output", () => {
		const Saved = new Map<string, string | undefined>();

		const SetEnv = (Key: string, Value: string | undefined): void => {
			if (!Saved.has(Key)) Saved.set(Key, process.env[Key]);

			if (Value === undefined) delete process.env[Key];
			else process.env[Key] = Value;
		};

		try {
			const Root = fs.mkdtempSync(
				path.join(os.tmpdir(), "cocoon-tiles-"),
			);

			const Out = path.join(Root, "out");

			fs.mkdirSync(Out, { recursive: true });

			SetEnv("LAND_INIT_DATA_FILE", undefined);

			SetEnv("LAND_EXTENSION_DIRS", path.join(Root, "no-extensions"));

			SetEnv("LAND_STORAGE_HOME", path.join(Root, "storage"));

			SetEnv("LAND_LOGS_DIR", path.join(Root, "logs"));

			SetEnv("ProductCommit", undefined);

			SetEnv("ProductQuality", undefined);

			SetEnv("ProductVersion", undefined);

			const Data = BuildInitData(Out);

			const Read = (Field: string): unknown =>
				Field.split(".").reduce<any>(
					(Current, Part) => Current?.[Part],

					Data,
				);

			for (const Default of InitDataDefaults) {
				expect(Default.Reason.length, Default.Field).toBeGreaterThan(0);

				expect(Read(Default.Field), Default.Field).toEqual(
					Default.Value,
				);
			}

			expect(Data.landConfiguration).toBeUndefined();
		} finally {
			for (const [Key, Value] of Saved) {
				if (Value === undefined) delete process.env[Key];
				else process.env[Key] = Value;
			}
		}
	});
});

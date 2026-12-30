/**
 * # Cocoon/Source/Protocol/Ownership/MainThreadEffect.ts: effect expectations derived from the generated MainThread ownership contract.
 *
 * @module Protocol/Ownership/MainThreadEffect
 *
 * ## Contract
 *
 * - `MainThreadEffectKinds` is the closed set of user-visible effect kinds shared with the runtime ledger: `EditApplied`, `WorkspaceEdit`, `Dialog`, `Toast`, `CommandExecuted`, `FileStaged` and `ProviderRegistered`.
 * - `EffectKindsOfMainThreadWire(Wire) -> MainThreadEffectKind[]`: the one derivation rule from a generated wire/method name to the user-visible effect kinds that request can produce. No method list is maintained here; the generated `MainThreadMethodRows` / `MainThreadRawMethodContracts` are the ownership contract and the rows are walked at module load.
 * - `MainThreadEffectExpectations`: one row per generated `MainThreadMethodRows` entry whose wire produces an effect, carrying `Key`, `Shape`, `Method`, `Wire`, `Kinds`, `Owner`, `RawRelay`, `MountainForward` and `SinglePath`.
 * - `MainThreadEffectRawExpectations`: the same derivation over the generated raw method contracts (`Shape = "*"`).
 * - `MainThreadEffectViolations`: effect-producing rows whose generated contract lets both paths own the effect without the explicit `Owner=Split` + `SideEffect=NonOverlapping` contract. Generated rows are validated, so this is the packaged conformance double-effect check over the contract itself.
 * - `MainThreadEffectCounts`: `Expectations`, `RawExpectations`, `Violations` and per-kind `ByKind` counts, all derived from the generated rows at module load.
 * - `MUST NOT` import runtime state or record effects; this module only projects the generated ownership contract.
 *
 * ## Limits
 *
 * - The derivation is name-based because the generated contract carries ownership/side-effect fields, not effect kinds. `showMessage` is listed as both `Toast` and `Dialog` because the modal flag is a runtime option.
 * - `FileStaged` has no MainThread wire (SCM stage is a workbench command); the kind exists in the shared ledger but has no expectation row here.
 */

import {
	MainThreadMethodRows,
	MainThreadRawMethodContracts,
	type MainThreadMethodRow,
	type MainThreadRawMethodContract,
} from "../Generated/MainThreadProtocol.js";

/** Closed set of user-visible effect kinds shared with the runtime ledger. */
export const MainThreadEffectKinds = [
	"EditApplied",

	"WorkspaceEdit",

	"Dialog",

	"Toast",

	"CommandExecuted",

	"FileStaged",

	"ProviderRegistered",
] as const;

/** Typed user-visible effect kind. */
export type MainThreadEffectKind = (typeof MainThreadEffectKinds)[number];

/** One effect expectation projected from a generated MainThread row. */
export interface MainThreadEffectExpectation {

	/** Generated row key (`Shape/$method`). */
	readonly Key: string;

	/** Generated shape name. */
	readonly Shape: string;

	/** Generated wire method (`$method`). */
	readonly Method: string;

	/** Generated wire spelling without the proxy `$`. */
	readonly Wire: string;

	/** User-visible effect kinds this request can produce. */
	readonly Kinds: readonly MainThreadEffectKind[];

	/** Generated owner (`Mountain`, `Split`, `StockRenderer`). */
	readonly Owner: string;

	/** Generated raw relay flag. */
	readonly RawRelay: boolean;

	/** Generated Mountain forwarding flag. */
	readonly MountainForward: boolean;

	/** Whether the generated contract assigns the effect to exactly one path. */
	readonly SinglePath: boolean;
}

/**
 * The one derivation rule from a generated wire/method name to the effect
 * kinds that request can produce.
 */
export const EffectKindsOfMainThreadWire = (
	Wire: string,
): readonly MainThreadEffectKind[] => {

	const Name = Wire.startsWith("$") ? Wire.slice(1) : Wire;

	if (Name === "tryApplyEdits" || Name === "applyEdits") {
		return ["EditApplied"];
	}

	if (
		Name === "tryApplyWorkspaceEdit" ||
		Name === "tryApplyWorkspaceEditSequence" ||
		Name === "applyWorkspaceEdit"
	) {
		return ["WorkspaceEdit"];
	}

	if (
		Name === "showMessage" ||
		/^show(?:Information|Warning|Error)Message$/.test(Name)
	) {
		return ["Toast", "Dialog"];
	}

	if (Name === "showOpenDialog" || Name === "showSaveDialog") {
		return ["Dialog"];
	}

	if (Name === "executeCommand" || Name === "executeResourceCommand") {
		return ["CommandExecuted"];
	}

	if (/^register[A-Za-z0-9]*(?:Provider|Support)$/.test(Name)) {
		return ["ProviderRegistered"];
	}

	return [];
};

/** Whether one generated contract row assigns the effect to exactly one path. */
const SinglePathOf = (
	Owner: string,

	RawRelay: boolean,

	MountainForward: boolean,

	SideEffect: string,
): boolean =>
	!RawRelay ||
	!MountainForward ||
	(Owner === "Split" && SideEffect === "NonOverlapping");

const RowExpectation = (
	Key: string,

	Row: MainThreadMethodRow,
): MainThreadEffectExpectation | undefined => {

	const WireKinds = EffectKindsOfMainThreadWire(Row.Wire ?? Row.Method);

	const Kinds =
		WireKinds.length > 0
			? WireKinds
			: EffectKindsOfMainThreadWire(Row.Method);

	if (Kinds.length === 0) return undefined;

	return {
		Key,

		Kinds,

		Method: Row.Method,

		MountainForward: Row.MountainForward,

		Owner: Row.Owner,

		RawRelay: Row.RawRelay,

		Shape: Row.Shape,

		SinglePath: SinglePathOf(
			Row.Owner,

			Row.RawRelay,

			Row.MountainForward,

			Row.SideEffect,
		),

		Wire: Row.Wire ?? Row.Method.replace(/^\$/, ""),
	};
};

const RawExpectation = (
	Wire: string,

	Contract: MainThreadRawMethodContract,
): MainThreadEffectExpectation | undefined => {

	const Kinds = EffectKindsOfMainThreadWire(Wire);

	if (Kinds.length === 0) return undefined;

	return {
		Key: `RawMethodContract.${Wire}`,

		Kinds,

		Method: `$${Wire}`,

		MountainForward: Contract.MountainForward,

		Owner: Contract.Owner,

		RawRelay: Contract.RawRelay,

		Shape: "*",

		SinglePath: SinglePathOf(
			Contract.Owner,

			Contract.RawRelay,

			Contract.MountainForward,

			Contract.SideEffect,
		),

		Wire,
	};
};

/** Effect expectations derived from the generated MainThread method rows. */
export const MainThreadEffectExpectations: readonly MainThreadEffectExpectation[] =
	Object.entries(MainThreadMethodRows)
		.map(([Key, Row]) => RowExpectation(Key, Row))
		.filter(
			(Each): Each is MainThreadEffectExpectation => Each !== undefined,
		)
		.sort((Left, Right) => Left.Key.localeCompare(Right.Key));

/** Effect expectations derived from the generated raw method contracts. */
export const MainThreadEffectRawExpectations: readonly MainThreadEffectExpectation[] =
	Object.entries(MainThreadRawMethodContracts)
		.map(([Wire, Contract]) => RawExpectation(Wire, Contract))
		.filter(
			(Each): Each is MainThreadEffectExpectation => Each !== undefined,
		)
		.sort((Left, Right) => Left.Key.localeCompare(Right.Key));

/** Effect-producing rows whose generated contract lets both paths own the effect. */
export const MainThreadEffectViolations: readonly MainThreadEffectExpectation[] =
	[
		...MainThreadEffectExpectations,
		...MainThreadEffectRawExpectations,
	].filter((Each) => !Each.SinglePath);

/** Counts derived from the generated rows at module load. */
export const MainThreadEffectCounts = {

	ByKind: ((): Record<MainThreadEffectKind, number> => {
		const Counts: Record<MainThreadEffectKind, number> = {
			CommandExecuted: 0,

			Dialog: 0,

			EditApplied: 0,

			FileStaged: 0,

			ProviderRegistered: 0,

			Toast: 0,

			WorkspaceEdit: 0,
		};

		for (const Row of [
			...MainThreadEffectExpectations,
			...MainThreadEffectRawExpectations,
		]) {
			for (const Kind of Row.Kinds) Counts[Kind] += 1;
		}

		return Counts;
	})(),

	Expectations: MainThreadEffectExpectations.length,

	RawExpectations: MainThreadEffectRawExpectations.length,

	Violations: MainThreadEffectViolations.length,
} as const;

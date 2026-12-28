/**
 * # Cocoon/Source/Protocol/Ownership/MainThreadOwnership.ts: thin lookup over the Maintain-generated MainThread ownership contract.
 *
 * @module Protocol/Ownership/MainThreadOwnership
 *
 * ## Contract
 *
 * - `LookupMainThreadOwnership(Surface, Method) -> MainThreadOwnershipDecision`:
 *   returns the explicit generated contract for one ext-host MainThread call
 *   from `Protocol/Generated/MainThreadProtocol.ts` (Maintain Codegen
 *   MainThreadProtocol). No ownership table is maintained here.
 * - A known shape/method returns its generated `MainThreadMethodRows` row with
 *   `RawRelay`, `MountainForward`, `StockReply`, `MountainReply`,
 *   `RequiresReplyRouting`, `EventForwarding`, `Refresh`, `SideEffect`,
 *   `ProviderIdOwner`, `ObjectKey`, `Guard`, `Origin` and `Register`.
 * - A generated row that lacks any explicit contract field is refused with an
 *   explicit error; no runtime default reconstructs ownership from `Owner` or
 *   `ReturnVoid`.
 * - A raw ext-host frame (`Surface = undefined`) returns the generated
 *   `MainThreadRawMethodContracts` entry for the bare method name, which is the
 *   explicit validated union contract for shared method names.
 * - Non-MainThread surfaces always forward to Mountain and never participate in
 *   the raw MainThread relay policy.
 * - An unknown method is an explicit `Unclassified` decision (never an implicit
 *   `Split`): it is stock-only raw relay (`RawRelay=true`,
 *   `MountainForward=false`, `SideEffect="StockOnly"`), so `RawRelay` and
 *   `MountainForward` stay mutually exclusive and the stock renderer remains
 *   the only candidate owner. Non-MainThread surfaces are the explicit
 *   Mountain-only counterpart.
 * - `ShouldRelayToRenderer(Decision)` returns the explicit `RawRelay` field and
 *   `ShouldForwardToMountain(Decision)` returns the explicit `MountainForward`
 *   field. Reply waits and renderer/Mountain replies are resolved by the shared
 *   `Protocol/Reply` runtime (`ResolveReplyRoute`) from the same generated
 *   fields; there is no transitional two-path fallback here.
 * - `MainThreadOwnershipCounts`: counts derived from the generated rows and raw
 *   method contracts at module load (never hand-authored).
 *
 * ## Why
 *
 * Ext-host MainThread calls reach both the stock renderer (raw relay) and
 * Cocoon Relay/Mountain/Sky. The generated contract gives every method one
 * explicit owner decision so each method has one owner, while the single
 * generated artifact remains `Generated/MainThreadProtocol.ts`.
 *
 * ## Limits
 *
 * - Methods not present in the generated upstream rows are `Unclassified` with
 *   conservative raw relay plus Mountain forwarding; they are never emitted as
 *   `Split` rows.
 */

import {
	MainThreadMethodRows,
	MainThreadRawMethodContracts,
	type MainThreadEventForwarding,
	type MainThreadGuard,
	type MainThreadMethodRow,
	type MainThreadMountainReply,
	type MainThreadOrigin,
	type MainThreadOwner,
	type MainThreadRawMethodContract,
	type MainThreadSideEffect,
	type MainThreadStockReply,
} from "../Generated/MainThreadProtocol.js";

export type { MainThreadOwner };

/** Runtime owner including the explicit unknown-method classification. */
export type MainThreadOwnershipOwner = MainThreadOwner | "Unclassified";

/** How the runtime decision was produced. */
export type MainThreadClassification =
	"Row" | "RawMethodContract" | "NonMainThreadSurface" | "Unclassified";

export interface MainThreadOwnershipDecision {

	readonly Owner: MainThreadOwnershipOwner;

	readonly Reason: string;

	readonly Shape?: string;

	readonly Method?: string;

	readonly Classification: MainThreadClassification;

	readonly RawRelay: boolean;

	readonly MountainForward: boolean;

	readonly StockReply: MainThreadStockReply;

	readonly MountainReply: MainThreadMountainReply;

	readonly RequiresReplyRouting: boolean;

	readonly EventForwarding: MainThreadEventForwarding;

	readonly SideEffect: MainThreadSideEffect;

	readonly ObjectKey?: string;

	readonly Guard: MainThreadGuard | null;

	readonly Origin: MainThreadOrigin;

	readonly Register: boolean;
}

/** Strips the `ExtHostRPC/` prefix from a Relay surface name, keeping the generated `*Shape` key. */
const NormalizeSurface = (Surface: string | undefined): string | undefined => {

	if (!Surface) return undefined;

	return Surface.startsWith("ExtHostRPC/")

		? Surface.slice("ExtHostRPC/".length)

		: Surface;
};

/** Strips the proxy `$` prefix from a wire method name. */
const NormalizeMethod = (Method: string): string =>
	Method.startsWith("$") ? Method.slice(1) : Method;

const RowDecision = (
	Row: MainThreadMethodRow,

	Shape: string,

	Method: string,
): MainThreadOwnershipDecision => {

	RequireExplicitRowContract(Row, `${Shape}/${Method}`);

	return {
		Classification: "Row",

		EventForwarding: Row.EventForwarding,

		Guard: Row.Guard,

		Method,

		MountainForward: Row.MountainForward,

		MountainReply: Row.MountainReply,

		ObjectKey: Row.ObjectKey,

		Origin: Row.Origin,

		Owner: Row.Owner,

		RawRelay: Row.RawRelay,

		Reason: Row.Reason,

		Register: Row.Register === true,

		RequiresReplyRouting: Row.RequiresReplyRouting,

		Shape,

		SideEffect: Row.SideEffect,

		StockReply: Row.StockReply,
	};
};

/** Refuses a generated row that does not carry the full explicit contract. */
const RequireExplicitRowContract = (
	Row: MainThreadMethodRow,

	Key: string,
): void => {

	const StockReplyOk =
		Row.StockReply === "None" || Row.StockReply === "AwaitRenderer";

	const MountainReplyOk =
		Row.MountainReply === "None" || Row.MountainReply === "RelayResult";

	if (
		typeof Row.RawRelay !== "boolean" ||
		typeof Row.MountainForward !== "boolean" ||
		typeof Row.RequiresReplyRouting !== "boolean" ||
		!StockReplyOk ||
		!MountainReplyOk ||
		typeof Row.Register !== "boolean" ||
		typeof Row.SideEffect !== "string" ||
		typeof Row.EventForwarding !== "string" ||
		typeof Row.ObjectKey !== "string" ||
		typeof Row.Origin !== "string"
	) {
		throw new Error(
			`Ownership: generated row ${Key} lacks explicit contract fields; regenerate MainThreadProtocol.ts instead of defaulting ownership`,
		);
	}

	RequireExclusiveContract(
		Row.Owner,

		Row.RawRelay,

		Row.MountainForward,

		Row.SideEffect,

		Key,
	);
};

/** Refuses a contract whose raw relay and Mountain forwarding overlap without an explicit non-overlapping Split. */
const RequireExclusiveContract = (
	Owner: MainThreadOwner,

	RawRelay: boolean,

	MountainForward: boolean,

	SideEffect: MainThreadSideEffect,

	Key: string,
): void => {

	if (!RawRelay && !MountainForward) {
		throw new Error(
			`Ownership: ${Key} has neither RawRelay nor MountainForward; every generated row must declare one owner path`,
		);
	}

	if (
		RawRelay &&
		MountainForward &&
		!(Owner === "Split" && SideEffect === "NonOverlapping")
	) {
		throw new Error(
			`Ownership: ${Key} sets RawRelay and MountainForward without an explicit Owner=Split + SideEffect=NonOverlapping contract`,
		);
	}
};

/** Registration flag for a shape-less raw method, read from the generated rows. */
const RegisterOfRawContract = (
	Contract: MainThreadRawMethodContract,

	Wire: string,
): boolean => {

	for (const Shape of Contract.Shapes) {
		const Row = MainThreadMethodRows[`${Shape}/${Wire}`];

		if (Row?.Register === true) return true;
	}

	return false;
};

const RawDecision = (
	Contract: MainThreadRawMethodContract,

	Wire: string,
): MainThreadOwnershipDecision => {

	RequireExclusiveContract(
		Contract.Owner,

		Contract.RawRelay,

		Contract.MountainForward,

		Contract.SideEffect,

		`RawMethodContract.${Wire}`,
	);

	return {
		Classification: "RawMethodContract",

		EventForwarding: Contract.EventForwarding,

		Guard: Contract.Guard,

		Method: Wire,

		MountainForward: Contract.MountainForward,

		MountainReply: Contract.MountainReply,

		Origin: Contract.Origin,

		Owner: Contract.Owner,

		RawRelay: Contract.RawRelay,

		Reason: Contract.Reason,

		Register: RegisterOfRawContract(Contract, Wire),

		RequiresReplyRouting: Contract.RequiresReplyRouting,

		SideEffect: Contract.SideEffect,

		StockReply: Contract.StockReply,
	};
};

const NonMainThreadDecision = (Shape: string): MainThreadOwnershipDecision => ({
	Classification: "NonMainThreadSurface",

	EventForwarding: "None",

	Guard: { Condition: "OriginExtHost", YieldTo: "Mountain" },

	MountainForward: true,

	MountainReply: "RelayResult",

	Origin: "Any",

	Owner: "Mountain",

	RawRelay: false,

	Reason: `non-MainThread surface ${Shape}: only Mountain forwarding applies`,

	Register: false,

	RequiresReplyRouting: false,

	Shape,

	SideEffect: "MountainOnly",

	StockReply: "None",
});

const UnclassifiedDecision = (
	Shape: string | undefined,

	Wire: string,

	Reason: string,
): MainThreadOwnershipDecision => ({
	Classification: "Unclassified",

	EventForwarding: "None",

	Guard: null,

	Method: Wire,

	MountainForward: false,

	MountainReply: "None",

	Origin: "Any",

	Owner: "Unclassified",

	RawRelay: true,

	Reason,

	Register: false,

	RequiresReplyRouting: false,

	Shape,

	SideEffect: "StockOnly",

	StockReply: "None",
});

const CountRows = (): Record<MainThreadOwner, number> => {

	const Counts: Record<MainThreadOwner, number> = {
		Mountain: 0,

		Split: 0,

		StockRenderer: 0,
	};

	for (const Row of Object.values(MainThreadMethodRows))

		Counts[Row.Owner] += 1;

	return Counts;
};

const CountRawMethods = (): Record<MainThreadOwner, number> => {

	const Counts: Record<MainThreadOwner, number> = {
		Mountain: 0,

		Split: 0,

		StockRenderer: 0,
	};

	for (const Contract of Object.values(MainThreadRawMethodContracts)) {
		Counts[Contract.Owner] += 1;
	}

	return Counts;
};

const RowCounts = CountRows();

const RawCounts = CountRawMethods();

const AwaitRendererRows = Object.values(MainThreadMethodRows).filter(
	(Row) => Row.StockReply === "AwaitRenderer",
).length;

const ReplyRoutingRows = Object.values(MainThreadMethodRows).filter(
	(Row) => Row.RequiresReplyRouting,
).length;

const AmbiguousRawMethods = Object.values(MainThreadRawMethodContracts).filter(
	(Contract) => Contract.Ambiguous,
).length;

const RawRelayAndMountainForwardRows = Object.values(
	MainThreadMethodRows,
).filter((Row) => Row.RawRelay && Row.MountainForward).length;

const RawRelayAndMountainForwardRawMethods = Object.values(
	MainThreadRawMethodContracts,
).filter((Contract) => Contract.RawRelay && Contract.MountainForward).length;

/** Counts derived from the generated rows at module load. */
export const MainThreadOwnershipCounts = {

	AmbiguousRawMethods,

	AwaitRendererRows,

	MethodCount: Object.keys(MainThreadMethodRows).length,

	RawMethodCount: Object.keys(MainThreadRawMethodContracts).length,

	RawMethods: RawCounts,

	RawRelayAndMountainForwardRawMethods,

	RawRelayAndMountainForwardRows,

	ReplyRoutingRows,

	Rows: RowCounts,

	ShapeCount: new Set(
		Object.values(MainThreadMethodRows).map((Row) => Row.Shape),
	).size,
} as const;

/**
 * Looks up the generated ownership contract for one ext-host MainThread call.
 * Pass `Surface = undefined` for a raw ext-host frame, which has no shape name.
 */
export const LookupMainThreadOwnership = (
	Surface: string | undefined,

	Method: string,
): MainThreadOwnershipDecision => {

	const Shape = NormalizeSurface(Surface);

	const Name = NormalizeMethod(Method);

	const Wire = Method.startsWith("$") ? Method : `$${Name}`;

	if (Shape !== undefined) {
		if (!Shape.startsWith("MainThread")) {
			return NonMainThreadDecision(Shape);
		}

		const Row = MainThreadMethodRows[`${Shape}/${Wire}`];

		if (Row) {
			return RowDecision(Row, Shape, Wire);
		}

		return UnclassifiedDecision(
			Shape,

			Wire,

			`unclassified ${Shape} method ${Wire} is not declared in the generated upstream MainThread rows; no implicit Split, explicit Unclassified stock-only raw relay (RawRelay=true, MountainForward=false)`,
		);
	}

	const Contract = MainThreadRawMethodContracts[Name];

	if (Contract) {
		return RawDecision(Contract, Wire);
	}

	return UnclassifiedDecision(
		undefined,

		Wire,

		`unclassified ext-host method ${Wire} is not declared in the generated upstream MainThread rows or raw method contracts; no implicit Split, explicit Unclassified stock-only raw relay (RawRelay=true, MountainForward=false)`,
	);
};

/** Whether the raw ext-host frame must be relayed to the stock renderer. */
export const ShouldRelayToRenderer = (
	DecisionValue: MainThreadOwnershipDecision,
): boolean => DecisionValue.RawRelay;

/** Whether Cocoon Relay must forward the call to Mountain. */
export const ShouldForwardToMountain = (
	DecisionValue: MainThreadOwnershipDecision,
): boolean => DecisionValue.MountainForward;

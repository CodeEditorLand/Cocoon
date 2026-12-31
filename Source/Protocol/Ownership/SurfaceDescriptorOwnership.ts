/**
 * # Cocoon/Source/Protocol/Ownership/SurfaceDescriptorOwnership.ts: MainThread ownership projected from the generated SurfaceDescriptor TS rows.
 *
 * @module Protocol/Ownership/SurfaceDescriptorOwnership
 *
 * ## Contract
 *
 * - Consumes the Maintain-generated `Element/Wind/Source/Transport/Generated/SurfaceDescriptor.ts`
 *   projection (`SurfaceDescriptorRows`); no ownership table is maintained here.
 * - `LookupMainThreadOwnership(Surface, Method)` derives the owner decision from
 *   the `Kind=MainThreadProtocol`, `Family=MainThreadProtocol` descriptor rows:
 *   `Owner` decides `RawRelay`/`MountainForward` (StockRenderer = raw relay,
 *   any other owner = Mountain forwarding), `ReplyPolicy` decides
 *   `StockReply`/`RequiresReplyRouting`, `EffectPolicy` carries `SideEffect`,
 *   `Guard` carries the `Condition|YieldTo` owner gate, and `Codec` carries the
 *   boundary codec.
 * - A raw ext-host frame (`Surface = undefined`) groups descriptor rows by bare
 *   method name; a uniform group is a `RawMethodContract`, a conflicting group
 *   is explicit `Unclassified` (never an implicit Split).
 * - Non-MainThread surfaces forward to Mountain; unknown MainThread methods are
 *   explicit `Unclassified` stock-only raw relay.
 * - `MainThreadOwnershipCounts` is derived from the descriptor rows at module
 *   load (565 methods / 86 shapes / 542 raw method names / 262 AwaitRenderer /
 *   15 ambiguous raw names at the pinned upstream facts).
 */

import {
	SurfaceDescriptorRows,
	type SurfaceDescriptorRow,
} from "@codeeditorland/wind/Target/Transport/Generated/SurfaceDescriptor.js";

export type MainThreadOwner = "StockRenderer" | "Mountain" | "Split";

export type MainThreadOwnershipOwner = MainThreadOwner | "Unclassified";

export type MainThreadClassification =
	"Row" | "RawMethodContract" | "NonMainThreadSurface" | "Unclassified";

export type MainThreadStockReply = "None" | "AwaitRenderer";

export type MainThreadMountainReply = "None" | "RelayResult";

export type MainThreadSideEffect = string;

export type MainThreadEventForwarding = string;

export type MainThreadOrigin = string;

export interface MainThreadGuard {
	readonly Condition: string;

	readonly YieldTo: string;
}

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

/** Descriptor rows for the derived MainThread protocol members only. */
export const SurfaceDescriptorMainThreadRows: readonly SurfaceDescriptorRow[] =
	SurfaceDescriptorRows.filter(
		(Row) =>
			Row.Kind === "MainThreadProtocol" &&
			Row.Family === "MainThreadProtocol",
	);

const NormalizeSurface = (Surface: string | undefined): string | undefined => {
	if (!Surface) return undefined;

	return Surface.startsWith("ExtHostRPC/")
		? Surface.slice("ExtHostRPC/".length)
		: Surface;
};

const NormalizeMethod = (Method: string): string =>
	Method.startsWith("$") ? Method.slice(1) : Method;

const GuardOf = (Text: string): MainThreadGuard | null => {
	if (!Text || !Text.includes("|")) return null;

	const [Condition, YieldTo] = Text.split("|");

	if (!Condition || !YieldTo) return null;

	return { Condition, YieldTo };
};

const RegisterOf = (Row: SurfaceDescriptorRow): boolean =>
	/^\$register/i.test(Row.Member);

const RawRelayOf = (Row: SurfaceDescriptorRow): boolean =>
	Row.Owner === "StockRenderer";

const StockReplyOf = (Row: SurfaceDescriptorRow): MainThreadStockReply =>
	Row.ReplyPolicy === "AwaitRenderer" ? "AwaitRenderer" : "None";

const MountainReplyOf = (Row: SurfaceDescriptorRow): MainThreadMountainReply =>
	RawRelayOf(Row) ? "None" : "RelayResult";

const SideEffectOf = (Row: SurfaceDescriptorRow): string =>
	Row.EffectPolicy && Row.EffectPolicy !== "None"
		? Row.EffectPolicy
		: "StockOnly";

const RowDecision = (
	Row: SurfaceDescriptorRow,
	Shape: string,
	Method: string,
): MainThreadOwnershipDecision => {
	if (
		typeof Row.Owner !== "string" ||
		!["StockRenderer", "Mountain", "Split"].includes(Row.Owner) ||
		typeof Row.ReplyPolicy !== "string" ||
		!["AwaitRenderer", "NoReply"].includes(Row.ReplyPolicy)
	) {
		throw new Error(
			`Ownership: descriptor row ${Row.ID ?? "${Shape}/${Method}"} lacks explicit contract fields; regenerate SurfaceDescriptor.ts instead of defaulting ownership`,
		);
	}

	return {
	Classification: "Row",

	EventForwarding: "None",

	Guard: GuardOf(Row.Guard),

	Method,

	MountainForward: !RawRelayOf(Row),

	MountainReply: MountainReplyOf(Row),

	ObjectKey: Row.Key || "string",

	Origin: "ExtHost",

	Owner: Row.Owner as MainThreadOwner,

	RawRelay: RawRelayOf(Row),

	Reason: `${Row.ID} owner=${Row.Owner} reply=${Row.ReplyPolicy} guard=${Row.Guard}`,

	Register: RegisterOf(Row),

	RequiresReplyRouting:
		StockReplyOf(Row) === "AwaitRenderer" || !RawRelayOf(Row),

	Shape,

	SideEffect: SideEffectOf(Row),

	StockReply: StockReplyOf(Row),
};
};

const RawDecision = (
	Rows: readonly SurfaceDescriptorRow[],
	Wire: string,
): MainThreadOwnershipDecision => {
	const First = Rows[0]!;

	const Uniform = Rows.every(
		(Row) =>
			Row.Owner === First.Owner &&
			RawRelayOf(Row) === RawRelayOf(First) &&
			StockReplyOf(Row) === StockReplyOf(First) &&
			SideEffectOf(Row) === SideEffectOf(First) &&
			Row.Guard === First.Guard,
	);

	if (!Uniform) {
		return UnclassifiedDecision(
			undefined,
			Wire,
			`ambiguous raw method ${Wire}: descriptor rows disagree on ownership; explicit Unclassified stock-only raw relay`,
		);
	}

	const Base = RowDecision(First, First.Shape, Wire);

	return {
		Classification: "RawMethodContract",

		EventForwarding: Base.EventForwarding,

		Guard: Base.Guard,

		Method: Wire,

		MountainForward: Base.MountainForward,

		MountainReply: Base.MountainReply,

		Origin: Base.Origin,

		Owner: Base.Owner,

		RawRelay: Base.RawRelay,

		Reason: Base.Reason,

		Register: Rows.some(RegisterOf),

		RequiresReplyRouting: Base.RequiresReplyRouting,

		SideEffect: Base.SideEffect,

		StockReply: Base.StockReply,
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

const RowsByKey = new Map<string, SurfaceDescriptorRow>();

const RowsByBareMethod = new Map<string, SurfaceDescriptorRow[]>();

/** One descriptor-derived measurement row for a reply refusal. */
export interface SurfaceDescriptorMeasurementRow {
	readonly ID: string;

	readonly Kind: string;

	readonly Pattern: string;

	readonly Owner: string;

	readonly ReplyPolicy: string;

	readonly EffectPolicy: string;

	readonly Guard: string;

	readonly Codec: string;

	readonly Weight: number;

	readonly Count: number;
}

const SurfaceMeasurements = new Map<
	string,
	Omit<SurfaceDescriptorMeasurementRow, "Count">
>();

const RefusalCounts = new Map<string, number>();

const MeasurementRowOf = (
	Row: SurfaceDescriptorRow,
): Omit<SurfaceDescriptorMeasurementRow, "Count"> => ({
	Codec: Row.Codec,

	EffectPolicy: Row.EffectPolicy,

	Guard: Row.Guard,

	ID: Row.ID,

	Kind: Row.Kind,

	Owner: Row.Owner,

	Pattern: Row.Pattern,

	ReplyPolicy: Row.ReplyPolicy,

	Weight: Row.Weight,
});

/** Descriptor-derived measurement row for one MainThread call, if generated. */
export const SurfaceDescriptorMeasurement = (
	Surface: string | undefined,

	Method: string,
): SurfaceDescriptorMeasurementRow | undefined => {
	const Shape = NormalizeSurface(Surface);

	if (!Shape) return undefined;

	const Wire = Method.startsWith("$") ? Method : `$${Method}`;

	const Row = RowsByKey.get(`${Shape}/${Wire}`);

	if (!Row) return undefined;

	const Base = MeasurementRowOf(Row);

	return { ...Base, Count: RefusalCounts.get(Base.ID) ?? 0 };
};

/** Records one descriptor-keyed refusal measurement row (EffectLedger row). */
export const RecordSurfaceRefusal = (
	Surface: string | undefined,

	Method: string,
): SurfaceDescriptorMeasurementRow | undefined => {
	const Shape = NormalizeSurface(Surface);

	if (!Shape) return undefined;

	const Wire = Method.startsWith("$") ? Method : `$${Method}`;

	const Row = RowsByKey.get(`${Shape}/${Wire}`);

	if (!Row) return undefined;

	const Base = MeasurementRowOf(Row);

	SurfaceMeasurements.set(Base.ID, Base);

	const Count = (RefusalCounts.get(Base.ID) ?? 0) + 1;

	RefusalCounts.set(Base.ID, Count);

	return { ...Base, Count };
};

/** Descriptor-derived refusal measurement rows for the current session. */
export const SnapshotSurfaceMeasurements = (): readonly SurfaceDescriptorMeasurementRow[] =>
	[...SurfaceMeasurements.values()].map((Row) => ({
		...Row,
		Count: RefusalCounts.get(Row.ID) ?? 0,
	}));

/** Clears the descriptor-derived refusal measurement rows. */
export const ClearSurfaceMeasurements = (): void => {
	SurfaceMeasurements.clear();

	RefusalCounts.clear();
};

for (const Row of SurfaceDescriptorMainThreadRows) {
	RowsByKey.set(`${Row.Shape}/${Row.Member}`, Row);

	const Bare = NormalizeMethod(Row.Member);

	const Group = RowsByBareMethod.get(Bare);

	if (Group) Group.push(Row);
	else RowsByBareMethod.set(Bare, [Row]);
}

const CountOwners = (
	Rows: readonly SurfaceDescriptorRow[],
): Record<MainThreadOwner, number> => {
	const Counts: Record<MainThreadOwner, number> = {
		Mountain: 0,

		Split: 0,

		StockRenderer: 0,
	};

	for (const Row of Rows) {
		const Owner = Row.Owner as MainThreadOwner;

		if (Owner in Counts) Counts[Owner] += 1;
	}

	return Counts;
};

const RawOwnerCounts = (): Record<MainThreadOwner, number> => {
	const Counts: Record<MainThreadOwner, number> = {
		Mountain: 0,

		Split: 0,

		StockRenderer: 0,
	};

	for (const Rows of RowsByBareMethod.values()) {
		const Owner = Rows[0]!.Owner as MainThreadOwner;

		if (Owner in Counts) Counts[Owner] += 1;
	}

	return Counts;
};

const AwaitRendererRows = SurfaceDescriptorMainThreadRows.filter(
	(Row) => StockReplyOf(Row) === "AwaitRenderer",
).length;

const ReplyRoutingRows = SurfaceDescriptorMainThreadRows.filter(
	(Row) => StockReplyOf(Row) === "AwaitRenderer" || !RawRelayOf(Row),
).length;

const AmbiguousRawMethods = [...RowsByBareMethod.values()].filter(
	(Rows) => Rows.length > 1,
).length;

// RawRelay and MountainForward are mutually exclusive by construction
// (MountainForward is derived as !RawRelay), so the overlap count is zero.
const RawRelayAndMountainForwardRows = 0;

const RawRelayAndMountainForwardRawMethods = 0;

/** Counts derived from the descriptor rows at module load. */
export const MainThreadOwnershipCounts = {
	AmbiguousRawMethods,

	AwaitRendererRows,

	MethodCount: SurfaceDescriptorMainThreadRows.length,

	RawMethodCount: RowsByBareMethod.size,

	RawMethods: RawOwnerCounts(),

	RawRelayAndMountainForwardRawMethods,

	RawRelayAndMountainForwardRows,

	ReplyRoutingRows,

	Rows: CountOwners(SurfaceDescriptorMainThreadRows),

	ShapeCount: new Set(SurfaceDescriptorMainThreadRows.map((Row) => Row.Shape))
		.size,
} as const;

/** Looks up the descriptor-derived ownership contract for one ext-host MainThread call. */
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

		const Row = RowsByKey.get(`${Shape}/${Wire}`) ?? RowsByKey.get(`${Shape}/${Name}`);

		if (Row) return RowDecision(Row, Shape, Wire);

		return UnclassifiedDecision(
			Shape,
			Wire,
			`unclassified ${Shape} method ${Wire}: no MainThreadProtocol descriptor row; explicit Unclassified stock-only raw relay`,
		);
	}

	const Group = RowsByBareMethod.get(Name);

	if (Group) return RawDecision(Group, Wire);

	return UnclassifiedDecision(
		undefined,
		Wire,
		`unclassified ext-host method ${Wire}: no MainThreadProtocol descriptor row; explicit Unclassified stock-only raw relay`,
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

/** Descriptor-derived reply policy for one MainThread decision (OwnerGate / ReplyPolicy). */
export const ResolveDescriptorReplyDisposition = (
	DecisionValue: Pick<MainThreadOwnershipDecision, "MountainForward" | "StockReply">,

	RendererAvailable: boolean,
): "Answer" | "RefuseNoRenderer" | "ForwardMountain" => {
	if (DecisionValue.MountainForward) return "ForwardMountain";

	if (
		DecisionValue.StockReply === "AwaitRenderer" &&
		!RendererAvailable
	) {
		return "RefuseNoRenderer";
	}

	return "Answer";
};

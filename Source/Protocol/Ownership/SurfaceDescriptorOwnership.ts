/**
 * # Cocoon/Source/Protocol/Ownership/SurfaceDescriptorOwnership.ts: MainThread ownership projected from the generated SurfaceDescriptor TS rows.
 *
 * @module Protocol/Ownership/SurfaceDescriptorOwnership
 *
 * ## Contract
 *
 * - Consumes the Maintain-generated `Element/Wind/Source/Transport/Generated/SurfaceDescriptor.ts`
 *   Notice projection (`SurfaceDescriptorRows`: canonical `SurfaceDescriptor` =
 *   `Container<SurfaceKind>` rows carrying `NoticeID` + `Body`); no ownership
 *   table is maintained here.
 * - `LookupMainThreadOwnership(Surface, Method)` derives the owner decision from
 *   the `Kind=MainThreadProtocol`, `Family=MainThreadProtocol` descriptor rows:
 *   `Owner` decides `RawRelay`/`MountainForward` (StockRenderer = raw relay,
 *   any other owner = Mountain forwarding), `ReplyPolicy` decides
 *   `StockReply`/`RequiresReplyRouting` (`AwaitRenderer`, `RefuseNoRenderer`
 *   and `Reply` all need the stock renderer's reply; `RefuseNoRenderer` is the
 *   typed no-renderer-sink policy emitted for renderer-reply rows, so the
 *   decision records the raw `ReplyPolicy` and refuses only when no renderer
 *   relay sink is attached), `EffectPolicy` carries `SideEffect`, `Guard`
 *   carries the `Condition|YieldTo` owner gate, and `Codec` carries the
 *   boundary codec.
 * - A raw ext-host frame (`Surface = undefined`) groups descriptor rows by bare
 *   method name; a uniform group is a `RawMethodContract`, a conflicting group
 *   is explicit `Unclassified` (never an implicit Split).
 * - Non-MainThread surfaces forward to Mountain; unknown MainThread methods are
 *   explicit `Unclassified` stock-only raw relay.
 * - `MainThreadOwnershipCounts` is derived from the descriptor rows at module
 *   load; no method, shape, raw-name or reply counts are hand-pinned.
 */

import {
	CreateContainer,
	ToContainerCount,
	ToContainerWeight,
	type Container,
	type ContainerCount,
	type ContainerWeight,
	type Kind,
	type NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";
import { CreateSessionScope } from "@codeeditorland/common/Target/Function/SessionScope.js";
import {
	SurfaceDescriptorRows,
	type SurfaceDescriptor,
} from "@codeeditorland/wind/Target/Transport/Generated/SurfaceDescriptor.js";

export type MainThreadOwner = "StockRenderer" | "Mountain" | "Split";

export type MainThreadOwnershipOwner = MainThreadOwner | "Unclassified";

export type MainThreadClassification =
	"Row" | "RawMethodContract" | "NonMainThreadSurface" | "Unclassified";

export type MainThreadStockReply = "None" | "AwaitRenderer";

/** Closed `Surface::Mapping::ReplyPolicy` label of one MainThread descriptor row. */
export type MainThreadReplyPolicy =
	"AwaitRenderer" | "Reply" | "NoReply" | "RefuseNoRenderer" | "None";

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

	readonly ReplyPolicy: MainThreadReplyPolicy;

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
export const SurfaceDescriptorMainThreadRows: readonly SurfaceDescriptor[] =
	SurfaceDescriptorRows.filter(
		(Row) =>
			Row.Body.Kind === "MainThreadProtocol" &&
			Row.Body.Family === "MainThreadProtocol",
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

const RegisterOf = (Row: SurfaceDescriptor): boolean =>
	/^\$register/i.test(Row.Body.Member);

const RawRelayOf = (Row: SurfaceDescriptor): boolean =>
	Row.Body.Owner === "StockRenderer";

const StockReplyOf = (Row: SurfaceDescriptor): MainThreadStockReply => {
	switch (Row.Body.ReplyPolicy) {
		case "AwaitRenderer":
		case "RefuseNoRenderer":
		case "Reply":
			return "AwaitRenderer";

		default:
			return "None";
	}
};

const MountainReplyOf = (Row: SurfaceDescriptor): MainThreadMountainReply =>
	RawRelayOf(Row) ? "None" : "RelayResult";

const SideEffectOf = (Row: SurfaceDescriptor): string =>
	Row.Body.EffectPolicy && Row.Body.EffectPolicy !== "None"
		? Row.Body.EffectPolicy
		: "StockOnly";

const RowDecision = (
	Row: SurfaceDescriptor,

	Shape: string,

	Method: string,
): MainThreadOwnershipDecision => {
	if (
		typeof Row.Body.Owner !== "string" ||
		!["StockRenderer", "Mountain", "Split"].includes(Row.Body.Owner) ||
		typeof Row.Body.ReplyPolicy !== "string" ||
		![
			"AwaitRenderer",

			"Reply",

			"NoReply",

			"RefuseNoRenderer",

			"None",
		].includes(Row.Body.ReplyPolicy)
	) {
		throw new Error(
			`Ownership: descriptor row ${Row.NoticeID ?? "${Shape}/${Method}"} lacks explicit contract fields; regenerate SurfaceDescriptor.ts instead of defaulting ownership`,
		);
	}

	return {
		Classification: "Row",

		EventForwarding: "None",

		Guard: GuardOf(Row.Body.Guard),

		Method,

		MountainForward: !RawRelayOf(Row),

		MountainReply: MountainReplyOf(Row),

		ObjectKey: Row.Body.Key || "string",

		Origin: "ExtHost",

		Owner: Row.Body.Owner as MainThreadOwner,

		RawRelay: RawRelayOf(Row),

		Reason: `${Row.NoticeID} owner=${Row.Body.Owner} reply=${Row.Body.ReplyPolicy} guard=${Row.Body.Guard}`,

		Register: RegisterOf(Row),

		ReplyPolicy: Row.Body.ReplyPolicy as MainThreadReplyPolicy,

		RequiresReplyRouting:
			StockReplyOf(Row) === "AwaitRenderer" || !RawRelayOf(Row),

		Shape,

		SideEffect: SideEffectOf(Row),

		StockReply: StockReplyOf(Row),
	};
};

const RawDecision = (
	Rows: readonly SurfaceDescriptor[],

	Wire: string,
): MainThreadOwnershipDecision => {
	const First = Rows[0]!;

	const Uniform = Rows.every(
		(Row) =>
			Row.Body.Owner === First.Body.Owner &&
			RawRelayOf(Row) === RawRelayOf(First) &&
			StockReplyOf(Row) === StockReplyOf(First) &&
			SideEffectOf(Row) === SideEffectOf(First) &&
			Row.Body.Guard === First.Body.Guard,
	);

	if (!Uniform) {
		return UnclassifiedDecision(
			undefined,

			Wire,

			`ambiguous raw method ${Wire}: descriptor rows disagree on ownership; explicit Unclassified stock-only raw relay`,
		);
	}

	const Base = RowDecision(First, First.Body.Shape, Wire);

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

		ReplyPolicy: Base.ReplyPolicy,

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

	ReplyPolicy: "None",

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

	ReplyPolicy: "None",

	RequiresReplyRouting: false,

	Shape,

	SideEffect: "StockOnly",

	StockReply: "None",
});

const RowsByKey: ReadonlyMap<string, SurfaceDescriptor> = new Map<string, SurfaceDescriptor>(
	SurfaceDescriptorMainThreadRows.map(
		(Row) => [`${Row.Body.Shape}/${Row.Body.Member}`, Row] as const,
	),
);

const RowsByBareMethod: ReadonlyMap<string, SurfaceDescriptor[]> = (() => {
	const Groups = new Map<string, SurfaceDescriptor[]>();

	for (const Row of SurfaceDescriptorMainThreadRows) {
		const Bare = NormalizeMethod(Row.Body.Member);

		const Group = Groups.get(Bare);

		if (Group) Group.push(Row);
		else Groups.set(Bare, [Row]);
	}

	return Groups;
})();

/** Typed body of one descriptor-derived refusal measurement Container row. */
export interface SurfaceDescriptorMeasurementRowBody {
	readonly ID: string;

	readonly Kind: string;

	readonly Pattern: string;

	readonly Owner: string;

	readonly ReplyPolicy: string;

	readonly EffectPolicy: string;

	readonly Guard: string;

	readonly Codec: string;

	readonly Weight: ContainerWeight;

	readonly Count: ContainerCount;
}

export interface SurfaceDescriptorMeasurementRowKind extends Kind {
	readonly Body: SurfaceDescriptorMeasurementRowBody;

	readonly Name: "SurfaceDescriptorMeasurementRow";

	readonly Facets: NoFacets;
}

/** One descriptor-derived measurement row for a reply refusal. */
export type SurfaceDescriptorMeasurementRow =
	Container<SurfaceDescriptorMeasurementRowKind>;

const SurfaceMeasurements =
	CreateSessionScope<string, SurfaceDescriptorMeasurementRowBody>();

const RefusalCounts = CreateSessionScope<string, number>();

const MeasurementRowOf = (
	Row: SurfaceDescriptor,
): SurfaceDescriptorMeasurementRowBody => ({
	Codec: Row.Body.Codec,

	Count: ToContainerCount(0),

	EffectPolicy: Row.Body.EffectPolicy,

	Guard: Row.Body.Guard,

	ID: Row.NoticeID,

	Kind: Row.Body.Kind,

	Owner: Row.Body.Owner,

	Pattern: Row.Body.Pattern,

	ReplyPolicy: Row.Body.ReplyPolicy,

	Weight: ToContainerWeight(Row.Body.Weight),
});

const MeasurementContainerOf = (
	Body: SurfaceDescriptorMeasurementRowBody,
): SurfaceDescriptorMeasurementRow =>
	CreateContainer<SurfaceDescriptorMeasurementRowKind>(
		`SurfaceDescriptorMeasurement:${Body.ID}`,

		Body,
	);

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

	return MeasurementContainerOf({
		...Base,

		Count: ToContainerCount(RefusalCounts.Get(Base.ID) ?? 0),
	});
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

	const Count = (RefusalCounts.Get(Base.ID) ?? 0) + 1;

	RefusalCounts.Insert(Base.ID, Count);

	const Body = { ...Base, Count: ToContainerCount(Count) };

	SurfaceMeasurements.Insert(Base.ID, Body);

	return MeasurementContainerOf(Body);
};

/** Descriptor-derived refusal measurement rows for the current session. */
export const SnapshotSurfaceMeasurements =
	(): readonly SurfaceDescriptorMeasurementRow[] =>
		SurfaceMeasurements.Entries().map(([, Body]) =>
			MeasurementContainerOf({
				...Body,

				Count: ToContainerCount(RefusalCounts.Get(Body.ID) ?? 0),
			}),
		);

/** Clears the descriptor-derived refusal measurement rows. */
export const ClearSurfaceMeasurements = (): void => {
	SurfaceMeasurements.Clear();

	RefusalCounts.Clear();
};

const CountOwners = (
	Rows: readonly SurfaceDescriptor[],
): Record<MainThreadOwner, number> => {
	const Counts: Record<MainThreadOwner, number> = {
		Mountain: 0,

		Split: 0,

		StockRenderer: 0,
	};

	for (const Row of Rows) {
		const Owner = Row.Body.Owner as MainThreadOwner;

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
		const Owner = Rows[0]!.Body.Owner as MainThreadOwner;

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

	ShapeCount: new Set(
		SurfaceDescriptorMainThreadRows.map((Row) => Row.Body.Shape),
	).size,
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

		const Row =
			RowsByKey.get(`${Shape}/${Wire}`) ??
			RowsByKey.get(`${Shape}/${Name}`);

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
	DecisionValue: Pick<
		MainThreadOwnershipDecision,
		"MountainForward" | "StockReply"
	>,

	RendererAvailable: boolean,
): "Answer" | "RefuseNoRenderer" | "ForwardMountain" => {
	if (DecisionValue.MountainForward) return "ForwardMountain";

	if (DecisionValue.StockReply === "AwaitRenderer" && !RendererAvailable) {
		return "RefuseNoRenderer";
	}

	return "Answer";
};

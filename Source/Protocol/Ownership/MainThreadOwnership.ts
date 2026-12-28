/**
 * # Cocoon/Source/Protocol/Ownership/MainThreadOwnership.ts: thin lookup over the Maintain-generated MainThread ownership rows.
 *
 * @module Protocol/Ownership/MainThreadOwnership
 *
 * ## Contract
 *
 * - `LookupMainThreadOwnership(Surface, Method) -> { Owner, Reason }`: looks up
 *   the generated `MainThreadMethodRows` from
 *   `Protocol/Generated/MainThreadProtocol.ts` (Maintain Codegen
 *   MainThreadProtocol). No ownership table is maintained here.
 * - `ShouldRelayToRenderer(Decision)`: true for `StockRenderer` and `Split`;
 *   false for `Mountain`.
 * - `ShouldForwardToMountain(Decision)`: true for `Mountain` and `Split`; false
 *   for `StockRenderer`.
 * - `MainThreadOwnershipCounts`: counts derived from the generated rows at
 *   module load (never hand-authored).
 *
 * ## Why
 *
 * Ext-host MainThread calls reach both the stock renderer (raw relay) and
 * Cocoon Relay/Mountain/Sky. This adapter gives `QueueExtHostReply` and
 * `CreateRelay` one generated ownership decision per method so each method has
 * one owner, while the single generated artifact remains
 * `Generated/MainThreadProtocol.ts`.
 *
 * ## Limits
 *
 * - `Surface = undefined` is used by the raw frame filter, which has only the
 *   method name. A method name declared by multiple upstream shapes with mixed
 *   owners resolves to `Split` (raw relay plus Mountain forwarding) because the
 *   raw frame carries no shape name.
 * - Methods not present in the generated upstream rows (including reverse
 *   provider invocations such as `$provideHover` that are not MainThread
 *   registrations) default to `Split`, preserving raw relay and Mountain
 *   forwarding.
 * - Non-MainThread surfaces always forward to Mountain and never participate in
 *   the raw MainThread relay policy.
 */

import {
	MainThreadMethodRows,
	type MainThreadMethodRow,
	type MainThreadOwner,
} from "../Generated/MainThreadProtocol.js";

export type { MainThreadOwner };

export interface MainThreadOwnershipDecision {
	readonly Owner: MainThreadOwner;

	readonly Reason: string;

	readonly Shape?: string;

	readonly Method?: string;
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

const Decision = (
	Owner: MainThreadOwner,

	Reason: string,

	Shape?: string,

	Method?: string,
): MainThreadOwnershipDecision => ({ Owner, Reason, Shape, Method });

interface MethodDecision {
	readonly Owner: MainThreadOwner;

	readonly Reason: string;

	readonly Shapes: readonly string[];
}

const RowsByMethod = new Map<string, MainThreadMethodRow[]>();

for (const Row of Object.values(MainThreadMethodRows)) {
	const Name = NormalizeMethod(Row.Method);

	const Bucket = RowsByMethod.get(Name);

	if (Bucket) Bucket.push(Row);
	else RowsByMethod.set(Name, [Row]);
}

const MethodDecisions = new Map<string, MethodDecision>();

for (const [Name, Rows] of RowsByMethod) {
	const Owners = new Set(Rows.map((Row) => Row.Owner));

	const Shapes = Rows.map((Row) => Row.Shape).sort();

	if (Owners.size === 1) {
		const Owner = Rows[0]!.Owner;

		MethodDecisions.set(Name, {
			Owner,

			Reason: `all ${Rows.length} generated upstream MainThread row(s) for ${Name} declare ${Owner}`,

			Shapes,
		});
	} else {
		MethodDecisions.set(Name, {
			Owner: "Split",

			Reason: `method name ${Name} is shared across upstream shapes with mixed owners (${Rows.map((Row) => `${Row.Shape}:${Row.Owner}`).join(", ")}); raw frame has no shape, so Split preserves raw relay and Mountain forwarding`,

			Shapes,
		});
	}
}

const CountRows = (): Record<MainThreadOwner, number> => {
	const Counts: Record<MainThreadOwner, number> = {
		StockRenderer: 0,

		Mountain: 0,

		Split: 0,
	};

	for (const Row of Object.values(MainThreadMethodRows)) Counts[Row.Owner] += 1;

	return Counts;
};

const RowCounts = CountRows();

const RawCounts: Record<MainThreadOwner, number> = {
	StockRenderer: 0,

	Mountain: 0,

	Split: 0,
};

for (const Method of MethodDecisions.values()) RawCounts[Method.Owner] += 1;

/** Counts derived from the generated rows at module load. */
export const MainThreadOwnershipCounts = {
	Rows: RowCounts,

	RawMethods: RawCounts,

	ShapeCount: new Set(
		Object.values(MainThreadMethodRows).map((Row) => Row.Shape),
	).size,

	MethodCount: Object.keys(MainThreadMethodRows).length,

	RawMethodCount: MethodDecisions.size,
} as const;

/**
 * Looks up the generated ownership policy for one ext-host MainThread call.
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
			return Decision(
				"Mountain",

				`non-MainThread surface ${Shape}: only Mountain forwarding applies`,
			);
		}

		const Row = MainThreadMethodRows[`${Shape}/${Wire}`];

		if (Row) {
			return Decision(Row.Owner, Row.Reason, Shape, Wire);
		}

		return Decision(
			"Split",

			`unclassified ${Shape} method ${Wire} is not declared in the generated upstream MainThread rows; preserve raw relay and Mountain forwarding`,
			Shape,

			Wire,
		);
	}

	const MethodDecision = MethodDecisions.get(Name);

	if (MethodDecision) {
		return Decision(
			MethodDecision.Owner,

			MethodDecision.Reason,

			undefined,

			Wire,
		);
	}

	return Decision(
		"Split",

		`unclassified ext-host method ${Wire} is not declared in the generated upstream MainThread rows; preserve raw relay and Mountain forwarding`,
		undefined,

		Wire,
	);
};

/** Whether the raw ext-host frame must be relayed to the stock renderer. */
export const ShouldRelayToRenderer = (
	DecisionValue: MainThreadOwnershipDecision,
): boolean => DecisionValue.Owner !== "Mountain";

/** Whether Cocoon Relay must forward the call to Mountain. */
export const ShouldForwardToMountain = (
	DecisionValue: MainThreadOwnershipDecision,
): boolean => DecisionValue.Owner !== "StockRenderer";

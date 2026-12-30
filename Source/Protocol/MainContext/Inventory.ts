/**
 * # Cocoon/Source/Protocol/MainContext/Inventory.ts: derived MainContext inventory.
 *
 * @module Protocol/MainContext/Inventory
 *
 * ## Contract
 *
 * - `MainThreadProtocol.ts` `MainThreadMethodRows` is the sole method,
 *   ownership and wire inventory, and `MainThreadShapeRows` is the sole
 *   89-shape metadata inventory (including the three method-less shapes); this
 *   module owns no rows of its own.
 * - `MAIN_CONTEXT_METHODS` projects every `MainThreadMethodRows` row to the
 *   MainContext-facing `{Evidence, Kind, Method, Shape, Surface}` shape, sorted
 *   by `Surface` then `Method`. `Kind` is `Relay` for every declared row
 *   (`Upstream` is reserved and no longer emitted); `Evidence` is
 *   `Rest:extHost.protocol:<Surface>/$method` because the upstream protocol
 *   facts are the sole evidence owner and no probe-observed keys are emitted.
 * - `MAIN_CONTEXT_ROWS` joins the 89 generated shape metadata rows
 *   (`MainThreadShapeRows`) with the derived method rows; shapes with no
 *   methods (for example `MainThreadThemingShape`) keep their metadata and an
 *   empty `Methods` list. `Relay`/`Upstream` counts are derived from the rows.
 * - Counts, `MAIN_CONTEXT_BY_SURFACE`, `MAIN_CONTEXT_METHOD_BY_KEY`,
 *   `Find_Shape` and `Find_Method` are derived; `DIGEST` is the generated
 *   `MainThreadProtocolDigest` (SHA-256 over the canonical method rows
 *   `Surface\tMethod\tKind\tEvidence\n`).
 *
 * ## Limits
 *
 * - Derived at module load; no runtime mutation, no persisted store.
 * - `Source/Protocol/Generated/MainThreadProtocol.ts` is the single generated
 *   owner; `Configuration/Generated` carries no MainContext table.
 */

import {
	MainThreadMethodRows,
	MainThreadProtocolDigest,
	MainThreadShapeRows,
} from "../Generated/MainThreadProtocol.js";

/** One derived MainContext shape row. */
export interface MainContextShapeRow {

	readonly Corroborated: boolean;

	readonly Methods: readonly string[];

	readonly Product: boolean;

	readonly Relay: number;

	readonly Shape: string;

	readonly State: string;

	readonly Surface: string;

	readonly Upstream: number;
}

/** One derived MainContext method row. */
export interface MainContextMethodRow {

	readonly Evidence: string;

	readonly Kind: "Relay" | "Upstream";

	readonly Method: string;

	readonly Shape: string;

	readonly Surface: string;
}

/** Every declared MainContext method projected from the sole MainThreadProtocol inventory. */
export const MAIN_CONTEXT_METHODS: readonly MainContextMethodRow[] =
	Object.freeze(
		Object.values(MainThreadMethodRows)
			.map((Row): MainContextMethodRow => {
				const Key = `ExtHostRPC/${Row.Shape}/${Row.Method}`;

				return {
					Evidence: `Rest:extHost.protocol:${Key}`,

					Kind: "Relay",

					Method: Row.Method,

					Shape: Row.Shape,

					Surface: `ExtHostRPC/${Row.Shape}`,
				};
			})
			.sort((Left, Right) => {
				const LeftKey = `${Left.Surface}/${Left.Method}`;

				const RightKey = `${Right.Surface}/${Right.Method}`;

				return LeftKey < RightKey ? -1 : LeftKey > RightKey ? 1 : 0;
			}),
	);

/** Generated shape metadata joined with the derived per-shape method rows and counts. */
export const MAIN_CONTEXT_ROWS: readonly MainContextShapeRow[] = Object.freeze(
	Object.values(MainThreadShapeRows)
		.sort((Left, Right) =>
			Left.Shape < Right.Shape ? -1 : Left.Shape > Right.Shape ? 1 : 0,
		)
		.map((Metadata): MainContextShapeRow => {
			const Rows = MAIN_CONTEXT_METHODS.filter(
				(Row) => Row.Shape === Metadata.Shape,
			);

			return {
				Corroborated: Metadata.Corroborated,

				Methods: Rows.map((Row) => Row.Method),

				Product: Metadata.Product,

				Relay: Rows.filter((Row) => Row.Kind === "Relay").length,

				Shape: Metadata.Shape,

				State: Metadata.State,

				Surface: Metadata.Surface,

				Upstream: Rows.filter((Row) => Row.Kind === "Upstream").length,
			};
		}),
);

export const MAIN_CONTEXT_COUNT = MAIN_CONTEXT_ROWS.length;

export const METHOD_COUNT = MAIN_CONTEXT_METHODS.length;

export const RELAY_COUNT = MAIN_CONTEXT_METHODS.filter(
	(Row) => Row.Kind === "Relay",
).length;

export const UPSTREAM_COUNT = MAIN_CONTEXT_METHODS.filter(
	(Row) => Row.Kind === "Upstream",
).length;

export type MainContextShape = MainContextShapeRow;

export type MainContextMethod = MainContextMethodRow;

export const MAIN_CONTEXT_BY_SURFACE: Readonly<
	Record<string, MainContextShapeRow>
> = Object.fromEntries(MAIN_CONTEXT_ROWS.map((Row) => [Row.Surface, Row]));

export function Find_Shape(Surface: string): MainContextShapeRow | undefined {

	return MAIN_CONTEXT_BY_SURFACE[Surface];
}

export const MAIN_CONTEXT_METHOD_BY_KEY: Readonly<
	Record<string, MainContextMethodRow>
> = Object.fromEntries(
	MAIN_CONTEXT_METHODS.map((Row) => [`${Row.Surface}/${Row.Method}`, Row]),
);

export function Find_Method(
	Surface: string,

	Method: string,
): MainContextMethodRow | undefined {

	return MAIN_CONTEXT_METHOD_BY_KEY[`${Surface}/${Method}`];
}

export { MainThreadProtocolDigest as DIGEST };

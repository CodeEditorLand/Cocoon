/**
 * # Cocoon/Source/Protocol/MainContext/Inventory.ts: derived MainContext inventory.
 *
 * @module Protocol/MainContext/Inventory
 *
 * ## Contract
 *
 * - `MainThreadProtocol.ts` `MainThreadMethodRows` is the sole method,
 *   ownership and wire inventory; this module owns no method rows of its own.
 * - `MAIN_CONTEXT_METHODS` projects every `MainThreadMethodRows` row to the
 *   Water-facing `{Evidence, Kind, Method, Shape, Surface}` shape, sorted by
 *   `Surface` then `Method`. `Kind` is `Relay` for every declared row
 *   (`Upstream` is reserved and no longer emitted); `Evidence` is
 *   `observed:Harness/Events.json:<Surface>/$method` when Water emitted the
 *   observed key in `MAIN_CONTEXT_OBSERVED`, else
 *   `Rest:extHost.protocol:<Surface>/$method`.
 * - `MAIN_CONTEXT_ROWS` joins the 89 Water-emitted shape metadata rows
 *   (`MAIN_CONTEXT_SHAPE_ROWS`) with the derived method rows; shapes with no
 *   methods (for example `MainThreadThemingShape`) keep their metadata and an
 *   empty `Methods` list. `Relay`/`Upstream` counts are derived from the rows.
 * - Counts, `MAIN_CONTEXT_BY_SURFACE`, `MAIN_CONTEXT_METHOD_BY_KEY`,
 *   `Find_Shape` and `Find_Method` are derived; `DIGEST` is Water's SHA-256 over
 *   the canonical method rows `Surface\tMethod\tKind\tEvidence\n`.
 *
 * ## Limits
 *
 * - Derived at module load; no runtime mutation, no persisted store.
 * - The generated `Configuration/Generated/MainContext.ts` keeps only what
 *   `MainThreadProtocol.ts` lacks (shape metadata, observed keys, digest); it
 *   carries no method rows.
 */

import { MainThreadMethodRows } from "../Generated/MainThreadProtocol.js";

import {
	DIGEST,
	MAIN_CONTEXT_OBSERVED,
	MAIN_CONTEXT_SHAPE_ROWS,
} from "../../../Configuration/Generated/MainContext.js";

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

const OBSERVED_KEYS: ReadonlySet<string> = new Set<string>(
	MAIN_CONTEXT_OBSERVED,
);

/** Every declared MainContext method projected from the sole MainThreadProtocol inventory. */
export const MAIN_CONTEXT_METHODS: readonly MainContextMethodRow[] =
	Object.freeze(
		Object.values(MainThreadMethodRows)
			.map((Row): MainContextMethodRow => {
				const Key = `ExtHostRPC/${Row.Shape}/${Row.Method}`;

				return {
					Evidence: OBSERVED_KEYS.has(Key)
						? `observed:Harness/Events.json:${Key}`
						: `Rest:extHost.protocol:${Key}`,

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

/** Water shape metadata joined with the derived per-shape method rows and counts. */
export const MAIN_CONTEXT_ROWS: readonly MainContextShapeRow[] =
	Object.freeze(
		MAIN_CONTEXT_SHAPE_ROWS.map((Metadata): MainContextShapeRow => {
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
> = Object.fromEntries(
	MAIN_CONTEXT_ROWS.map((Row) => [Row.Surface, Row]),
);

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

export { DIGEST };

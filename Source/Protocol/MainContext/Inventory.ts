/**
 * # Cocoon/Source/Protocol/MainContext/Inventory.ts: derived MainContext inventory.
 *
 * @module Protocol/MainContext/Inventory
 *
 * ## Contract
 *
 * - `MainThreadProtocol.ts` `MainThreadMethodRows` is the sole method,
 *   ownership and wire inventory, and `MainThreadShapeRows` is the sole
 *   shape metadata inventory (including method-less shapes and methods
 *   inherited through upstream interface heritage); this module owns no rows
 *   of its own.
 * - `MAIN_CONTEXT_METHODS` projects every `MainThreadMethodRows` row to one
 *   `MainContextMethodRow` Container row (`Body` carries `Evidence`, `Kind`,
 *   `Method`, `Shape`, `Surface`), sorted by `Surface` then `Method`. `Kind` is
 *   `Relay` for every declared row (`Upstream` is reserved and no longer
 *   emitted); `Evidence` is `Rest:extHost.protocol:<Surface>/$method` because
 *   the upstream protocol facts are the sole evidence owner and no
 *   probe-observed keys are emitted.
 * - `MAIN_CONTEXT_ROWS` joins the generated shape metadata rows
 *   (`MainThreadShapeRows`) with the derived method rows into one
 *   `MainContextShapeRow` Container row per shape; `Relay`/`Upstream` counts
 *   are `ContainerCount` measurements derived from the rows.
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
	CreateContainer,
	ToContainerCount,
} from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	ContainerCount,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

import {
	MainThreadMethodRows,
	MainThreadProtocolDigest,
	MainThreadShapeRows,
} from "../Generated/MainThreadProtocol.js";

/** Typed body of one derived MainContext shape row Container. */
export interface MainContextShapeRowBody {
	readonly Corroborated: boolean;

	readonly Methods: readonly string[];

	readonly Product: boolean;

	readonly Relay: ContainerCount;

	readonly Shape: string;

	readonly State: string;

	readonly Surface: string;

	readonly Upstream: ContainerCount;
}

export interface MainContextShapeRowKind extends Kind {
	readonly Body: MainContextShapeRowBody;

	readonly Name: "MainContextShapeRow";

	readonly Facets: NoFacets;
}

/** One derived MainContext shape row. */
export type MainContextShapeRow = Container<MainContextShapeRowKind>;

/** Typed body of one derived MainContext method row Container. */
export interface MainContextMethodRowBody {
	readonly Evidence: string;

	readonly Kind: "Relay" | "Upstream";

	readonly Method: string;

	readonly Shape: string;

	readonly Surface: string;
}

export interface MainContextMethodRowKind extends Kind {
	readonly Body: MainContextMethodRowBody;

	readonly Name: "MainContextMethodRow";

	readonly Facets: NoFacets;
}

/** One derived MainContext method row. */
export type MainContextMethodRow = Container<MainContextMethodRowKind>;

/** Every declared MainContext method projected from the sole MainThreadProtocol inventory. */
export const MAIN_CONTEXT_METHODS: readonly MainContextMethodRow[] =
	Object.freeze(
		Object.values(MainThreadMethodRows)
			.map((Row): MainContextMethodRow => {
				const Key = `ExtHostRPC/${Row.Shape}/${Row.Method}`;

				return CreateContainer<MainContextMethodRowKind>(
					`MainContextMethod:${Row.Shape}/${Row.Method}`,

					{
						Evidence: `Rest:extHost.protocol:${Key}`,

						Kind: "Relay",

						Method: Row.Method,

						Shape: Row.Shape,

						Surface: `ExtHostRPC/${Row.Shape}`,
					},
				);
			})
			.sort((Left, Right) => {
				const LeftKey = `${Left.Body.Surface}/${Left.Body.Method}`;

				const RightKey = `${Right.Body.Surface}/${Right.Body.Method}`;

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
				(Row) => Row.Body.Shape === Metadata.Shape,
			);

			return CreateContainer<MainContextShapeRowKind>(
				`MainContextShape:${Metadata.Shape}`,

				{
					Corroborated: Metadata.Corroborated,

					Methods: Rows.map((Row) => Row.Body.Method),

					Product: Metadata.Product,

					Relay: ToContainerCount(
						Rows.filter((Row) => Row.Body.Kind === "Relay").length,
					),

					Shape: Metadata.Shape,

					State: Metadata.State,

					Surface: Metadata.Surface,

					Upstream: ToContainerCount(
						Rows.filter((Row) => Row.Body.Kind === "Upstream").length,
					),
				},
			);
		}),
);

export const MAIN_CONTEXT_COUNT = MAIN_CONTEXT_ROWS.length;

export const METHOD_COUNT = MAIN_CONTEXT_METHODS.length;

export const RELAY_COUNT = MAIN_CONTEXT_METHODS.filter(
	(Row) => Row.Body.Kind === "Relay",
).length;

export const UPSTREAM_COUNT = MAIN_CONTEXT_METHODS.filter(
	(Row) => Row.Body.Kind === "Upstream",
).length;

export type MainContextShape = MainContextShapeRow;

export type MainContextMethod = MainContextMethodRow;

export const MAIN_CONTEXT_BY_SURFACE: Readonly<
	Record<string, MainContextShapeRow>
> = Object.fromEntries(
	MAIN_CONTEXT_ROWS.map((Row) => [Row.Body.Surface, Row]),
);

export function Find_Shape(Surface: string): MainContextShapeRow | undefined {
	return MAIN_CONTEXT_BY_SURFACE[Surface];
}

export const MAIN_CONTEXT_METHOD_BY_KEY: Readonly<
	Record<string, MainContextMethodRow>
> = Object.fromEntries(
	MAIN_CONTEXT_METHODS.map((Row) => [
		`${Row.Body.Surface}/${Row.Body.Method}`,
		Row,
	]),
);

export function Find_Method(
	Surface: string,

	Method: string,
): MainContextMethodRow | undefined {
	return MAIN_CONTEXT_METHOD_BY_KEY[`${Surface}/${Method}`];
}

export { MainThreadProtocolDigest as DIGEST };

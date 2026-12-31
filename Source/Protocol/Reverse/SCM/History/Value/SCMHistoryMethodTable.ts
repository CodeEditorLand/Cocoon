/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Value/SCMHistoryMethodTable.ts: SCM history reverse routes derived from generated RouteFacts and adapters.
 *
 * @module Protocol/Reverse/SCM/History/Value/SCMHistoryMethodTable
 *
 * ## Contract
 *
 * - `DeriveSCMHistoryMethodTable(Facts)`: derives the six `scm.*` history
 *   reverse rows from generated `ReversePolicy.ts` `RouteFacts`
 *   (`Shape === "ExtHostSCM"`, `Kind === "Request"`) paired with the generated
 *   `ReverseAdapters.ts` codec rows. Throws
 *   `Cocoon:Reverse:SCMHistory:RouteFactDrift:<wire>:<count>` when a generated
 *   adapter's route fact is missing or ambiguous.
 * - default export: the six rows derived from the generated `RouteFacts` and
 *   `ReverseAdapters`.
 *
 * ## Limits
 *
 * - Only the six history codec adapters are derived; other `scm.*` reverse
 *   routes live in `ReverseRequests.ts`.
 */

import { ReverseAdapters } from "../../../../Generated/ReverseAdapters.js";

import { RouteFacts } from "../../../../Generated/ReversePolicy.js";

import { CreateContainer } from "@codeeditorland/common/Target/Function/Container.js";

import type {
	Container,
	Kind,
	NoFacets,
} from "@codeeditorland/common/Target/Function/Container.js";

/** Typed body of one SCM history reverse route Container row. */
export interface SCMHistoryMethodRowBody {
	readonly Wire: string;

	readonly Proxy: string;
}

export interface SCMHistoryMethodRowKind extends Kind {
	readonly Body: SCMHistoryMethodRowBody;

	readonly Name: "SCMHistoryMethodRow";

	readonly Facets: NoFacets;
}

/** One SCM history reverse route derived from generated facts. */
export type SCMHistoryMethodRow = Container<SCMHistoryMethodRowKind>;

/**
 * Derive the six SCM history reverse rows from generated `RouteFacts` and the
 * generated codec adapters. Throws when an adapter has no unique matching
 * `ExtHostSCM` request fact.
 */
export const DeriveSCMHistoryMethodTable = (
	Facts: typeof RouteFacts,
): ReadonlyArray<SCMHistoryMethodRow> =>
	ReverseAdapters.filter(
		(Row) =>
			Row.Kind === "Request" &&
			Row.Shape === "ExtHostSCM" &&
			Row.Mode === "Codec" &&
			Row.Key.startsWith("scm."),
	).map((Row) => {
		const Wire = Row.Key;

		const Matches = Facts.filter(
			(Fact) =>
				Fact.Shape === "ExtHostSCM" &&
				Fact.Kind === "Request" &&
				Fact.Proxy === Row.Proxy &&
				Fact.Key === Wire,
		);

		const Fact = Matches[0];

		if (Matches.length !== 1 || Fact === undefined) {
			throw new Error(
				`Cocoon:Reverse:SCMHistory:RouteFactDrift:${Wire}:${Matches.length}`,
			);
		}

		return CreateContainer<SCMHistoryMethodRowKind>(
			`SCMHistoryMethod:${Fact.Key}`,

			{ Proxy: Fact.Proxy, Wire: Fact.Key },
		);
	});

const SCMHistoryMethodTable: ReadonlyArray<SCMHistoryMethodRow> =
	DeriveSCMHistoryMethodTable(RouteFacts);

export default SCMHistoryMethodTable;

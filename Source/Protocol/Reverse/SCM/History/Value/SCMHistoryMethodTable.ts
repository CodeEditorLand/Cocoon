/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Value/SCMHistoryMethodTable.ts: SCM history reverse routes derived from generated RouteFacts.
 *
 * @module Protocol/Reverse/SCM/History/Value/SCMHistoryMethodTable
 *
 * ## Contract
 *
 * - `DeriveSCMHistoryMethodTable(Facts)`: derives the six `scm.*` history
 *   reverse rows from generated `ReversePolicy.ts` `RouteFacts`
 *   (`Shape === "ExtHostSCM"`, `Kind === "Request"`), pairing each generated
 *   `Wire`/`Proxy` with its payload decoder. Throws
 *   `Cocoon:Reverse:SCMHistory:RouteFactDrift:<wire>:<count>` when a decoder's
 *   route fact is missing or ambiguous.
 * - default export: the six rows derived from the generated `RouteFacts`.
 *
 * ## Limits
 *
 * - Only the six history proxies with payload decoders are derived; other
 *   `scm.*` reverse routes live in `ReverseRequests.ts`.
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import SCMHandleOf from "../../../Core/Identity/Function/SCMHandleOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import SCMHistoryItemIDOf from "../Function/SCMHistoryItemIDOf.js";

import SCMHistoryParentIDOf from "../Function/SCMHistoryParentIDOf.js";

import SCMHistoryRefsOf from "../Function/SCMHistoryRefsOf.js";

import { RouteFacts } from "../../../../Generated/ReversePolicy.js";

/** Payload decoder for one generated SCM history reverse route. */
export type SCMHistoryPayload = (Payload: any, Method: string) => any[];

/** One SCM history reverse route paired with its payload decoder. */
export interface SCMHistoryMethodRow {
	readonly Wire: string;

	readonly Proxy: string;

	readonly Build: SCMHistoryPayload;
}

/**
 * Payload decoders keyed by the generated `ExtHostSCM` proxy name. Wire names
 * and proxy spellings come from `ReversePolicy.ts` `RouteFacts`, not from this
 * map.
 */
const SCMHistoryPayloadByProxy: Readonly<
	Record<string, SCMHistoryPayload>
> = {
	$provideHistoryItemChanges: (Payload, Method) => [
		SCMHandleOf(Payload, Method),

		SCMHistoryItemIDOf(Payload, Method, "historyItemID"),

		SCMHistoryParentIDOf(Payload),

		CancellationTokenStub,
	],

	$provideHistoryItemRefs: (Payload, Method) => [
		SCMHandleOf(Payload, Method),

		SCMHistoryRefsOf(Payload),

		CancellationTokenStub,
	],

	$resolveHistoryItem: (Payload, Method) => [
		SCMHandleOf(Payload, Method),

		SCMHistoryItemIDOf(Payload, Method, "historyItemID"),

		CancellationTokenStub,
	],

	$resolveHistoryItemChatContext: (Payload, Method) => [
		SCMHandleOf(Payload, Method),

		SCMHistoryItemIDOf(Payload, Method, "historyItemID"),

		CancellationTokenStub,
	],

	$resolveHistoryItemChangeRangeChatContext: (Payload, Method) => {
		const Path = typeof Payload?.path === "string" ? Payload.path : "";

		if (Path.length === 0) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:MissingPath:${Method}`,
			);
		}

		return [
			SCMHandleOf(Payload, Method),

			SCMHistoryItemIDOf(Payload, Method, "historyItemID"),

			SCMHistoryParentIDOf(Payload),

			Path,

			CancellationTokenStub,
		];
	},

	$resolveHistoryItemRefsCommonAncestor: (Payload, Method) => [
		SCMHandleOf(Payload, Method),

		SCMHistoryRefsOf(Payload),

		CancellationTokenStub,
	],
};

/**
 * Derive the six SCM history reverse rows from generated `RouteFacts`.
 * Throws when a decoder has no unique matching `ExtHostSCM` request fact.
 */
export const DeriveSCMHistoryMethodTable = (
	Facts: typeof RouteFacts,
): ReadonlyArray<SCMHistoryMethodRow> =>
	Object.entries(SCMHistoryPayloadByProxy).map(([Proxy, Build]) => {
		const Wire = `scm.${Proxy.startsWith("$") ? Proxy.slice(1) : Proxy}`;

		const Matches = Facts.filter(
			(Fact) =>
				Fact.Shape === "ExtHostSCM" &&
				Fact.Kind === "Request" &&
				Fact.Proxy === Proxy &&
				Fact.Key === Wire,
		);

		const Fact = Matches[0];

		if (Matches.length !== 1 || Fact === undefined) {
			throw new Error(
				`Cocoon:Reverse:SCMHistory:RouteFactDrift:${Wire}:${Matches.length}`,
			);
		}

		return { Build, Proxy: Fact.Proxy, Wire: Fact.Key };
	});

const SCMHistoryMethodTable: ReadonlyArray<SCMHistoryMethodRow> =
	DeriveSCMHistoryMethodTable(RouteFacts);

export default SCMHistoryMethodTable;

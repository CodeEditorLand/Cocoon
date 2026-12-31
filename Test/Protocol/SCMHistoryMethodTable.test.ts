/**
 * # Cocoon/Test/Protocol/SCMHistoryMethodTable.test.ts: SCM history reverse rows derive from generated RouteFacts.
 *
 * @module Test/Protocol/SCMHistoryMethodTable
 *
 * ## Contract
 *
 * - `derives six rows from generated ExtHostSCM request route facts`: the
 *   default `SCMHistoryMethodTable` has exactly the six legacy `scm.*` history
 *   wires/proxies and each row's `Wire`, `Proxy` and `Kind` match the generated
 *   `ReversePolicy.ts` `RouteFacts`.
 * - `fails on missing, duplicated or drifted route facts`: a missing route
 *   fact, duplicate route fact, wrong shape, wrong kind or wrong proxy throws
 *   `Cocoon:Reverse:SCMHistory:RouteFactDrift:<wire>:<count>`.
 *
 * ## Limits
 *
 * - Static: reads generated `RouteFacts` and the adapter; does not execute
 *   payload decoders or reverse dispatch.
 */

import { describe, expect, it } from "vitest";

import { RouteFacts } from "../../Source/Protocol/Generated/ReversePolicy.js";

import SCMHistoryMethodTable, {
	DeriveSCMHistoryMethodTable,
} from "../../Source/Protocol/Reverse/SCM/History/Value/SCMHistoryMethodTable.js";

const ExpectedRows = [
	["$provideHistoryItemChanges", "scm.provideHistoryItemChanges"],

	["$provideHistoryItemRefs", "scm.provideHistoryItemRefs"],

	["$resolveHistoryItem", "scm.resolveHistoryItem"],

	[
		"$resolveHistoryItemChangeRangeChatContext",

		"scm.resolveHistoryItemChangeRangeChatContext",
	],

	["$resolveHistoryItemChatContext", "scm.resolveHistoryItemChatContext"],

	[
		"$resolveHistoryItemRefsCommonAncestor",

		"scm.resolveHistoryItemRefsCommonAncestor",
	],
] as const;

describe("SCM history method table", () => {
	it("derives six rows from generated ExtHostSCM request route facts", () => {
		expect(
			SCMHistoryMethodTable.map((Row) => [Row.Body.Proxy, Row.Body.Wire]),
		).toEqual(ExpectedRows);

		expect(SCMHistoryMethodTable).toHaveLength(6);

		for (const Row of SCMHistoryMethodTable) {
			expect(
				RouteFacts.filter(
					(Fact) =>
						Fact.Key === Row.Body.Wire &&
						Fact.Shape === "ExtHostSCM" &&
						Fact.Kind === "Request" &&
						Fact.Proxy === Row.Body.Proxy,
				),

				`${Row.Body.Wire} must have one generated ExtHostSCM request route fact`,
			).toHaveLength(1);

			expect(Row.Body.Wire).toBe(
				`scm.${Row.Body.Proxy.startsWith("$") ? Row.Body.Proxy.slice(1) : Row.Body.Proxy}`,
			);
		}
	});

	it("fails on missing, duplicated or drifted route facts", () => {
		expect(() => DeriveSCMHistoryMethodTable([])).toThrow(/RouteFactDrift/);

		const Dropped = RouteFacts.filter(
			(Fact) => Fact.Key !== "scm.resolveHistoryItem",
		);

		expect(() => DeriveSCMHistoryMethodTable(Dropped)).toThrow(
			"Cocoon:Reverse:SCMHistory:RouteFactDrift:scm.resolveHistoryItem:0",
		);

		const Drifted = RouteFacts.map((Fact) =>
			Fact.Key === "scm.resolveHistoryItem"
				? { ...Fact, Proxy: "$driftedProxy" }
				: Fact,
		);

		expect(() => DeriveSCMHistoryMethodTable(Drifted)).toThrow(
			"Cocoon:Reverse:SCMHistory:RouteFactDrift:scm.resolveHistoryItem:0",
		);

		const WrongShape = RouteFacts.map((Fact) =>
			Fact.Key === "scm.resolveHistoryItem"
				? { ...Fact, Shape: "ExtHostOther" }
				: Fact,
		);

		expect(() => DeriveSCMHistoryMethodTable(WrongShape)).toThrow(
			/RouteFactDrift/,
		);

		const WrongKind = RouteFacts.map((Fact) =>
			Fact.Key === "scm.resolveHistoryItem"
				? { ...Fact, Kind: "Notification" as const }
				: Fact,
		);

		expect(() => DeriveSCMHistoryMethodTable(WrongKind)).toThrow(
			/RouteFactDrift/,
		);

		const Duplicated = [
			...RouteFacts,
			...RouteFacts.filter(
				(Fact) => Fact.Key === "scm.resolveHistoryItem",
			),
		];

		expect(() => DeriveSCMHistoryMethodTable(Duplicated)).toThrow(
			"Cocoon:Reverse:SCMHistory:RouteFactDrift:scm.resolveHistoryItem:2",
		);
	});
});

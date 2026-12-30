/**
 * # Cocoon/Test/Protocol/ReverseRoutes.test.ts: Phase 1a parity gate.
 *
 * @module Test/Protocol/ReverseRoutes
 *
 * ## Contract
 *
 * - `ReverseRoutes`: the generated manifest (`Source/Protocol/Generated/ReverseRoutes.ts`)
 *   carries `Key`, `Kind`, `Shape`, `Proxy`, `Family`, `HandlerID` and
 *   `Source` for every row it derives from the authored policy, protocol facts
 *   and Mountain sender scan.
 * - `effective rows`: `RetainedRoutes` overlays live Mountain wires the
 *   generated manifest dropped or misclassified (by `Key`, retained wins).
 *   The effective rows carry one row per live hand route and keep the same
 *   `Kind`, `Shape` and `Proxy` as the matching live entry in
 *   `ReverseNotifications` / `ReverseRequests`; the four notification/request
 *   pairs (`ExtHostDebugService$sendDAMessage`,
 *   `$acceptDebugSessionStarted`, `$acceptDebugSessionTerminated`,
 *   `$acceptStackFrameFocus`) stay one row per table entry.
 * - `counts stay pinned`: the generated manifest has 347 notification rows,
 *   341 request rows, 684 distinct keys and 688 rows (including the six
 *   chat-agent rows the stock renderer's `MainThreadChatAgents2` sends, now derived by
 *   `Maintain Codegen Reverse`); after the retained overlay the effective rows
 *   have 349 notification rows, 345 request rows, 690 distinct keys and 694
 *   rows, matching the live hand tables.
 * - Dynamic selectors (`webview.dispose`, `webview.viewState`) compare against
 *   the shared `DynamicShapeTargets` / `DynamicProxyTargets` policy table in
 *   `Generated/ReversePolicy.ts`.
 * - `MUST` stay deterministic and static: imports the generated manifest, the
 *   live tables and the shared policy; it does not build, run a server or
 *   execute an extension host.
 * - `MUST` keep the manifest derived from the authored policy, protocol facts
 *   and senders while `Protocol/Reverse.ts` keeps the handler behaviour; the
 *   dispatcher now consumes the derived runtime registry with the
 *   `RetainedRoutes` overlay (`Reverse/Core/Registry/Value/ReverseRegistry.ts`),
 *   so this parity test guards the generated facts, the retained overlay and
 *   the keys dispatch can reach.
 *
 * ## Limits
 *
 * - Compares only the metadata fields; it never invokes a route's `Run`
 *   handler, so handler behaviour is still covered by `Reverse.test.ts`.
 * - Dynamic shape/proxy targets are compared as policy unions, not by calling
 *   the live selector functions for every possible payload.
 */

import { describe, expect, it } from "vitest";

import {
	DynamicProxyTargets,
	DynamicShapeTargets,
} from "../../Source/Protocol/Generated/ReversePolicy.js";

import {
	ReverseNotificationCount,
	ReverseRequestCount,
	ReverseRouteCount,
	ReverseRoutes,
	ReverseRowCount,
} from "../../Source/Protocol/Generated/ReverseRoutes.js";

import {
	RetainedRoutes,
	ReverseNotifications,
	ReverseRequests,
} from "../../Source/Protocol/Reverse.js";

/** One generated reverse-route row. */
interface Row {
	readonly Family: string;

	readonly HandlerID: string;

	readonly Key: string;

	readonly Kind: string;

	readonly Proxy: string;

	readonly Shape: string;

	readonly Source: string;
}

/** One live hand route, reduced to the audited fields. */
interface LiveRoute {
	readonly Kind?: string;

	readonly Proxy?: unknown;

	readonly Shape?: unknown;
}

const Rows = ReverseRoutes as readonly Row[];

const RetainedKeys = new Set(RetainedRoutes.map((Each) => Each.Key));

/** Generated rows with the live retained overlay applied by key. */
const EffectiveRows: readonly Row[] = [
	...Rows.filter((Each) => !RetainedKeys.has(Each.Key)),

	...RetainedRoutes,
];

/** Compares one live table with the effective rows of the same kind. */
function Compare(
	Label: string,

	Table: Readonly<Record<string, LiveRoute>>,

	Kind: "Notification" | "Request",
): void {
	const Generated = new Map(
		EffectiveRows.filter((Each) => Each.Kind === Kind).map(
			(Each): [string, Row] => [Each.Key, Each],
		),
	);

	expect([...Generated.keys()].sort(), `${Label} keys`).toEqual(
		Object.keys(Table).sort(),
	);

	for (const [Key, Route] of Object.entries(Table)) {
		const Row = Generated.get(Key);

		expect(Row, `${Label} ${Key} row`).toBeDefined();

		if (!Row) continue;

		expect(Row.Kind, `${Label} ${Key} kind`).toBe(Route.Kind);

		if (typeof Route.Shape === "string") {
			expect(Row.Shape, `${Label} ${Key} shape`).toBe(Route.Shape);
		} else {
			expect(Row.Shape, `${Label} ${Key} dynamic shape`).toBe(
				(DynamicShapeTargets[Key] ?? []).join("|"),
			);
		}

		if (typeof Route.Proxy === "string") {
			expect(Row.Proxy, `${Label} ${Key} proxy`).toBe(Route.Proxy);
		} else {
			expect(Row.Proxy, `${Label} ${Key} dynamic proxy`).toBe(
				(DynamicProxyTargets[Key] ?? []).join("|"),
			);
		}
	}
}

describe("Cocoon generated reverse routes (Phase 1a derived parity)", () => {
	it("keeps the pinned counts and distinct keys", () => {
		expect(Rows.length, "generated rows").toBe(688);

		expect(ReverseRowCount, "generated row count").toBe(688);

		expect(ReverseNotificationCount, "generated notification count").toBe(
			347,
		);

		expect(ReverseRequestCount, "generated request count").toBe(341);

		expect(ReverseRouteCount, "generated distinct key count").toBe(684);

		expect(
			Rows.filter((Each) => Each.Kind === "Notification").length,

			"generated notification rows",
		).toBe(347);

		expect(
			Rows.filter((Each) => Each.Kind === "Request").length,

			"generated request rows",
		).toBe(341);

		expect(
			new Set(Rows.map((Each) => Each.Key)).size,

			"generated distinct keys",
		).toBe(684);

		expect(EffectiveRows.length, "effective rows").toBe(694);

		expect(
			EffectiveRows.filter((Each) => Each.Kind === "Notification").length,

			"effective notification rows",
		).toBe(349);

		expect(
			EffectiveRows.filter((Each) => Each.Kind === "Request").length,

			"effective request rows",
		).toBe(345);

		expect(
			new Set(EffectiveRows.map((Each) => Each.Key)).size,

			"effective distinct keys",
		).toBe(690);
	});

	it("matches every live notification and request metadata field", () => {
		Compare(
			"notification",

			ReverseNotifications as Readonly<Record<string, LiveRoute>>,

			"Notification",
		);

		Compare(
			"request",

			ReverseRequests as Readonly<Record<string, LiveRoute>>,

			"Request",
		);
	});

	it("keeps every effective row populated and classified", () => {
		for (const Row of EffectiveRows) {
			expect(Row.Key.length, "row key").toBeGreaterThan(0);

			expect(Row.Shape.length, `${Row.Key} shape`).toBeGreaterThan(0);

			expect(Row.Proxy.length, `${Row.Key} proxy`).toBeGreaterThan(0);

			expect(Row.Family.length, `${Row.Key} family`).toBeGreaterThan(0);

			expect(Row.HandlerID, `${Row.Key} handler id`).toBe(
				`Reverse.ts#${Row.Key}`,
			);

			expect(
				["Mountain", "Policy", "HandTable"],

				`${Row.Key} source family`,
			).toContain(Row.Source.split(":")[0]);

			expect(
				["Notification", "Request"],

				`${Row.Key} kind`,
			).toContain(Row.Kind);
		}
	});
});

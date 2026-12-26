/**
 * # Cocoon/Test/Protocol/ReverseRoutes.test.ts: Phase 1a parity gate.
 *
 * @module Test/Protocol/ReverseRoutes
 *
 * ## Contract
 *
 * - `ReverseRoutes`: the generated manifest (`Source/Protocol/Generated/ReverseRoutes.ts`)
 *   carries one row per live hand route: `Key`, `Kind`, `Shape`, `Proxy`,
 *   `Family`, `HandlerId` and `Source`.
 * - `parity with the live hand tables`: every generated row has the same
 *   `Kind`, `Shape` and `Proxy` as the matching live entry in
 *   `ReverseNotifications` / `ReverseRequests`; the four notification/request
 *   pairs (`ExtHostDebugService$sendDAMessage`,
 *   `$acceptDebugSessionStarted`, `$acceptDebugSessionTerminated`,
 *   `$acceptStackFrameFocus`) stay one row per table entry.
 * - `counts stay pinned`: `ReverseNotificationCount` is 347,
 *   `ReverseRequestCount` is 341, `ReverseRouteCount` (distinct keys) is 684
 *   and `ReverseRowCount` (table entries) is 688.
 * - Dynamic selectors (`webview.dispose`, `webview.viewState`) compare against
 *   the shared `DynamicShapeTargets` / `DynamicProxyTargets` policy table in
 *   `Generated/ReversePolicy.ts`.
 * - `MUST` stay deterministic and static: imports the generated manifest, the
 *   live tables and the shared policy; it does not build, run a server or
 *   execute an extension host.
 * - `MUST` keep the manifest derived from the authored policy, protocol facts
 *   and senders while `Protocol/Reverse.ts` keeps the handler behaviour; the
 *   dispatcher now consumes the derived runtime registry
 *   (`Reverse/Core/Registry/Value/ReverseRegistry.ts`), so this parity test
 *   guards both the generated facts and the keys dispatch can reach.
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
	ReverseNotifications,
	ReverseRequests,
} from "../../Source/Protocol/Reverse.js";

import {
	ReverseNotificationCount,
	ReverseRequestCount,
	ReverseRouteCount,
	ReverseRowCount,
	ReverseRoutes,
} from "../../Source/Protocol/Generated/ReverseRoutes.js";

import {
	DynamicProxyTargets,
	DynamicShapeTargets,
} from "../../Source/Protocol/Generated/ReversePolicy.js";

/** One generated reverse-route row. */
interface Row {

	readonly Family: string;

	readonly HandlerId: string;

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

/** Compares one live table with the generated rows of the same kind. */
function Compare(
	Label: string,

	Table: Readonly<Record<string, LiveRoute>>,

	Kind: "Notification" | "Request",
): void {

	const Generated = new Map(
		Rows.filter((Each) => Each.Kind === Kind).map((Each): [string, Row] => [
			Each.Key,

			Each,
		]),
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

		expect(ReverseRowCount, "row count").toBe(688);

		expect(ReverseNotificationCount, "notification count").toBe(347);

		expect(ReverseRequestCount, "request count").toBe(341);

		expect(ReverseRouteCount, "distinct key count").toBe(684);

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

	it("keeps every generated row populated and classified", () => {
		for (const Row of Rows) {
			expect(Row.Key.length, "row key").toBeGreaterThan(0);

			expect(Row.Shape.length, `${Row.Key} shape`).toBeGreaterThan(0);

			expect(Row.Proxy.length, `${Row.Key} proxy`).toBeGreaterThan(0);

			expect(Row.Family.length, `${Row.Key} family`).toBeGreaterThan(0);

			expect(Row.HandlerId, `${Row.Key} handler id`).toBe(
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

/**
 * # Cocoon/Test/Protocol/ReverseRoutes.test.ts: generated reverse route manifest gate.
 *
 * @module Test/Protocol/ReverseRoutes
 *
 * ## Contract
 *
 * - `ReverseRoutes`: the generated manifest
 *   (`Source/Protocol/Generated/ReverseRoutes.ts`) carries `Key`, `Kind`,
 *   `Shape`, `Proxy`, `Family`, `HandlerID` and `Source` for every row it
 *   derives from the authored policy, protocol facts and Mountain sender scan.
 * - `counts follow the rows`: the exported `ReverseRowCount`,
 *   `ReverseRouteCount`, `ReverseNotificationCount` and `ReverseRequestCount`
 *   equal the row list itself (no hand-pinned counts).
 * - `hand routes are generated rows`: every hand route key in
 *   `ReverseNotifications` / `ReverseRequests` is a generated row of the same
 *   `Kind` and `Shape`/`Proxy` target; the 51 transparent pass-through routes
 *   are served by generated adapters instead of hand table entries.
 * - `policy-derived keys`: the terminal, SCM and debug keys that come from the
 *   typed `RouteKeyGroups` / `RouteKindOverrides` policy are derived rows, so no
 *   runtime overlay is needed.
 * - Dynamic selectors (`webview.dispose`, `webview.viewState`) compare against
 *   the shared `DynamicShapeTargets` / `DynamicProxyTargets` policy table in
 *   `Generated/ReversePolicy.ts`.
 * - `MUST` stay deterministic and static: imports the generated manifest, the
 *   hand tables and the shared policy; it does not build, run a server or
 *   execute an extension host.
 *
 * ## Limits
 *
 * - Compares metadata fields; it never invokes a route's `Run` handler, so
 *   handler behaviour stays covered by `Reverse.test.ts` and handler binding
 *   coverage by `ReverseRegistry.test.ts`.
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

/** Compares one hand table with the generated rows of the same kind. */
function Compare(
	Label: string,

	Table: Readonly<Record<string, LiveRoute>>,

	Kind: "Notification" | "Request",
): void {
	const Generated = new Map(
		Rows.filter((Each) => Each.Kind === Kind).map(
			(Each): [string, Row] => [Each.Key, Each],
		),
	);

	for (const [Key, Route] of Object.entries(Table)) {
		const Row = Generated.get(Key);

		expect(Row, `${Label} ${Key} generated row`).toBeDefined();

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

describe("Cocoon generated reverse routes", () => {
	it("keeps the exported counts aligned with the rows", () => {
		expect(ReverseRowCount, "generated row count").toBe(Rows.length);

		expect(
			ReverseNotificationCount,

			"generated notification count",
		).toBe(Rows.filter((Each) => Each.Kind === "Notification").length);

		expect(ReverseRequestCount, "generated request count").toBe(
			Rows.filter((Each) => Each.Kind === "Request").length,
		);

		expect(
			ReverseRouteCount,

			"generated distinct key count",
		).toBe(new Set(Rows.map((Each) => Each.Key)).size);
	});

	it("contains every hand route as a generated row of the same kind", () => {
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

	it("derives the terminal, SCM and debug policy keys without an overlay", () => {
		const Expected: ReadonlyArray<readonly [string, string, string, string]> =
			[
				[
					"$acceptActiveTerminalChanged",

					"Notification",

					"ExtHostTerminalService",

					"$acceptActiveTerminalChanged",
				],

				[
					"$acceptTerminalShellType",

					"Notification",

					"ExtHostTerminalService",

					"$acceptTerminalShellType",
				],

				[
					"$acceptTerminalTitleChange",

					"Notification",

					"ExtHostTerminalService",

					"$acceptTerminalTitleChange",
				],

				[
					"$executeResourceCommand",

					"Request",

					"ExtHostSCM",

					"$executeResourceCommand",
				],

				[
					"$onInputBoxValueChange",

					"Notification",

					"ExtHostSCM",

					"$onInputBoxValueChange",
				],

				[
					"$setSelectedSourceControl",

					"Notification",

					"ExtHostSCM",

					"$setSelectedSourceControl",
				],

				[
					"ExtHostDebug$sendDAPRequest",

					"Request",

					"ExtHostDebugService",

					"$sendDAMessage",
				],

				[
					"ExtHostDebugService$provideDebugAdapter",

					"Request",

					"ExtHostDebugService",

					"$provideDebugAdapter",
				],

				[
					"ExtHostDebugService$provideDebugConfigurations",

					"Request",

					"ExtHostDebugService",

					"$provideDebugConfigurations",
				],

				[
					"ExtHostDebugService$resolveDebugConfiguration",

					"Request",

					"ExtHostDebugService",

					"$resolveDebugConfiguration",
				],

				[
					"ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables",

					"Request",

					"ExtHostDebugService",

					"$resolveDebugConfigurationWithSubstitutedVariables",
				],

				[
					"ExtHostDebugService$startDASession",

					"Request",

					"ExtHostDebugService",

					"$startDASession",
				],

				[
					"ExtHostDebugService$stopDASession",

					"Request",

					"ExtHostDebugService",

					"$stopDASession",
				],

				[
					"ExtHostDebugService$substituteVariables",

					"Request",

					"ExtHostDebugService",

					"$substituteVariables",
				],
			];

		for (const [Key, Kind, Shape, Proxy] of Expected) {
			const Row = Rows.find(
				(Each) => Each.Key === Key && Each.Kind === Kind,
			);

			expect(Row, `${Key} ${Kind} derived policy row`).toBeDefined();

			expect(Row?.Shape, `${Key} shape`).toBe(Shape);

			expect(Row?.Proxy, `${Key} proxy`).toBe(Proxy);
		}

		expect(
			Rows.filter((Each) => Each.Key === "ExtHostDebug$sendDAPRequest").map(
				(Each) => Each.Kind,
			),

			"ExtHostDebug$sendDAPRequest kinds",
		).toEqual(["Request"]);
	});

	it("keeps every generated row populated and classified", () => {
		for (const Row of Rows) {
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

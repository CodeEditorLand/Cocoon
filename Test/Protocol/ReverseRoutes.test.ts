/**
 * # Cocoon/Test/Protocol/ReverseRoutes.test.ts: generated reverse route manifest invariants.
 *
 * @module Test/Protocol/ReverseRoutes
 *
 * ## Contract
 *
 * - `ReverseRoutes`: every generated row carries `Key`, `Kind`, `Shape`,
 *   `Proxy`, `Family`, `HandlerID` and `Source` and is populated/classified.
 * - `counts follow the rows`: the exported `ReverseRowCount`,
 *   `ReverseRouteCount`, `ReverseNotificationCount` and `ReverseRequestCount`
 *   equal the row list itself (no hand-pinned counts).
 * - `MUST` stay deterministic and static: imports the generated manifest only.
 *
 * ## Limits
 *
 * - Generated-manifest invariants only; row derivation parity against the old
 *   hand tables and hard-coded policy key lists is owned by the Maintain
 *   Reverse generator and its freshness gate, and handler behaviour by
 *   `Reverse.test.ts`/`ReverseRegistry.test.ts`.
 */

import { describe, expect, it } from "vitest";

import {
	ReverseNotificationCount,
	ReverseRequestCount,
	ReverseRouteCount,
	ReverseRoutes,
	ReverseRowCount,
} from "../../Source/Protocol/Generated/ReverseRoutes.js";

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

const Rows = ReverseRoutes as readonly Row[];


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

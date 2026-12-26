/**
 * # Cocoon/Test/Protocol/ReverseRegistry.test.ts: derived runtime dispatch registry.
 *
 * @module Test/Protocol/ReverseRegistry
 *
 * ## Contract
 *
 * - `ReverseRegistry`: the runtime dispatch tables are derived from the
 *   generated `ReverseRoutes` manifest and the hand handler tables; a key is
 *   dispatchable only when the manifest has a row of that kind and the matching
 *   hand table supplies its `Run` handler.
 * - `CreateReverseRegistry`: the pure derivation used by the default registry
 *   and by these tests; removing a generated row removes the route from
 *   dispatch, and adding a row plus handler makes it dispatchable.
 * - `DispatchNotification` / `DispatchRequest`: default to the derived
 *   registry and keep the existing `Unimplemented` / `NotFound` gRPC errors and
 *   `Cocoon:Reverse:UnmappedNotification:<Method>` /
 *   `Cocoon:Reverse:UnmappedRequest:<Method>` messages for unmapped methods.
 * - `MUST` stay deterministic and static: no server, RPC or extension host is
 *   started; handlers used here are pure test doubles.
 *
 * ## Limits
 *
 * - Verifies registry gating and unmapped errors, not every handler's payload
 *   normalization (covered by `Reverse.test.ts`).
 * - The generated manifest is not mutated; add/remove cases use the pure
 *   derivation with reduced or synthetic row lists.
 */

import { describe, expect, it } from "vitest";

import {
	CreateReverseRegistry,
	DispatchNotification,
	DispatchRequest,
	ReverseNotifications,
	ReverseRegistry,
	ReverseRequests,
} from "../../Source/Protocol/Reverse.js";

import type ReverseRoute from "../../Source/Protocol/Reverse/Contract/Interface/ReverseRoute.js";

import { ReverseRoutes } from "../../Source/Protocol/Generated/ReverseRoutes.js";

/** One generated reverse-route row, reduced to the audited fields. */
interface Row {
	readonly Key: string;

	readonly Kind: "Notification" | "Request";
}

const Rows = ReverseRoutes as readonly Row[];

const NotificationKey = "$acceptActiveColorTheme";

const RequestKey = "$activateByEvent";

describe("Cocoon derived reverse dispatch registry", () => {
	it("derives the default dispatch tables from generated rows and hand handlers", () => {
		const GeneratedNotifications = Rows.filter(
			(Each) => Each.Kind === "Notification",
		).map((Each) => Each.Key);

		const GeneratedRequests = Rows.filter(
			(Each) => Each.Kind === "Request",
		).map((Each) => Each.Key);

		expect(
			Object.keys(ReverseRegistry.Notifications).sort(),

			"derived notification keys equal generated notification rows",
		).toEqual([...new Set(GeneratedNotifications)].sort());

		expect(
			Object.keys(ReverseRegistry.Requests).sort(),

			"derived request keys equal generated request rows",
		).toEqual([...new Set(GeneratedRequests)].sort());

		expect(
			Object.keys(ReverseRegistry.Notifications).sort(),

			"derived notification keys equal live notification table keys",
		).toEqual(Object.keys(ReverseNotifications).sort());

		expect(
			Object.keys(ReverseRegistry.Requests).sort(),

			"derived request keys equal live request table keys",
		).toEqual(Object.keys(ReverseRequests).sort());

		for (const [Key, Route] of Object.entries(ReverseNotifications)) {
			expect(
				ReverseRegistry.Notifications[Key],

				`${Key} notification handler identity`,
			).toBe(Route);
		}

		for (const [Key, Route] of Object.entries(ReverseRequests)) {
			expect(
				ReverseRegistry.Requests[Key],

				`${Key} request handler identity`,
			).toBe(Route);
		}
	});

	it("removes a route from dispatch when its generated row is removed", async () => {
		const Without = CreateReverseRegistry(
			Rows.filter(
				(Each) =>
					Each.Key !== NotificationKey && Each.Key !== RequestKey,
			),

			ReverseNotifications,

			ReverseRequests,
		);

		expect(
			Without.Notifications[NotificationKey],

			"removed notification row is not dispatchable",
		).toBeUndefined();

		expect(
			Without.Requests[RequestKey],

			"removed request row is not dispatchable",
		).toBeUndefined();

		await expect(
			DispatchNotification({} as any, NotificationKey, "[]", Without),
		).rejects.toThrow(
			`Cocoon:Reverse:UnmappedNotification:${NotificationKey}`,
		);

		await expect(
			DispatchRequest({} as any, RequestKey, "[]", undefined, Without),
		).rejects.toThrow(`Cocoon:Reverse:UnmappedRequest:${RequestKey}`);
	});

	it("dispatches only generated rows that have a matching hand handler", async () => {
		const Handlers: Record<string, ReverseRoute> = {
			$testNotification: {
				Kind: "Notification",

				Proxy: "$testNotification",

				Run: () => "handled-notification",

				Shape: "ExtHostTest",
			},

			$testRequest: {
				Kind: "Request",

				Proxy: "$testRequest",

				Run: () => ({ Handled: true }),

				Shape: "ExtHostTest",
			},
		};

		const Added = CreateReverseRegistry(
			[
				{ Key: "$testNotification", Kind: "Notification" },

				{ Key: "$testRequest", Kind: "Request" },
			],

			Handlers,

			Handlers,
		);

		await expect(
			DispatchNotification({} as any, "$testNotification", "[]", Added),
		).resolves.toBeUndefined();

		await expect(
			DispatchRequest({} as any, "$testRequest", "[]", undefined, Added),
		).resolves.toBe('{"Handled":true}');

		const HandOnly = CreateReverseRegistry([], Handlers, Handlers);

		await expect(
			DispatchNotification(
				{} as any,

				"$testNotification",

				"[]",

				HandOnly,
			),
		).rejects.toThrow(
			"Cocoon:Reverse:UnmappedNotification:$testNotification",
		);

		await expect(
			DispatchRequest(
				{} as any,

				"$testRequest",

				"[]",

				undefined,

				HandOnly,
			),
		).rejects.toThrow("Cocoon:Reverse:UnmappedRequest:$testRequest");

		await expect(
			DispatchNotification(
				{} as any,

				"$missingHandler",

				"[]",

				CreateReverseRegistry(
					[{ Key: "$missingHandler", Kind: "Notification" }],

					{},

					{},
				),
			),
		).rejects.toThrow(
			"Cocoon:Reverse:UnmappedNotification:$missingHandler",
		);
	});
});

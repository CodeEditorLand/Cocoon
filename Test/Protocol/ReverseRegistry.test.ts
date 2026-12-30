/**
 * # Cocoon/Test/Protocol/ReverseRegistry.test.ts: derived runtime dispatch registry.
 *
 * @module Test/Protocol/ReverseRegistry
 *
 * ## Contract
 *
 * - `ReverseRegistry`: the default runtime dispatch tables are derived from the
 *   generated `ReverseRoutes` manifest overlaid by `RetainedRoutes` (live
 *   Mountain wires the manifest dropped or misclassified) and the hand handler
 *   tables; a key is dispatchable only when the effective rows have a row of
 *   that kind and the matching hand table supplies its `Run` handler.
 * - `CreateReverseRegistry`: the pure derivation used by the default registry
 *   and by these tests; removing a generated row from the pure derivation
 *   removes the route from dispatch, and adding a row plus handler makes it
 *   dispatchable. `RetainedRoutes` is applied by `ReverseRegistry`, not by
 *   `CreateReverseRegistry`.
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

import { ReverseRoutes } from "../../Source/Protocol/Generated/ReverseRoutes.js";

import {
	CreateReverseRegistry,
	DispatchNotification,
	DispatchRequest,
	RetainedRoutes,
	ReverseNotifications,
	ReverseRegistry,
	ReverseRequests,
} from "../../Source/Protocol/Reverse.js";

import type ReverseRoute from "../../Source/Protocol/Reverse/Contract/Interface/ReverseRoute.js";

/** One generated reverse-route row, reduced to the audited fields. */
interface Row {

	readonly Key: string;

	readonly Kind: "Notification" | "Request";
}

const Rows = ReverseRoutes as readonly Row[];

const RetainedKeys = new Set(RetainedRoutes.map((Each) => Each.Key));

/** Generated rows with the live retained overlay applied by key. */
const EffectiveRows: readonly Row[] = [
	...Rows.filter((Each) => !RetainedKeys.has(Each.Key)),

	...RetainedRoutes,
];

const NotificationKey = "$acceptActiveColorTheme";

const RequestKey = "$activateByEvent";

describe("Cocoon derived reverse dispatch registry", () => {
	it("derives the default dispatch tables from generated rows and hand handlers", () => {
		const EffectiveNotifications = EffectiveRows.filter(
			(Each) => Each.Kind === "Notification",
		).map((Each) => Each.Key);

		const EffectiveRequests = EffectiveRows.filter(
			(Each) => Each.Kind === "Request",
		).map((Each) => Each.Key);

		expect(
			Object.keys(ReverseRegistry.Notifications).sort(),

			"derived notification keys equal effective notification rows",
		).toEqual([...new Set(EffectiveNotifications)].sort());

		expect(
			Object.keys(ReverseRegistry.Requests).sort(),

			"derived request keys equal effective request rows",
		).toEqual([...new Set(EffectiveRequests)].sort());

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

	it("keeps live Mountain wires the generated manifest drops or misclassifies dispatchable", () => {
		const RetainedNotifications = RetainedRoutes.filter(
			(Each) => Each.Kind === "Notification",
		)
			.map((Each) => Each.Key)
			.sort();

		const RetainedRequests = RetainedRoutes.filter(
			(Each) => Each.Kind === "Request",
		)
			.map((Each) => Each.Key)
			.sort();

		expect(RetainedNotifications, "retained notifications").toEqual([
			"$acceptActiveTerminalChanged",

			"$acceptTerminalShellType",

			"$acceptTerminalTitleChange",
		]);

		expect(RetainedRequests, "retained requests").toEqual([
			"ExtHostDebug$sendDAPRequest",

			"ExtHostDebugService$provideDebugAdapter",

			"ExtHostDebugService$provideDebugConfigurations",

			"ExtHostDebugService$resolveDebugConfiguration",

			"ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables",

			"ExtHostDebugService$startDASession",

			"ExtHostDebugService$stopDASession",

			"ExtHostDebugService$substituteVariables",
		]);

		for (const Row of RetainedRoutes) {
			const Table =
				Row.Kind === "Request"
					? ReverseRegistry.Requests
					: ReverseRegistry.Notifications;

			const Other =
				Row.Kind === "Request"
					? ReverseRegistry.Notifications
					: ReverseRegistry.Requests;

			const Hand =
				Row.Kind === "Request"
					? ReverseRequests[Row.Key]
					: ReverseNotifications[Row.Key];

			expect(Hand, `${Row.Key} hand route`).toBeDefined();

			expect(Hand?.Kind, `${Row.Key} hand kind`).toBe(Row.Kind);

			expect(Table[Row.Key], `${Row.Key} dispatchable`).toBe(Hand);

			expect(
				Other[Row.Key],

				`${Row.Key} not dispatchable under the other kind`,
			).toBeUndefined();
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

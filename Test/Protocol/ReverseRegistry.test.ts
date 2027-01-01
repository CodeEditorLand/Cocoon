/**
 * # Cocoon/Test/Protocol/ReverseRegistry.test.ts: derived runtime dispatch registry and coverage gate.
 *
 * @module Test/Protocol/ReverseRegistry
 *
 * ## Contract
 *
 * - `ReverseRegistry`: the default runtime dispatch tables are derived from the
 *   generated `ReverseRoutes` rows, the generated `ReverseAdapters` marshalling
 *   rows and the hand handler tables; each generated row binds its hand route,
 *   else its generated transparent adapter, else a typed disabled route.
 *   `Unbound` and `Undeclared` are the typed coverage gate results: both stay
 *   empty for the shipped registry (every generated row has a handler binding
 *   and every hand route has a generated row).
 * - `CreateReverseRegistry`: the pure derivation used by the default registry
 *   and by these tests; removing a generated row removes the route from
 *   dispatch, a hand route without a generated row stays non-dispatchable and is
 *   recorded in `Undeclared`, and a generated row without a handler is recorded
 *   in `Unbound` and refused with `Cocoon:Reverse:UnboundRoute:<Key>`.
 * - `DispatchNotification` / `DispatchRequest`: default to the derived
 *   registry and keep the existing `Unimplemented` / `NotFound` gRPC errors and
 *   `Cocoon:Reverse:UnmappedNotification:<Method>` /
 *   `Cocoon:Reverse:UnmappedRequest:<Method>` messages for unmapped methods.
 * - `MUST` stay deterministic and static: no server, RPC or extension host is
 *   started; handlers used here are pure test doubles.
 *
 * ## Limits
 *
 * - Verifies registry gating, handler binding and coverage, not every handler's
 *   payload normalization (covered by `Reverse.test.ts`).
 * - The generated manifest is not mutated; add/remove cases use the pure
 *   derivation with reduced or synthetic row lists.
 */

import { describe, expect, it } from "vitest";

import { ReverseAdapters } from "../../Source/Protocol/Generated/ReverseAdapters.js";

import { ReverseRoutes } from "../../Source/Protocol/Generated/ReverseRoutes.js";

import {
	CreateReverseRegistry,
	DispatchNotification,
	DispatchRequest,
	ReverseNotifications,
	ReverseRegistry,
	ReverseRequests,
} from "../../Source/Protocol/Reverse.js";

import CreateGeneratedRoutes from "../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateGeneratedRoutes.js";

import type ReverseRoute from "../../Source/Protocol/Reverse/Contract/Interface/ReverseRoute.js";

/** One generated reverse-route row, reduced to the audited fields. */
interface Row {
	readonly Key: string;

	readonly Kind: "Notification" | "Request";
}

const Rows = ReverseRoutes as readonly Row[];

const GeneratedNotifications = CreateGeneratedRoutes("Notification");

const GeneratedRequests = CreateGeneratedRoutes("Request");

const NotificationKey = "$acceptActiveColorTheme";

const RequestKey = "$activateByEvent";

describe("Cocoon derived reverse dispatch registry", () => {
	it("derives the default dispatch tables from generated rows and bound handlers", () => {
		expect(ReverseRegistry.Unbound, "unbound generated rows").toEqual([]);

		expect(ReverseRegistry.Undeclared, "undeclared hand routes").toEqual([]);

		const NotificationRows = [
			...new Set(
				Rows.filter((Each) => Each.Kind === "Notification").map(
					(Each) => Each.Key,
				),
			),
		].sort();

		const RequestRows = [
			...new Set(
				Rows.filter((Each) => Each.Kind === "Request").map(
					(Each) => Each.Key,
				),
			),
		].sort();

		expect(
			Object.keys(ReverseRegistry.Notifications).sort(),

			"derived notification keys equal generated notification rows",
		).toEqual(NotificationRows);

		expect(
			Object.keys(ReverseRegistry.Requests).sort(),

			"derived request keys equal generated request rows",
		).toEqual(RequestRows);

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

	it("binds every generated row to its hand route, generated adapter or typed disabled route", () => {
		for (const Row of Rows) {
			const Table =
				Row.Kind === "Notification"
					? ReverseRegistry.Notifications
					: ReverseRegistry.Requests;

			const Hand =
				Row.Kind === "Notification"
					? ReverseNotifications[Row.Key]
					: ReverseRequests[Row.Key];

			const Generated =
				Row.Kind === "Notification"
					? GeneratedNotifications[Row.Key]
					: GeneratedRequests[Row.Key];

			const Bound = Table[Row.Key];

			expect(Bound, `${Row.Key} ${Row.Kind} dispatchable`).toBeDefined();

			if (Hand) {
				expect(Bound, `${Row.Key} hand handler identity`).toBe(Hand);
			} else if (Generated) {
				expect(Bound, `${Row.Key} generated adapter identity`).toBe(
					Generated,
				);
			} else {
				expect(
					ReverseRegistry.Unbound,

					`${Row.Key} ${Row.Kind} unbound coverage`,
				).toContain(`${Row.Kind}|${Row.Key}`);
			}
		}

		for (const Row of ReverseAdapters) {
			expect(
				[
					"Arguments",
					"Single",
					"Codec",
					"Dynamic",
					"Unresolved",
				],

				`${Row.Key} marshalling mode`,
			).toContain(Row.Mode);

			const Generated =
				Row.Kind === "Notification"
					? GeneratedNotifications[Row.Key]
					: GeneratedRequests[Row.Key];

			if (Row.Mode === "Dynamic" || Row.Mode === "Unresolved") {
				expect(
					Generated,

					`${Row.Key} ${Row.Kind} ${Row.Mode} stays hand-handled`,
				).toBeUndefined();
			} else {
				expect(
					Generated,

					`${Row.Key} ${Row.Kind} generated adapter`,
				).toBeDefined();

				expect(Generated?.Shape, `${Row.Key} adapter shape`).toBe(
					Row.Shape,
				);

				expect(Generated?.Proxy, `${Row.Key} adapter proxy`).toBe(
					Row.Proxy,
				);
			}
		}
	});

	it("keeps the policy-derived terminal, SCM and debug keys dispatchable", () => {
		for (const [Key, Kind] of [
			["$acceptActiveTerminalChanged", "Notification"],

			["$acceptTerminalShellType", "Notification"],

			["$acceptTerminalTitleChange", "Notification"],

			["$executeResourceCommand", "Request"],

			["$onInputBoxValueChange", "Notification"],

			["$setSelectedSourceControl", "Notification"],

			["ExtHostDebug$sendDAPRequest", "Request"],

			["ExtHostDebugService$provideDebugAdapter", "Request"],

			["ExtHostDebugService$provideDebugConfigurations", "Request"],

			["ExtHostDebugService$resolveDebugConfiguration", "Request"],

			[
				"ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables",

				"Request",
			],

			["ExtHostDebugService$startDASession", "Request"],

			["ExtHostDebugService$stopDASession", "Request"],

			["ExtHostDebugService$substituteVariables", "Request"],
		] as const) {
			const Table =
				Kind === "Request"
					? ReverseRegistry.Requests
					: ReverseRegistry.Notifications;

			const Hand =
				Kind === "Request"
					? ReverseRequests[Key]
					: ReverseNotifications[Key];

			expect(Hand, `${Key} hand route`).toBeDefined();

			expect(Table[Key], `${Key} dispatchable`).toBe(Hand);
		}
	});

	it("removes a route from dispatch when its generated row is removed", async () => {
		const Without = CreateReverseRegistry(
			Rows.filter(
				(Each) =>
					Each.Key !== NotificationKey && Each.Key !== RequestKey,
			),

			GeneratedNotifications,

			GeneratedRequests,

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

		expect(
			Without.Undeclared,

			"removed rows are flagged as undeclared hand routes",
		).toContain(`Notification|${NotificationKey}`);

		expect(
			Without.Undeclared,

			"removed request rows are flagged as undeclared hand routes",
		).toContain(`Request|${RequestKey}`);

		await expect(
			DispatchNotification({} as any, NotificationKey, "[]", Without),
		).rejects.toThrow(
			`Cocoon:Reverse:UnmappedNotification:${NotificationKey}`,
		);

		await expect(
			DispatchRequest({} as any, RequestKey, "[]", undefined, Without),
		).rejects.toThrow(`Cocoon:Reverse:UnmappedRequest:${RequestKey}`);
	});

	it("records unbound generated rows and undeclared hand routes as typed coverage", async () => {
		const NotificationHandlers: Record<string, ReverseRoute> = {
			$testNotification: {
				Kind: "Notification",

				Proxy: "$testNotification",

				Run: () => "handled-notification",

				Shape: "ExtHostTest",
			},
		};

		const RequestHandlers: Record<string, ReverseRoute> = {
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

			{},

			{},

			NotificationHandlers,

			RequestHandlers,
		);

		expect(Added.Unbound, "bound rows have no coverage gap").toEqual([]);

		expect(Added.Undeclared, "bound hand routes stay declared").toEqual([]);

		await expect(
			DispatchNotification({} as any, "$testNotification", "[]", Added),
		).resolves.toBeUndefined();

		await expect(
			DispatchRequest({} as any, "$testRequest", "[]", undefined, Added),
		).resolves.toBe('{"Handled":true}');

		const HandOnly = CreateReverseRegistry(
			[],

			{},

			{},

			NotificationHandlers,

			RequestHandlers,
		);

		expect(HandOnly.Undeclared, "hand-only routes are undeclared").toEqual([
			"Notification|$testNotification",

			"Request|$testRequest",
		]);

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

		const Unbound = CreateReverseRegistry(
			[{ Key: "$missingHandler", Kind: "Notification" }],

			{},

			{},

			{},

			{},
		);

		expect(Unbound.Unbound, "unbound rows are recorded").toEqual([
			"Notification|$missingHandler",
		]);

		expect(
			Unbound.Notifications["$missingHandler"],

			"unbound row keeps a typed disabled route",
		).toBeDefined();

		await expect(
			DispatchNotification({} as any, "$missingHandler", "[]", Unbound),
		).rejects.toThrow(
			"Cocoon:Reverse:UnboundRoute:$missingHandler",
		);
	});

	it("dispatches a row bound only to its generated adapter", async () => {
		const Adapter: ReverseRoute = {
			Kind: "Request",

			Proxy: "$jsonTasksSupported",

			Run: () => true,

			Shape: "ExtHostTask",
		};

		const AdapterOnly = CreateReverseRegistry(
			[{ Key: "$jsonTasksSupported", Kind: "Request" }],

			{},

			{ $jsonTasksSupported: Adapter },

			{},

			{},
		);

		expect(
			AdapterOnly.Requests["$jsonTasksSupported"],

			"generated adapter binding",
		).toBe(Adapter);

		await expect(
			DispatchRequest(
				{} as any,

				"$jsonTasksSupported",

				"[]",

				undefined,

				AdapterOnly,
			),
		).resolves.toBe("true");
	});
});

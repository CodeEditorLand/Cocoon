/**
 * # Cocoon/Test/Protocol/ReverseErrorSemantics.test.ts: reverse dispatch error and degradation semantics.
 *
 * @module Test/Protocol/ReverseErrorSemantics
 *
 * ## Contract
 *
 * - `DispatchNotification` / `DispatchRequest` never answer an unknown method
 *   with a silent success: the registry lookup happens before parameter
 *   parsing and rejects with a structured `gRPCError` - `Unimplemented`
 *   `Cocoon:Reverse:UnmappedNotification:<Method>` for a notification and
 *   `NotFound` `Cocoon:Reverse:UnmappedRequest:<Method>` for a request - even
 *   when the parameter text is malformed JSON. This is the Cocoon-side
 *   counterpart of Mountain's `ReactorRPC::Notification::Unknown` /
 *   `ReactorRPC::Request::Finish` degradation accounting: an unknown or gap
 *   method is never reported as delivered.
 * - Mapped methods with malformed JSON reject with `InvalidArgument`
 *   `Cocoon:Reverse:InvalidJSON:<Method>` before the handler runs.
 * - Handler failures are never swallowed: a notification handler that throws
 *   a plain `Error` rejects (so the unary `SendMountainNotification` reply
 *   carries the failure and `DispatchEnvelope` logs it) with `Internal`
 *   `Cocoon:Reverse:Failed:<Method>:<detail>`; a state-changing notification
 *   (`$writeFile`, `$storeSecret`, `$deleteSecret`, ...) is no exception.
 * - An explicit `gRPCError` thrown by a handler is preserved unchanged (same
 *   object, same `Status` and message) by both dispatchers.
 * - Request results are serialized as JSON; an `undefined`/`null` handler
 *   result is the JSON text `null`, never an empty success.
 * - `MUST` stay deterministic and static: synthetic route tables and pure
 *   test doubles only; no server, RPC or extension host is started.
 *
 * ## Limits
 *
 * - Exercises the dispatchers and the route wrapper, not the HTTP/2 trailer
 *   encoding in `HandleSendNotification` / `HandleProcessRequest` (covered by
 *   the server tests).
 * - The state-changing names mirror Mountain's
 *   `ReactorRPC::Notification::STATE_CHANGING` list, but the dispatcher is
 *   name-agnostic: every mapped notification handler failure propagates, not
 *   only those names.
 */

import { describe, expect, it } from "vitest";

import {
	CreateReverse,
	CreateReverseRegistry,
	DispatchNotification,
	DispatchRequest,
} from "../../Source/Protocol/Reverse.js";

import type {
	ReverseHandlerRow,
	ReverseRouteDescriptor,
} from "../../Source/Protocol/Reverse.js";

import type ReverseRegistry from "../../Source/Protocol/Reverse/Contract/Interface/ReverseRegistry.js";

import type ReverseRoute from "../../Source/Protocol/Reverse/Contract/Interface/ReverseRoute.js";

import { gRPCError, gRPCStatus } from "../../Source/Protocol/Server.js";

/** Builds one derived registry from synthetic hand routes and their descriptor projection. */
function RegistryOf(
	Notifications: Record<string, ReverseRoute>,

	Requests: Record<string, ReverseRoute>,
): ReverseRegistry {
	const Descriptors: ReverseRouteDescriptor[] = [];

	const Handlers: ReverseHandlerRow[] = [];

	for (const Kind of ["Notification", "Request"] as const) {
		for (const [Key, Route] of Object.entries(
			Kind === "Notification" ? Notifications : Requests,
		)) {
			const Shape = typeof Route.Shape === "string" ? Route.Shape : "";

			const Proxy = typeof Route.Proxy === "string" ? Route.Proxy : "";

			const Descriptor: ReverseRouteDescriptor = {
				NoticeID: `ExternalProtocol:Reverse/${Key}.${Kind}`,

				Key,

				Kind,

				SurfaceKind: "ExternalProtocol",

				Pattern: Kind === "Request" ? "RequestResponse" : "Notification",

				Shape,

				Proxy,

				Family: "ExtHostTest",

				HandlerID: `Reverse.ts#${Key}`,

				Source: "Test",

				Router: `ExternalProtocol/Reverse/${Key}`,

				Codec: "Hosted::Boundary",

				OwnerGate: "OwnerGate",

				EffectPolicy: "None",
			};

			Descriptors.push(Descriptor);

			Handlers.push({ Descriptor, Route });
		}
	}

	return CreateReverseRegistry(Descriptors, {}, {}, Handlers);
}

/** One notification route whose `Run` throws `Failure`. */
function ThrowingNotification(Failure: unknown): ReverseRoute {
	return {
		Kind: "Notification",

		Proxy: "$onDidFail",

		Run: () => {
			throw Failure;
		},

		Shape: "ExtHostTest",
	};
}

/** One request route whose `Run` throws `Failure`. */
function ThrowingRequest(Failure: unknown): ReverseRoute {
	return {
		Kind: "Request",

		Proxy: "$failRequest",

		Run: () => {
			throw Failure;
		},

		Shape: "ExtHostTest",
	};
}

describe("Cocoon reverse dispatch error semantics", () => {
	it("rejects unknown methods with structured gRPC errors before parsing parameters", async () => {
		for (const Method of [
			"$missingNotification",

			"$writeFile",

			"$storeSecret",

			"$deleteSecret",
		]) {
			const Failure = await DispatchNotification(
				{} as any,

				Method,

				"{not-json",
			).catch((Error: unknown) => Error);

			expect(Failure, `${Method} rejection`).toBeInstanceOf(gRPCError);

			expect(Failure, `${Method} status`).toMatchObject({
				Status: gRPCStatus.Unimplemented,

				message: `Cocoon:Reverse:UnmappedNotification:${Method}`,
			});
		}

		const RequestFailure = await DispatchRequest(
			{} as any,

			"$missingRequest",

			"{not-json",
		).catch((Error: unknown) => Error);

		expect(RequestFailure, "request rejection").toBeInstanceOf(gRPCError);

		expect(RequestFailure, "request status").toMatchObject({
			Status: gRPCStatus.NotFound,

			message: "Cocoon:Reverse:UnmappedRequest:$missingRequest",
		});
	});

	it("rejects malformed JSON for mapped methods before the handler runs", async () => {
		let Notified = 0;

		let Requested = 0;

		const Registry = RegistryOf(
			{
				$mappedNotification: {
					Kind: "Notification",

					Proxy: "$mappedNotification",

					Run: () => {
						Notified += 1;
					},

					Shape: "ExtHostTest",
				},
			},

			{
				$mappedRequest: {
					Kind: "Request",

					Proxy: "$mappedRequest",

					Run: () => {
						Requested += 1;

						return { ok: true };
					},

					Shape: "ExtHostTest",
				},
			},
		);

		await expect(
			DispatchNotification(
				{} as any,

				"$mappedNotification",

				"{not-json",

				Registry,
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:InvalidJSON:$mappedNotification",
		});

		await expect(
			DispatchRequest(
				{} as any,

				"$mappedRequest",

				"{not-json",

				undefined,

				Registry,
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.InvalidArgument,

			message: "Cocoon:Reverse:InvalidJSON:$mappedRequest",
		});

		expect(Notified, "notification handler calls").toBe(0);

		expect(Requested, "request handler calls").toBe(0);
	});

	it("propagates notification handler failures instead of acknowledging them", async () => {
		for (const Method of [
			"$acceptActiveColorTheme",

			"$writeFile",

			"$storeSecret",

			"$deleteSecret",
		]) {
			const Registry = RegistryOf(
				{
					[Method]: ThrowingNotification(new Error("disk full")),
				},

				{},
			);

			const Failure = await DispatchNotification(
				{} as any,

				Method,

				"[]",

				Registry,
			).catch((Error: unknown) => Error);

			expect(Failure, `${Method} rejection`).toBeInstanceOf(gRPCError);

			expect(Failure, `${Method} failure status`).toMatchObject({
				Status: gRPCStatus.Internal,

				message: `Cocoon:Reverse:Failed:${Method}:disk full`,
			});
		}
	});

	it("preserves explicit gRPC errors thrown by handlers unchanged", async () => {
		const NotificationFailure = new gRPCError(
			gRPCStatus.PermissionDenied,

			"Cocoon:Test:NotificationDenied",
		);

		const RequestFailure = new gRPCError(
			gRPCStatus.Unavailable,

			"Cocoon:Test:RequestUnavailable",
		);

		const Registry = RegistryOf(
			{
				$explicitNotification:
					ThrowingNotification(NotificationFailure),
			},

			{
				$explicitRequest: ThrowingRequest(RequestFailure),
			},
		);

		await expect(
			DispatchNotification(
				{} as any,

				"$explicitNotification",

				"[]",

				Registry,
			),
		).rejects.toBe(NotificationFailure);

		await expect(
			DispatchRequest(
				{} as any,

				"$explicitRequest",

				"[]",

				undefined,

				Registry,
			),
		).rejects.toBe(RequestFailure);
	});

	it("serializes request results as JSON and normalizes absent results to null", async () => {
		const Route = (Result: unknown): ReverseRoute => ({
			Kind: "Request",

			Proxy: "$result",

			Run: () => Result,

			Shape: "ExtHostTest",
		});

		const Registry = RegistryOf(
			{},

			{
				$null: Route(null),

				$object: Route({ ok: true }),

				$undefined: Route(undefined),
			},
		);

		await expect(
			DispatchRequest({} as any, "$object", "[]", undefined, Registry),
		).resolves.toBe('{"ok":true}');

		await expect(
			DispatchRequest({} as any, "$undefined", "[]", undefined, Registry),
		).resolves.toBe("null");

		await expect(
			DispatchRequest({} as any, "$null", "[]", undefined, Registry),
		).resolves.toBe("null");
	});

	it("propagates a real mapped notification failure through the default registry", async () => {
		await expect(
			CreateReverse(
				{
					getProxy: () => ({
						$onColorThemeChange: async () => {
							throw new Error("theme mirror failed");
						},
					}),
				},

				{ ExtHostTheming: { sid: "ExtHostTheming" } },
			).Notification(
				"$acceptActiveColorTheme",

				JSON.stringify({ kind: 2 }),
			),
		).rejects.toMatchObject({
			Status: gRPCStatus.Internal,

			message:
				"Cocoon:Reverse:Failed:$acceptActiveColorTheme:theme mirror failed",
		});
	});
});

/**
 * # Cocoon/Test/Relay/Function/ShowTextDocumentResolver.ts: test body proving `CreateRelay` maps showTextDocument replies to the ext-host editor id.
 *
 * @module Test/Relay/Function/ShowTextDocumentResolver
 */

import { expect, vi } from "vitest";

import EncodeResponse from "../../../Source/Protocol/Relay/Function/Codec/EncodeResponse.js";

import Frame from "../../../Source/Protocol/Relay/Function/Codec/Frame.js";

import MountainRoute from "../Value/MountainRoute.js";

import SetEnvironment from "./SetEnvironment.js";

/** Register a resolver for a URI reply and assert a `{success:false}` reply resolves undefined. */
export default async (): Promise<void> => {
	const MountReply = (Value: unknown) => {
		vi.doMock("node:http2", () => ({
			connect: () => {
				return {
					close: () => {},

					destroy: () => {},

					on: () => {},

					request: () => {
						const Listeners: Record<
							string,
							(Value?: any) => void
						> = {};

						return {
							end: () => {
								queueMicrotask(() => {
									Listeners["response"]?.({
										"content-type": "application/grpc",
									});

									Listeners["data"]?.(
										Frame(
											EncodeResponse(
												1,

												Buffer.from(
													JSON.stringify(Value),

													"utf8",
												),
											),
										),
									);

									Listeners["trailers"]?.({
										"grpc-status": "0",
									});

									Listeners["end"]?.();
								});
							},

							on: (
								Event: string,

								Listener: (Value?: any) => void,
							) => {
								Listeners[Event] = Listener;
							},
						};
					},
				};
			},
		}));
	};

	SetEnvironment("LAND_MOUNTAIN_GRPC", undefined);

	SetEnvironment("MOUNTAIN_GRPC_PORT", undefined);

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	SetEnvironment("LandRoute", undefined);

	SetEnvironment("MOUNTAIN_ENABLE_TLS", undefined);

	MountReply({ uri: "file:///a" });

	vi.resetModules();

	const { default: RegisterShowTextDocumentResolver } = await import(
		"../../../Source/Protocol/Relay/Function/Capture/RegisterShowTextDocumentResolver.js"
	);

	const { default: CreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	RegisterShowTextDocumentResolver(async (URI: string) =>
		URI === "file:///a" ? "land-editor-7" : undefined,
	);

	expect(
		await CreateRelay({ Timeout: 1000 })(
			"ExtHostRPC/MainThreadTextEditorsShape",

			"$tryShowTextDocument",

			["file:///a", {}],

			MountainRoute,
		),
	).toBe("land-editor-7");

	vi.doUnmock("node:http2");

	MountReply({ success: false });

	vi.resetModules();

	const { default: CreateRelayWithoutResolver } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	expect(
		await CreateRelayWithoutResolver({ Timeout: 1000 })(
			"ExtHostRPC/MainThreadTextEditorsShape",

			"$tryShowTextDocument",

			["file:///a", {}],

			MountainRoute,
		),
	).toBeUndefined();
};

/**
 * # Cocoon/Test/Relay/Function/BridgePolicy.ts: test body proving a Bridge policy connects over loopback with the session token.
 *
 * @module Test/Relay/Function/BridgePolicy
 */

import { expect, vi } from "vitest";

import EncodeResponse from "../../../Source/Protocol/Relay/Function/Codec/EncodeResponse.js";

import Frame from "../../../Source/Protocol/Relay/Function/Codec/Frame.js";

import MountainRoute from "../Value/MountainRoute.js";

import SetEnvironment from "./SetEnvironment.js";

/** Assert R24 opens `http://127.0.0.1:50051` with `x-vine-auth-token` and resolves the reply. */
export default async (): Promise<void> => {
	const Captured: any = {};

	vi.doMock("node:http2", () => ({
		connect: (URL: string) => {
			Captured.URL = URL;

			return {
				close: () => {},

				destroy: () => {},

				on: () => {},

				request: (Headers: Record<string, string>) => {
					Captured.Headers = Headers;

					const Listeners: Record<string, (Value?: any) => void> =
						{};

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
												'{"bridge":true}',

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

						on: (Event: string, Listener: (Value: any) => void) => {
							Listeners[Event] = Listener;
						},
					};
				},
			};
		},
	}));

	vi.resetModules();

	SetEnvironment("LandRoute", "R24");

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	SetEnvironment("LAND_MOUNTAIN_GRPC", undefined);

	SetEnvironment("MOUNTAIN_GRPC_PORT", undefined);

	SetEnvironment("MOUNTAIN_ENABLE_TLS", undefined);

	const { default: CreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	expect(
		await CreateRelay({ Timeout: 1000 })(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).toEqual({ bridge: true });

	expect(Captured.URL).toBe("http://127.0.0.1:50051");

	expect(Captured.Headers["x-vine-auth-token"]).toBe("session-secret");
};

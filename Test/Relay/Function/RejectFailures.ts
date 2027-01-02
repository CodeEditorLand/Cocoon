/**
 * # Cocoon/Test/Relay/Function/RejectFailures.ts: test body proving `CreateRelay` rejects explicit Mountain failures.
 *
 * @module Test/Relay/Function/RejectFailures
 */

import { expect, vi } from "vitest";

import EncodeResponse from "../../../Source/Protocol/Relay/Function/Codec/EncodeResponse.js";

import Frame from "../../../Source/Protocol/Relay/Function/Codec/Frame.js";

import MountainRoute from "../Value/MountainRoute.js";

import SetEnvironment from "./SetEnvironment.js";

/** Assert non-loopback, RPCError, grpc-status, connect-error and timeout refusals. */
export default async (): Promise<void> => {
	vi.resetModules();

	SetEnvironment("LAND_MOUNTAIN_GRPC", "127.0.0.1:50051");

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	SetEnvironment("LandRoute", undefined);

	SetEnvironment("MOUNTAIN_ENABLE_TLS", undefined);

	const LoadCreateRelay = async (): Promise<any> =>
		(
			await import(
				"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
			)
		).default;

	const Relay = await LoadCreateRelay();

	await expect(
		Relay({ Address: "10.0.0.5:50051" })(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Address:non_loopback:10.0.0.5");

	const Mount = (
		Mode: "error" | "status" | "connect" | "timeout",

		Handler?: (Stream: any) => void,
	) => {
		vi.doMock("node:http2", () => ({
			connect: () => {
				return {
					close: () => {},

					destroy: () => {},

					on: (Event: string, Listener: (Value: any) => void) => {
						if (Mode === "connect" && Event === "error") {
							queueMicrotask(() =>
								Listener(new Error("ECONNREFUSED")),
							);
						}
					},

					request: () => {
						const Stream: any = {
							Listeners: {} as Record<
								string,
								(Value: any) => void
							>,

							end: () => {
								Handler?.(Stream);
							},

							on: (
								Event: string,

								Listener: (Value: any) => void,
							) => {
								Stream.Listeners[Event] = Listener;
							},
						};

						return Stream;
					},
				};
			},
		}));
	};

	Mount("error", (Stream) => {
		queueMicrotask(() => {
			Stream.Listeners["data"]?.(
				Frame(
					EncodeResponse(1, Buffer.alloc(0), {
						Code: -32601,

						Message: "Method 'x' not found",
					}),
				),
			);

			Stream.Listeners["trailers"]?.({ "grpc-status": "0" });

			Stream.Listeners["end"]?.();
		});
	});

	vi.resetModules();

	await expect(
		(await LoadCreateRelay())({
			Timeout: 1000,
		})(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Remote:-32601:Method 'x' not found");

	vi.doUnmock("node:http2");

	Mount("status", (Stream) => {
		queueMicrotask(() => {
			Stream.Listeners["trailers"]?.({
				"grpc-message": "invalid%20session%20token",

				"grpc-status": "16",
			});

			Stream.Listeners["end"]?.();
		});
	});

	vi.resetModules();

	await expect(
		(await LoadCreateRelay())({
			Timeout: 1000,
		})(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Status:16:invalid session token");

	vi.doUnmock("node:http2");

	Mount("connect");

	vi.resetModules();

	await expect(
		(await LoadCreateRelay())({
			Timeout: 1000,
		})(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Connect:ECONNREFUSED");

	vi.doUnmock("node:http2");

	Mount("timeout");

	vi.resetModules();

	await expect(
		(await LoadCreateRelay())({
			Timeout: 20,
		})(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow(
		"Relay:Timeout:ExtHostRPC/MainThreadCommandsShape/$executeCommand:20ms",
	);
};

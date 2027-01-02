/**
 * # Cocoon/Test/Relay/Function/RemotePolicy.ts: test body proving a Remote policy requires TLS, CA and token and allows non-loopback.
 *
 * @module Test/Relay/Function/RemotePolicy
 */

import { expect, vi } from "vitest";

import EncodeResponse from "../../../Source/Protocol/Relay/Function/Codec/EncodeResponse.js";

import Frame from "../../../Source/Protocol/Relay/Function/Codec/Frame.js";

import MountainRoute from "../Value/MountainRoute.js";

import SetEnvironment from "./SetEnvironment.js";

/** Assert R12 policy refusals and the TLS connect with CA verification plus token. */
export default async (): Promise<void> => {
	const Connect = vi.fn();

	vi.doMock("node:http2", () => ({ connect: Connect }));

	vi.resetModules();

	SetEnvironment("LandRoute", "R12");

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	SetEnvironment("LAND_MOUNTAIN_GRPC", "10.0.0.5:50051");

	SetEnvironment("MOUNTAIN_ENABLE_TLS", undefined);

	SetEnvironment("MOUNTAIN_TLS_CA", undefined);

	const { default: CreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	await expect(
		CreateRelay()(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Policy:TLSRequired:R12");

	expect(Connect).not.toHaveBeenCalled();

	SetEnvironment("MOUNTAIN_ENABLE_TLS", "1");

	await expect(
		CreateRelay()(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Policy:CaMissing:R12");

	expect(Connect).not.toHaveBeenCalled();

	SetEnvironment("MOUNTAIN_TLS_CA", "/nonexistent/ca.pem");

	await expect(
		CreateRelay()(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Policy:CaUnreadable:/nonexistent/ca.pem");

	expect(Connect).not.toHaveBeenCalled();

	const Temp = await import("node:fs/promises");

	const OS = await import("node:os");

	const Path = await import("node:path");

	const Dir = await Temp.mkdtemp(
		Path.join(OS.tmpdir(), "cocoon-relay-ca-"),
	);

	const CaFile = Path.join(Dir, "ca.pem");

	await Temp.writeFile(CaFile, "-----BEGIN CERTIFICATE-----\n", "utf8");

	SetEnvironment("MOUNTAIN_TLS_CA", CaFile);

	SetEnvironment("VINE_AUTH_TOKEN", undefined);

	await expect(
		CreateRelay()(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Policy:Token:missing:R12");

	expect(Connect).not.toHaveBeenCalled();

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	const Options: any = {};

	vi.doMock("node:http2", () => ({
		connect: (URL: string, ConnectOptions: any) => {
			Options.URL = URL;

			Options.Connect = ConnectOptions;

			return {
				close: () => {},

				destroy: () => {},

				on: () => {},

				request: () => {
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
												'{"remote":true}',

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

	const { default: RemoteCreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	expect(
		await RemoteCreateRelay({ Timeout: 1000 })(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).toEqual({ remote: true });

	expect(Options.URL).toBe("https://10.0.0.5:50051");

	expect(Options.Connect.rejectUnauthorized).toBe(true);

	expect(Buffer.isBuffer(Options.Connect.ca)).toBe(true);

	await Temp.rm(Dir, { force: true, recursive: true });
};

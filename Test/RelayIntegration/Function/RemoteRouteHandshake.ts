/**
 * # Cocoon/Test/RelayIntegration/Function/RemoteRouteHandshake.ts: test body proving the Remote route R12 requires TLS, CA and token and completes a TLS handshake with the CA.
 *
 * @module Test/RelayIntegration/Function/RemoteRouteHandshake
 */

import { execFileSync } from "node:child_process";

import fs from "node:fs";

import os from "node:os";

import path from "node:path";

import { expect } from "vitest";

import AllowsPeer from "../../../Source/Configuration/Route/Function/AllowsPeer.js";

import LoopbackPolicy from "../../../Source/Configuration/Route/Value/LoopbackPolicy.js";

import RemotePolicy from "../../../Source/Configuration/Route/Value/RemotePolicy.js";

import CreateRelay from "../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js";

import ForwardRoute from "../Value/ForwardRoute.js";

import ClearEnvironment from "./ClearEnvironment.js";

import SetEnvironment from "./SetEnvironment.js";

import StartServer from "./StartServer.js";

/** Assert R12 TLS/CA/token refusals before connect, the TLS handshake with the CA and the policy non-loopback allowance. */
export default async (): Promise<void> => {
	ClearEnvironment();

	const Dir = fs.mkdtempSync(path.join(os.tmpdir(), "cocoon-relay-tls-"));

	const KeyPath = path.join(Dir, "server.key");

	const CertPath = path.join(Dir, "server.crt");

	execFileSync("openssl", [
		"req",

		"-x509",

		"-newkey",

		"rsa:2048",

		"-nodes",

		"-keyout",

		KeyPath,

		"-out",

		CertPath,

		"-days",

		"1",

		"-subj",

		"/CN=127.0.0.1",

		"-addext",

		"subjectAltName=IP:127.0.0.1",
	]);

	const Server = await StartServer("session-secret", {
		Cert: fs.readFileSync(CertPath),

		Key: fs.readFileSync(KeyPath),
	});

	try {
		SetEnvironment("LandRoute", "R12");

		SetEnvironment("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

		SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

		SetEnvironment("MOUNTAIN_ENABLE_TLS", undefined);

		SetEnvironment("MOUNTAIN_TLS_CA", undefined);

		const RawHook = CreateRelay({
			Timeout: 10000,
		});

		const Hook = (
			Surface: string,
			Method: string,
			Arguments: any[],
		): Promise<unknown> =>
			RawHook(Surface, Method, Arguments, ForwardRoute);

		await expect(
			Hook(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Policy:TLSRequired:R12");

		SetEnvironment("MOUNTAIN_ENABLE_TLS", "1");

		await expect(
			Hook(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Policy:CaMissing:R12");

		SetEnvironment("MOUNTAIN_TLS_CA", "/nonexistent/ca.pem");

		await expect(
			Hook(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Policy:CaUnreadable:/nonexistent/ca.pem");

		expect(Server.Requests).toHaveLength(0);

		SetEnvironment("MOUNTAIN_TLS_CA", CertPath);

		expect(
			await Hook(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				["remote.command"],
			),
		).toEqual({
			args: ["remote.command"],

			method: "executeCommand",

			path: "/Vine.CocoonService/ProcessMountainRequest",

			token: "session-secret",
		});

		expect(Server.Requests).toHaveLength(1);

		expect(AllowsPeer(RemotePolicy, "10.0.0.5")).toBe(true);

		expect(AllowsPeer(LoopbackPolicy, "10.0.0.5")).toBe(false);
	} finally {
		await Server.Close();

		fs.rmSync(Dir, { force: true, recursive: true });
	}
};

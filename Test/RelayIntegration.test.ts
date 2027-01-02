/**
 * # Cocoon/Test/RelayIntegration.test.ts: live HTTP/2 Relay handshake gate.
 *
 * @module Test/RelayIntegration
 *
 * ## Contract
 *
 * - `Loopback routes R3/R5/R33 handshake against a live HTTP/2 gRPC server`:
 *   starts a real `node:http2` server on `127.0.0.1`, sets `LandRoute` to R3,
 *   R5 (TauriChannel) and R33 (Headless) with their route dimensions, and calls
 *   `CreateRelay()` for `$executeCommand` and `$showOpenDialog`; asserts the
 *   server receives `POST /Vine.CocoonService/ProcessMountainRequest`,
 *   `content-type: application/grpc`, `te: trailers`, `x-vine-auth-token`, the
 *   mapped method and JSON arguments, and that the JSON result resolves. A
 *   wrong token gets `grpc-status: 16` and rejects `Relay:Status:16:...`; a
 *   missing token rejects `Relay:Policy:Token:missing:<route>` before any
 *   request reaches the server.
 * - `Bridge route R24 handshakes over loopback with token`: real server, R24
 *   refuses the explicit generated `AwaitRenderer` row `$executeCommand`
 *   (no renderer sink attached) with typed `NoRendererSink` before the
 *   transport, resolves an explicit Mountain route through the loopback
 *   transport, and non-loopback `192.168.1.9` rejects
 *   `Relay:Address:non_loopback` before any request.
 * - `Remote route R12 handshakes over TLS with CA and token`: generates a
 *   self-signed cert (SAN `IP:127.0.0.1`) with `openssl`, starts a real
 *   `http2.createSecureServer`, sets `MOUNTAIN_ENABLE_TLS=1` +
 *   `MOUNTAIN_TLS_CA` + token, and asserts the TLS handshake resolves; missing
 *   TLS, missing CA and unreadable CA reject before connect.
 * - `Relay executeCommand/provideHover/provideCompletionItems stay within
 *   latency budget`: R3 loopback forwards the three mapped methods and each
 *   completes under the per-call latency budget.
 * - `Disabled routes R1/R2/R4 refuse before socket`: with a live server
 *   running, R1/R2/R4 reject `Relay:Policy:Disabled:<route>` and the server
 *   sees zero requests.
 * - `R3 loopback forwards one Vine.CocoonService request and resolves the JSON
 *   result`: starts a real `node:http2` server on `127.0.0.1`, sets `LandRoute`
 *   to R3, `LAND_MOUNTAIN_GRPC` and `VINE_AUTH_TOKEN`, creates the Relay hook
 *   with an explicit loopback `Address`, and asserts one
 *   `/Vine.CocoonService/ProcessMountainRequest` request carrying the token
 *   resolves the JSON result before restoring the environment.
 * - `R1 refuses a disabled route before any socket opens`: sets `LandRoute` to
 *   R1 with an explicit hook `Address`/`Token` and asserts
 *   `Relay:Policy:Disabled:R1` rejects before any connect.
 * - `MUST` restore `process.env` after every test and close every server.
 *
 * ## Limits
 *
 * - The server is a minimal gRPC-over-HTTP/2 responder (framed
 *   `GenericRequest`/`GenericResponse`, no protobuf runtime), not Mountain.
 * - Remote TLS is exercised over `127.0.0.1` (policy still requires TLS + CA);
 *   non-loopback allowance is asserted at the policy layer.
 *
 * The test bodies, environment guard, live server and route fixture live in
 * `Test/RelayIntegration/`; this module is the thin Vitest router that
 * registers them.
 */

import { afterEach, describe, it } from "vitest";

import BridgeRouteHandshakeTest from "./RelayIntegration/Function/BridgeRouteHandshake.js";

import DisabledRouteBeforeSocketTest from "./RelayIntegration/Function/DisabledRouteBeforeSocket.js";

import DisabledRoutesTest from "./RelayIntegration/Function/DisabledRoutes.js";

import LoopbackForwardTest from "./RelayIntegration/Function/LoopbackForward.js";

import LoopbackRoutesHandshakeTest from "./RelayIntegration/Function/LoopbackRoutesHandshake.js";

import RelayLatencyBudgetTest from "./RelayIntegration/Function/RelayLatencyBudget.js";

import RemoteRouteHandshakeTest from "./RelayIntegration/Function/RemoteRouteHandshake.js";

import ResetEnvironment from "./RelayIntegration/Function/ResetEnvironment.js";

afterEach(ResetEnvironment);

describe("Relay live HTTP/2 handshake", () => {
	it(
		"Loopback routes R3/R5/R33 handshake against a live HTTP/2 gRPC server",

		LoopbackRoutesHandshakeTest,

		30000,
	);

	it(
		"Bridge route R24 handshakes over loopback with token",

		BridgeRouteHandshakeTest,

		30000,
	);

	it(
		"Remote route R12 handshakes over TLS with CA and token",

		RemoteRouteHandshakeTest,

		30000,
	);

	it(
		"Relay executeCommand/provideHover/provideCompletionItems stay within latency budget",

		RelayLatencyBudgetTest,

		30000,
	);

	it("Disabled routes R1/R2/R4 refuse before socket", DisabledRoutesTest);
});

describe("RelayIntegration live loopback handshake", () => {
	it(
		"R3 loopback forwards one Vine.CocoonService request and resolves the JSON result",

		LoopbackForwardTest,
	);

	it(
		"R1 refuses a disabled route before any socket opens",

		DisabledRouteBeforeSocketTest,
	);
});

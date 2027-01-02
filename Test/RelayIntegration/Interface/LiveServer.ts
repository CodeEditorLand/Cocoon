/**
 * # Cocoon/Test/RelayIntegration/Interface/LiveServer.ts: live loopback HTTP/2 server handle used by the Relay integration tests.
 *
 * @module Test/RelayIntegration/Interface/LiveServer
 */

import type Captured from "./Captured.js";

/** Live loopback HTTP/2 server exposing its port, captured requests and close hook. */
export default interface LiveServer {
	readonly Port: number;

	readonly Requests: Captured[];

	Close(): Promise<void>;
}

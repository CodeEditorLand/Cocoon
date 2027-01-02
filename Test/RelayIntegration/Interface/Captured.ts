/**
 * # Cocoon/Test/RelayIntegration/Interface/Captured.ts: one captured request observed by the live loopback HTTP/2 test server.
 *
 * @module Test/RelayIntegration/Interface/Captured
 */

import * as http2 from "node:http2";

/** One decoded request with the headers the server observed. */
export default interface Captured {
	readonly Headers: http2.IncomingHttpHeaders;

	readonly Method: string;

	readonly Args: any[];

	readonly Path: string;
}

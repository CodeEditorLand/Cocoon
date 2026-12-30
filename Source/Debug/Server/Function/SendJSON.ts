/**
 * # Cocoon/Source/Debug/Server/Function/SendJSON.ts: writes a JSON response.
 *
 * @module Cocoon/Debug/Server/Function/SendJSON
 */

import type * as HTTP from "node:http";

/** Writes one JSON response with status and content length. */
export default (
	OutgoingResponse: HTTP.ServerResponse,

	Status: number,

	Body: unknown,
): void => {

	const Text = JSON.stringify(Body);

	OutgoingResponse.statusCode = Status;

	OutgoingResponse.setHeader("content-type", "application/json");

	OutgoingResponse.setHeader(
		"content-length",

		Buffer.byteLength(Text).toString(),
	);

	OutgoingResponse.end(Text);
};

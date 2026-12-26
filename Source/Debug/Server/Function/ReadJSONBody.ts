/**
 * # Cocoon/Source/Debug/Server/Function/ReadJSONBody.ts: reads a JSON request body.
 *
 * @module Cocoon/Debug/Server/Function/ReadJSONBody
 */

import type * as HTTP from "node:http";

/** Reads and parses a JSON body; an empty or malformed body becomes `{}`. */
export default async (
	IncomingRequest: HTTP.IncomingMessage,
): Promise<unknown> => {

	const Chunks: Buffer[] = [];

	for await (const C of IncomingRequest) Chunks.push(C as Buffer);

	if (Chunks.length === 0) return {};

	try {
		return JSON.parse(Buffer.concat(Chunks).toString("utf8"));
	} catch {
		return {};
	}
};

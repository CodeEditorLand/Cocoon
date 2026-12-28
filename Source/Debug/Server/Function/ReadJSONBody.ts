/**
 * # Cocoon/Source/Debug/Server/Function/ReadJSONBody.ts: reads a JSON request body.
 *
 * @module Cocoon/Debug/Server/Function/ReadJSONBody
 */

import type * as HTTP from "node:http";

import { DecodeBoundaryJSON } from "@codeeditorland/common/Target/Function/Boundary.js";

/** Reads and parses a JSON body through the boundary runtime; an empty, malformed or rejected body becomes `{}`. */
export default async (
	IncomingRequest: HTTP.IncomingMessage,
): Promise<unknown> => {
	const Chunks: Buffer[] = [];

	for await (const C of IncomingRequest) Chunks.push(C as Buffer);

	if (Chunks.length === 0) return {};

	const Decoded = DecodeBoundaryJSON(
		Buffer.concat(Chunks).toString("utf8"),
	);

	return Decoded.Accept ? Decoded.Value : {};
};

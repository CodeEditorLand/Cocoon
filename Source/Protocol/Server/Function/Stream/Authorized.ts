/**
 * # Cocoon/Source/Protocol/Server/Function/Stream/Authorized.ts: constant-time comparison of the Vine auth token header.
 *
 * @module Protocol/Server/Function/Stream/Authorized
 */

import * as http2 from "node:http2";

import { ReadVineAuthToken } from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import RelayTokenHeader from "../../../Relay/Value/RelayTokenHeader.js";

/** Constant-time comparison of the Vine auth token header. */
export default (Headers: http2.IncomingHttpHeaders): boolean => {
	const Expected = ReadVineAuthToken()?.trim();

	if (!Expected) {
		return true;
	}

	const Raw = Headers[RelayTokenHeader];

	const Provided = Array.isArray(Raw) ? Raw[0] : Raw;

	if (typeof Provided !== "string" || Provided.length !== Expected.length) {
		return false;
	}

	let Difference = 0;

	for (let Index = 0; Index < Expected.length; Index += 1) {
		Difference |= Provided.charCodeAt(Index) ^ Expected.charCodeAt(Index);
	}

	return Difference === 0;
};

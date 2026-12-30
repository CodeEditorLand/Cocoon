/**
 * # Cocoon/Source/Protocol/Relay/Function/Address/Connection.ts: builds the HTTP/2 session URL and TLS options for the route policy.
 *
 * @module Protocol/Relay/Function/Address/Connection
 */

import fs from "node:fs";

import * as http2 from "node:http2";

import { ReadMountainTLSCertificateAuthority } from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import AllowsPeer from "../../../../Configuration/Route/Function/AllowsPeer.js";

import TLSEnabled from "../../../../Configuration/Route/Function/TLSEnabled.js";

import type RelayPolicy from "../../../../Configuration/Route/Interface/RelayPolicy.js";

import SplitAddress from "./SplitAddress.js";

/** Builds the HTTP/2 session URL and TLS options for the route policy. */
export default (
	Address: string,

	Policy: RelayPolicy,
): {

	URL: string;

	Options: http2.SecureClientSessionOptions | undefined;
} => {

	const { Host, Port } = SplitAddress(Address);

	if (!AllowsPeer(Policy, Host)) {
		throw new Error(`Relay:Address:non_loopback:${Host}`);
	}

	const Enabled = TLSEnabled();

	const Formatted = Host.includes(":") ? `[${Host}]` : Host;

	if (!Enabled) {
		return { Options: undefined, URL: `http://${Formatted}:${Port}` };
	}

	const CaPath = ReadMountainTLSCertificateAuthority()?.trim();

	let Ca: Buffer | undefined;

	if (CaPath) {
		try {
			Ca = fs.readFileSync(CaPath);
		} catch {
			throw new Error(`Relay:Policy:CaUnreadable:${CaPath}`);
		}
	}

	if (Policy.TLS === "Required" && !Ca) {
		throw new Error(
			`Relay:Policy:CaMissing:${Policy.Transport}:MOUNTAIN_TLS_CA`,
		);
	}

	return {
		Options: Ca
			? { ca: Ca, rejectUnauthorized: true }

			: { rejectUnauthorized: false },

		URL: `https://${Formatted}:${Port}`,
	};
};

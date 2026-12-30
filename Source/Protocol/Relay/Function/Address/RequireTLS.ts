/**
 * # Cocoon/Source/Protocol/Relay/Function/Address/RequireTLS.ts: refuses a required-TLS policy while TLS is disabled or a Remote CA is missing.
 *
 * @module Protocol/Relay/Function/Address/RequireTLS
 */

import fs from "node:fs";

import { ReadMountainTLSCertificateAuthority } from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import TLSEnabled from "../../../../Configuration/Route/Function/TLSEnabled.js";

import type RelayPolicy from "../../../../Configuration/Route/Interface/RelayPolicy.js";

import TLSEnv from "../../../../Configuration/Route/Value/TLSEnv.js";

/** Refuses a required-TLS policy while TLS is disabled or a Remote CA is missing. */
export default (Policy: RelayPolicy, Route: string): void => {

	if (Policy.TLS !== "Required") return;

	if (!TLSEnabled()) {
		throw new Error(
			`Relay:Policy:TLSRequired:${Route}:set ${TLSEnv} to enable it`,
		);
	}

	if (Policy.Transport === "Remote") {
		const CaPath = ReadMountainTLSCertificateAuthority()?.trim();

		if (!CaPath) {
			throw new Error(`Relay:Policy:CaMissing:${Route}:MOUNTAIN_TLS_CA`);
		}

		try {
			fs.accessSync(CaPath, fs.constants.R_OK);
		} catch {
			throw new Error(`Relay:Policy:CaUnreadable:${CaPath}`);
		}
	}
};

/**
 * # Cocoon/Source/Configuration/Route/Function/TLSEnabled.ts: whether TLS is enabled for Vine servers/clients.
 *
 * @module Configuration/Route/Function/TLSEnabled
 */

import TLSEnv from "../Value/TLSEnv.js";

import { ReadEnvironmentText } from "@codeeditorland/common/Generated/EnvironmentRegistry.js";

/** Whether `MOUNTAIN_ENABLE_TLS` enables TLS on Vine servers/clients. */
export default (): boolean => {

	return /^(1|true|yes|on)$/i.test(ReadEnvironmentText(TLSEnv)?.trim() ?? "");
};

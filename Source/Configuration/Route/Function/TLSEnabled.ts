/**
 * # Cocoon/Source/Configuration/Route/Function/TLSEnabled.ts: whether TLS is enabled for Vine servers/clients.
 *
 * @module Configuration/Route/Function/TLSEnabled
 *
 * ## Contract
 *
 * - `Fn() -> boolean`: `true` when `MOUNTAIN_ENABLE_TLS` (read through the
 *   environment registry) trims to `1`, `true`, `yes` or `on`
 *   (case-insensitive).
 *
 * ## Limits
 *
 * - Reads only the environment; it does not start a TLS listener or validate
 *   certificates.
 */

import { ReadEnvironmentText } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import TLSEnv from "../Value/TLSEnv.js";

/** Whether `MOUNTAIN_ENABLE_TLS` enables TLS on Vine servers/clients. */
export default (): boolean => {
	return /^(1|true|yes|on)$/i.test(ReadEnvironmentText(TLSEnv)?.trim() ?? "");
};

/**
 * # Cocoon/Source/Protocol/MainContext/Value/Generated.ts: MainContext inventory summary.
 *
 * @module Protocol/MainContext/Value/Generated
 */

import {
	DIGEST,
	MAIN_CONTEXT_COUNT,
	METHOD_COUNT,
	RELAY_COUNT,
	UPSTREAM_COUNT,
} from "../Inventory.js";

/** Summary of the derived `MainContext` inventory and generated protocol digest. */
export default {
	Digest: DIGEST,

	Methods: METHOD_COUNT,

	Relay: RELAY_COUNT,

	Shapes: MAIN_CONTEXT_COUNT,

	Upstream: UPSTREAM_COUNT,
} as const;

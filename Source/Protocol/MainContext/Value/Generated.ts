/**
 * # Cocoon/Source/Protocol/MainContext/Value/Generated.ts: Water Emit table summary.
 *
 * @module Protocol/MainContext/Value/Generated
 */

import {
	DIGEST,
	MAIN_CONTEXT_COUNT,
	METHOD_COUNT,
	RELAY_COUNT,
	UPSTREAM_COUNT,
} from "../../../../Configuration/Generated/MainContext.js";

/** Summary of the Water Emit generated `MainContext.ts` table. */
export default {
	Digest: DIGEST,

	Methods: METHOD_COUNT,

	Relay: RELAY_COUNT,

	Shapes: MAIN_CONTEXT_COUNT,

	Upstream: UPSTREAM_COUNT,
} as const;

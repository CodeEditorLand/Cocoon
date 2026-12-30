/**
 * # Cocoon/Source/Protocol/MainContext/Function/NewLedger.ts: creates an empty ledger.
 *
 * @module Protocol/MainContext/Function/NewLedger
 */

import type Ledger from "../Interface/Ledger.js";

/** Creates an empty ledger. */
export default (): Ledger => {

	return {
		Deferred: 0,

		Discard: 0,

		Native: 0,

		Reasons: {},

		Relay: 0,

		Surfaces: {},

		Upstream: 0,
	};
};

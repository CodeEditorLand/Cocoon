/**
 * # Cocoon/Source/Protocol/MainContext/Function/Snapshot.ts: plain JSON view of a ledger.
 *
 * @module Protocol/MainContext/Function/Snapshot
 */

import type Ledger from "../Interface/Ledger.js";

import Generated from "../Value/Generated.js";

/** Plain JSON view of a ledger for the debug server and gates. */
export default (Ledger: Ledger): Record<string, unknown> => {

	return {
		Deferred: Ledger.Deferred,

		Discard: Ledger.Discard,

		Generated: { ...Generated },

		Native: Ledger.Native,

		Reasons: { ...Ledger.Reasons },

		Relay: Ledger.Relay,

		Surfaces: { ...Ledger.Surfaces },

		Upstream: Ledger.Upstream,
	};
};

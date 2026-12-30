/**
 * # Cocoon/Source/Protocol/MainContext/Interface/Ledger.ts: in-memory call ledger.
 *
 * @module Protocol/MainContext/Interface/Ledger
 */

/** In-memory call ledger for the MainContext boundary. */
export default interface Ledger {

	Native: number;

	Relay: number;

	Upstream: number;

	Discard: number;

	/** Ext-host requests awaiting a stock renderer reply through the shared reply-routing owner. */
	Deferred: number;

	Surfaces: Record<
		string,

		{
			Native: number;

			Relay: number;

			Upstream: number;

			Discard: number;

			Deferred: number;
		}

	>;

	Reasons: Record<string, string>;
}

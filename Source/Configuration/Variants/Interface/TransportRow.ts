/**
 * # Cocoon/Source/Configuration/Variants/Interface/TransportRow.ts: one extension-host transport variant row.
 *
 * @module Variants/Interface/TransportRow
 */

/** One extension-host transport variant row derived from FeatureCore profile dimensions and BridgePolicy. */
export default interface TransportRow {
	readonly Name: string;

	readonly Supported: boolean;

	readonly Reason: string;
}

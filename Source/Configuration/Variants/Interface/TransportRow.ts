/**
 * # Cocoon/Source/Configuration/Variants/Interface/TransportRow.ts: one extension-host transport variant row.
 *
 * @module Variants/Interface/TransportRow
 */

/** One extension-host transport variant row. */
export default interface TransportRow {

	readonly Name: string;

	readonly Supported: boolean;

	readonly Reason: string;
}

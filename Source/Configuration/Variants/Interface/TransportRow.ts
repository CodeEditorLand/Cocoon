/**
 * # Cocoon/Source/Configuration/Variants/Interface/TransportRow.ts: one extension-host transport variant row.
 *
 * @module Configuration/Variants/Interface/TransportRow
 *
 * ## Contract
 *
 * - `TransportRow`: one derived transport variant row with `Name`,
 *   `Supported` and `Reason`.
 *
 * ## Limits
 *
 * - Type-only module: compiled JavaScript is `export {}`; it carries no
 *   runtime values.
 */

/** One extension-host transport variant row derived from FeatureCore profile dimensions and BridgePolicy. */
export default interface TransportRow {
	readonly Name: string;

	readonly Supported: boolean;

	readonly Reason: string;
}

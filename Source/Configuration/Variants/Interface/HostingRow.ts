/**
 * # Cocoon/Source/Configuration/Variants/Interface/HostingRow.ts: one extension-host hosting variant row.
 *
 * @module Variants/Interface/HostingRow
 */

/** One extension-host hosting variant row. */
export default interface HostingRow {

	readonly Name: string;

	readonly ExtensionHost: readonly string[];

	readonly Supported: boolean;

	readonly Reason: string;
}

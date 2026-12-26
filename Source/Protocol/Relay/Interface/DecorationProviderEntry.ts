/**
 * # Cocoon/Source/Protocol/Relay/Interface/DecorationProviderEntry.ts: one decoration provider registration tracked from the ext host.
 *
 * @module Protocol/Relay/Interface/DecorationProviderEntry
 */

/** One decoration provider registration tracked from the ext host. */
export default interface DecorationProviderEntry {

	readonly Handle: number;

	readonly Label: string;
}

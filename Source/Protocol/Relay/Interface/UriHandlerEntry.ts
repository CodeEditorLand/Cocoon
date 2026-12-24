/**
 * # Cocoon/Source/Protocol/Relay/Interface/UriHandlerEntry.ts: one URI handler registration tracked from the ext host.
 *
 * @module Protocol/Relay/Interface/UriHandlerEntry
 */

/** One URI handler registration tracked from the ext host. */
export default interface UriHandlerEntry {
	readonly Handle: number;

	readonly ExtensionId: string;

	readonly DisplayName: string;
}

/**
 * # Cocoon/Source/Protocol/Relay/Interface/URIHandlerEntry.ts: one URI handler registration tracked from the ext host.
 *
 * @module Protocol/Relay/Interface/URIHandlerEntry
 */

/** One URI handler registration tracked from the ext host. */
export default interface URIHandlerEntry {

	readonly Handle: number;

	readonly ExtensionID: string;

	readonly DisplayName: string;
}

/**
 * # Cocoon/Source/Protocol/Relay/Interface/TaskProviderEntry.ts: one task provider registration tracked from the ext host.
 *
 * @module Protocol/Relay/Interface/TaskProviderEntry
 */

/** One task provider registration tracked from the ext host. */
export default interface TaskProviderEntry {

	readonly Handle: number;

	readonly Type: string;
}

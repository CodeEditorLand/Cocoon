/**
 * # Cocoon/Source/Protocol/Relay/Interface/RelayOptions.ts: transport options for `CreateRelay`.
 *
 * @module Protocol/Relay/Interface/RelayOptions
 */

/** Transport options for `CreateRelay` (defaults read from the environment). */
export default interface RelayOptions {

	readonly Address?: string;

	readonly Token?: string;

	readonly Timeout?: number;
}

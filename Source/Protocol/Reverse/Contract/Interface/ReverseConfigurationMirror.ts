/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseConfigurationMirror.ts: ReverseConfigurationMirror.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseConfigurationMirror
 */

// =========================================================================
// Configuration state machine (configuration exit).
// =========================================================================

/**
 * Per-dispatcher configuration state mirror. State machine: Uninitialized ->
 * Initialized (`$initializeConfiguration`) -> ConfigurationChanged (each
 * accepted full snapshot); `Signature` suppresses duplicate senders.
 */

export default interface ReverseConfigurationMirror {

	/** Whether Reverse forwarded an initial `$initializeConfiguration`. */
	Initialized: boolean;

	/** Signature of the last accepted full `(configuration, change)` pair. */
	Signature: string | undefined;
}

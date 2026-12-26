/**
 * # Cocoon/Source/Protocol/Relay/Interface/LocalCallResult.ts: result of an intercepted `MainThread*` call that must not be forwarded.
 *
 * @module Protocol/Relay/Interface/LocalCallResult
 */

/** Result of an intercepted `MainThread*` call that must not be forwarded. */
export default interface LocalCallResult {

	readonly Handled: true;

	readonly Value: any;
}

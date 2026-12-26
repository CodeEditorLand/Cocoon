/**
 * # Cocoon/Source/Protocol/Server/Interface/MountainRequestCancellationToken.ts: per-request cancellation token handed to the reverse dispatcher.
 *
 * @module Protocol/Server/Interface/MountainRequestCancellationToken
 */

/**
 * Per-request cancellation token handed to the reverse dispatcher. It mirrors
 * the `CancellationToken` duck type the vanilla `RPCProtocol` accepts, and is
 * fired when `CancelOperation` names the request's identifier.
 */
export default interface MountainRequestCancellationToken {

	readonly isCancellationRequested: boolean;

	onCancellationRequested(Listener: () => void): { dispose(): void };
}

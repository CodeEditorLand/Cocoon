/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseCancellationToken.ts: ReverseCancellationToken.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseCancellationToken
 */

/**
 * Per-request cancellation token handed to the ext-host RPC calls made by one
 * reverse route. `Server` creates one per incoming Mountain request and fires
 * it when `CancelOperation` names that request; the route's proxy calls read
 * it through the `AsyncLocalStorage` scope installed by `DispatchRequest`.
 */

export default interface ReverseCancellationToken {

	readonly isCancellationRequested: boolean;

	onCancellationRequested(Listener: () => void): { dispose(): void };
}

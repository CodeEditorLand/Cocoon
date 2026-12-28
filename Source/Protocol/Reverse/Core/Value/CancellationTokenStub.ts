/**
 * # Cocoon/Source/Protocol/Reverse/Core/Value/CancellationTokenStub.ts: CancellationTokenStub.
 *
 * @module Protocol/Reverse/Core/Value/CancellationTokenStub
 */

import RequestCancellation from "../State/RequestCancellation.js";

/**
 * Cancellation token accepted by the vanilla `RPCProtocol`: its
 * `isCancellationRequested`/`onCancellationRequested` view resolves the
 * per-request token installed by `DispatchRequest`, so the ext-host-side
 * `RPCProtocol` recognizes it as a `CancellationToken`, upgrades it to a real
 * `CancellationTokenSource` token, and forwards `CancelOperation` as an RPC
 * cancel message for that call. Outside a request scope (notifications, tests
 * calling a route directly) it behaves like an uncancelled token.
 */

const CancellationTokenStub = Object.freeze({
	get isCancellationRequested(): boolean {
		return RequestCancellation.getStore()?.isCancellationRequested ?? false;
	},

	onCancellationRequested: (Listener: () => void) => {
		const Token = RequestCancellation.getStore();

		return Token
			? Token.onCancellationRequested(Listener)

			: { dispose: () => {} };
	},
});

export default CancellationTokenStub;

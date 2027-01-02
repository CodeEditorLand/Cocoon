/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Webview/Function/ResolveWebviewViewRoute.ts: ResolveWebviewViewRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Webview/Function/ResolveWebviewViewRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import HandleOf from "../../../../../Core/Identity/Function/HandleOf.js";
import ViewIDOf from "../../../../../Core/Identity/Function/ViewIDOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";
import NoteWebviewDisposed from "../../../../../Webview/Function/NoteWebviewDisposed.js";
import NoteWebviewResolved from "../../../../../Webview/Function/NoteWebviewResolved.js";

/** Builds the `webview.resolveView` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$resolveWebviewView",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "webview.resolveView";

			const Handle = HandleOf(Payload, Method);

			const ViewID = ViewIDOf(Payload, Method);

			const Title =
				typeof Payload?.title === "string" ? Payload.title : "";

			const StateValue = Payload?.state;

			const Views = ProxyOf(State, "ExtHostWebviewViews");

			await Views.$resolveWebviewView(
				Handle,

				ViewID,

				Title,

				StateValue,

				CancellationTokenStub,
			);

			NoteWebviewResolved(State, {
				Handle,

				Kind: "view",

				Position: 0,

				State: StateValue,

				Title,

				ViewID,
			});

			const Key = String(Handle);

			State.ResolvedViews.add(Key);

			if (State.PendingDispose.delete(Key)) {
				State.PendingVisibility.delete(Key);

				await Views.$disposeWebviewView(Handle);

				NoteWebviewDisposed(State, Handle, true);

				State.ResolvedViews.delete(Key);

				return undefined;
			}

			const PendingVisible = State.PendingVisibility.get(Key);

			if (PendingVisible !== undefined) {
				State.PendingVisibility.delete(Key);

				await Views.$onDidChangeWebviewViewVisibility(
					Handle,

					PendingVisible,
				);
			}

			return undefined;
		},

		Shape: "ExtHostWebviewViews",
	};
};

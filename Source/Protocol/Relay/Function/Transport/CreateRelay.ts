/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/CreateRelay.ts: creates the Relay hook for the generated reply disposition (Answer, RefuseNoRenderer, or ForwardMountain).
 *
 * @module Protocol/Relay/Function/Transport/CreateRelay
 */

import { ResolveOperationClass } from "@codeeditorland/common/Generated/DecisionPolicy/DecisionPolicy.js";

import { ReadVineAuthToken } from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import AllowsPeer from "../../../../Configuration/Route/Function/AllowsPeer.js";

import PolicyOf from "../../../../Configuration/Route/Function/PolicyOf.js";

import RouteFromEnv from "../../../../Configuration/Route/Function/RouteFromEnv.js";

import CreateNoRendererError from "../../../Reply/Function/CreateNoRendererError.js";

import ResolveCommandRoutePolicy from "../../../../Command/Function/ResolveCommandRoutePolicy.js";

import ResolveReplyDisposition from "../../../Reply/Function/ResolveReplyDisposition.js";

import ResolveReplyRoute from "../../../Reply/Function/ResolveSurfaceReplyRoute.js";

import type { ReplyRoute } from "../../../Reply/Interface/ReplyRoute.js";

import ReplyState from "../../../Reply/Value/ReplyState.js";

import type RelayOptions from "../../Interface/RelayOptions.js";

import type RelayHook from "../../Type/RelayHook.js";

import Connection from "../Address/Connection.js";

import RelayAddress from "../Address/RelayAddress.js";

import RequireTLS from "../Address/RequireTLS.js";

import SplitAddress from "../Address/SplitAddress.js";

import Shared from "../Flow/Shared.js";

import EncodeWebviewPostMessage from "../Method/EncodeWebviewPostMessage.js";

import RelayMethod from "../Method/RelayMethod.js";

import RelayParameters from "../Method/RelayParameters.js";

import InterceptMainThreadCall from "../Queue/InterceptMainThreadCall.js";

/**
 * Creates the Relay hook that forwards `MainThread*Shape` `Relay` calls to
 * Mountain's `Vine.CocoonService/ProcessMountainRequest` over loopback gRPC.
 *
 * Every call is submitted to the endpoint's shared flow controller
 * (`Protocol/Relay/Function/Flow`): at most `Limits.MaxInFlight` HTTP/2
 * streams are open at once, the rest wait in a bounded FIFO, and consecutive
 * decoration / diagnostics / SCM calls for the same provider fold into one
 * pending request. A burst of git decoration or SCM resource updates therefore
 * travels as a handful of streams instead of thousands, which is what kept
 * nghttp2 resetting the shared session with `NGHTTP2_ENHANCE_YOUR_CALM`.
 *
 * Timeout defaults resolve from the authored `Relay.Request`,
 * `Relay.ShowMessage` and `Relay.Activation` operation-class rows; a caller
 * `Options.Timeout` still overrides all three.
 */
export default (Options: RelayOptions = {}): RelayHook => {
	const Timeout =
		Options.Timeout ??
		ResolveOperationClass("Relay.Request").TimeoutMilliseconds;

	// `$showMessage` with actions waits for the user to click or dismiss a
	// notification; Mountain waits up to 300 s for that UI reply, so the
	// default 5 s RPC timeout would reject before the user can choose.
	const ShowMessageTimeout =
		Options.Timeout ??
		ResolveOperationClass("Relay.ShowMessage").TimeoutMilliseconds;

	// Extension activation-critical calls (memento hydration and the
	// fire-and-forget command activation trigger) run while the extension host
	// is synchronously loading an extension (for example TypeScript). A 5 s
	// timer fires while that work is still on the event loop and rejects a
	// response that already arrived, failing `vscode.typescript-language-features`
	// activation. Upstream has no 5 s main-thread timeout; give these calls a
	// generous budget so a busy extension host does not abort activation.
	const ActivationTimeout =
		Options.Timeout ??
		ResolveOperationClass("Relay.Activation").TimeoutMilliseconds;

	const ActivationMethods = new Set([
		"initializeExtensionStorage",

		"setValue",

		"registerExtensionStorageKeysToSync",

		"fireCommandActivationEvent",
	]);

	return (
		Surface: string,

		Method: string,

		Arguments: any[],

		ProvidedRoute?: ReplyRoute,
	) => {
		// Reply-routing policy: the explicit generated contract decides. The
		// source handler passes the route it already resolved; direct callers
		// still resolve it here from the same generated contract. The single
		// disposition owner decides between answering without Mountain,
		// refusing a stock-owned AwaitRenderer/RefuseNoRenderer row with no
		// renderer relay sink or on a generated no-sink route with a typed
		// NoRendererSink error, and forwarding only rows whose generated
		// MountainForward=true (Mountain-owned or explicit non-overlapping
		// Split).
		const Route = ProvidedRoute ?? ResolveReplyRoute(Surface, Method);

		const Disposition = ResolveReplyDisposition(Route);

		if (Disposition === "RefuseNoRenderer") {
			ReplyState.Ownership.NoRendererRefusals += 1;

			const Policy = ResolveCommandRoutePolicy(Surface, Method, Route);

			return Promise.reject(
				CreateNoRendererError(Surface, Method, Policy.Body),
			);
		}

		if (Disposition === "Answer") {
			ReplyState.Ownership.StockShortCircuitedCalls += 1;

			return Promise.resolve(undefined);
		}

		const Local = InterceptMainThreadCall(Surface, Method, Arguments);

		if (Local) return Local.Value;

		const Address = Options.Address ?? RelayAddress();

		const Token = Options.Token ?? ReadVineAuthToken()?.trim();

		const WireMethod = RelayMethod(Surface, Method);

		const MethodTimeout =
			WireMethod === "showMessage"
				? ShowMessageTimeout
				: ActivationMethods.has(WireMethod)
					? ActivationTimeout
					: Timeout;

		const Parameters =
			WireMethod === "webview.postMessage"
				? EncodeWebviewPostMessage(Arguments)
				: RelayParameters(Method, Arguments);

		let ConnectionInfo: ReturnType<typeof Connection>;

		try {
			const Record = RouteFromEnv();

			const Policy = PolicyOf(Record);

			if (Policy.Transport === "Disabled") {
				throw new Error(`Relay:Policy:Disabled:${Record.Route}`);
			}

			const { Host } = SplitAddress(Address);

			if (!AllowsPeer(Policy, Host)) {
				throw new Error(`Relay:Address:non_loopback:${Host}`);
			}

			if (Policy.RequireToken && !Token) {
				throw new Error(`Relay:Policy:Token:missing:${Record.Route}`);
			}

			RequireTLS(Policy, Record.Route);

			ConnectionInfo = Connection(Address, Policy);
		} catch (Failure: any) {
			return Promise.reject(
				Failure instanceof Error ? Failure : new Error(String(Failure)),
			);
		}

		ReplyState.Ownership.MountainForwardedCalls += 1;

		return Shared(ConnectionInfo.URL).Submit({
			Arguments: Array.isArray(Arguments) ? Arguments : [],

			Method,

			Options: ConnectionInfo.Options,

			ParamText: JSON.stringify(Parameters),

			Parameters,

			Surface,

			Timeout: MethodTimeout,

			Token,

			URL: ConnectionInfo.URL,

			WireMethod,
		});
	};
};

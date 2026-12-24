/**
 * # Cocoon/Source/Protocol/Reverse/Search/Function/SearchRequests.ts: SearchRequests.
 *
 * @module Protocol/Reverse/Search/Function/SearchRequests
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

/**
 * Builds the search-provider and tunnel reverse request routes.
 *
 * Mountain's `WorkspaceProvider::InvokeFileSearchProvider` /
 * `InvokeTextSearchProvider` send `search.provideFileSearchResults` /
 * `search.provideTextSearchResults` with `{ handle, session, query }`; the
 * vanilla `ExtHostSearch` methods stream matches back through the
 * `MainThreadSearchShape` relay (`$handleFileMatch`/`$handleTextMatch`), so the
 * route returns the completion stats only. `search.clearCache` maps to
 * `ExtHostSearch.$clearCache`; this VS Code build has no `$endFileSearch` /
 * `$endTextSearch` methods, so search lifetime ends when the `$provide*`
 * promise settles and cached sessions are cancelled through `$clearCache`.
 *
 * `tunnel.forwardPort` maps to `ExtHostTunnelService.$forwardPort`, letting
 * Mountain open a tunnel on demand for `env.asExternalUri` on a remote loopback
 * URI when an extension tunnel provider is registered.
 */

export default (): Record<string, ReverseRoute> => {
	const Routes: Record<string, ReverseRoute> = {};

	/** Extracts one named or positional payload field. */
	const FieldOf = (Payload: any, Name: string, Index: number): any => {
		if (
			Payload &&
			typeof Payload === "object" &&
			!Array.isArray(Payload) &&
			Payload[Name] !== undefined
		) {
			return Payload[Name];
		}

		if (Array.isArray(Payload)) return Payload[Index];

		return undefined;
	};

	/** Requires a finite numeric provider handle. */
	const SearchHandleOf = (Payload: any, Method: string): number => {
		const Raw = FieldOf(Payload, "handle", 0);

		const Handle = typeof Raw === "string" ? Number(Raw) : Raw;

		if (typeof Handle !== "number" || !Number.isFinite(Handle)) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingSearchHandle:${Method}`,
			);
		}

		return Handle;
	};

	/** Requires the session id the ext host echoes in result batches. */
	const SearchSessionOf = (
		Payload: any,

		Method: string,
	): number | string => {
		const Session = FieldOf(Payload, "session", 1);

		if (
			(typeof Session !== "number" || !Number.isFinite(Session)) &&
			(typeof Session !== "string" || Session.length === 0)
		) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingSearchSession:${Method}`,
			);
		}

		return Session;
	};

	/** Requires the raw query object the vanilla `reviveQuery` expects. */
	const SearchQueryOf = (Payload: any, Method: string): any => {
		const Query = FieldOf(Payload, "query", 2);

		if (!Query || typeof Query !== "object" || Array.isArray(Query)) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingSearchQuery:${Method}`,
			);
		}

		return Query;
	};

	const AddProvider = (
		Method: string,

		Alias: string,

		Proxy: string,
	): void => {
		const Route: ReverseRoute = {
			Kind: "Request",

			Proxy,

			Run: async (Payload: any, State: ReverseState) => {
				const Search = ProxyOf(State, "ExtHostSearch");

				const Handle = SearchHandleOf(Payload, Method);

				const Session = SearchSessionOf(Payload, Method);

				const Query = SearchQueryOf(Payload, Method);

				return Search[Proxy](
					Handle,

					Session,

					Query,

					CancellationTokenStub,
				);
			},

			Shape: "ExtHostSearch",
		};

		Routes[Method] = Route;

		Routes[Alias] = Route;
	};

	AddProvider(
		"search.provideFileSearchResults",

		"$provideFileSearchResults",

		"$provideFileSearchResults",
	);

	AddProvider(
		"search.provideTextSearchResults",

		"$provideTextSearchResults",

		"$provideTextSearchResults",
	);

	AddProvider(
		"search.provideAITextSearchResults",

		"$provideAITextSearchResults",

		"$provideAITextSearchResults",
	);

	// `$clearCache(cacheKey)` cancels a cached file-search session on the ext
	// host; no search operation is started.
	const ClearCache: ReverseRoute = {
		Kind: "Request",

		Proxy: "$clearCache",

		Run: async (Payload: any, State: ReverseState) => {
			const CacheKey = FieldOf(Payload, "cacheKey", 0);

			if (typeof CacheKey !== "string" || CacheKey.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingCacheKey:search.clearCache",
				);
			}

			const Search = ProxyOf(State, "ExtHostSearch");

			return Search.$clearCache(CacheKey);
		},

		Shape: "ExtHostSearch",
	};

	Routes["search.clearCache"] = ClearCache;

	Routes["$clearCache"] = ClearCache;

	// `$getAIName(handle)` answers the display name of an AI text-search
	// provider, or `undefined` when the handle is not an AI provider.
	const GetAIName: ReverseRoute = {
		Kind: "Request",

		Proxy: "$getAIName",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = SearchHandleOf(Payload, "search.getAIName");

			const Search = ProxyOf(State, "ExtHostSearch");

			return Search.$getAIName(Handle);
		},

		Shape: "ExtHostSearch",
	};

	Routes["search.getAIName"] = GetAIName;

	Routes["$getAIName"] = GetAIName;

	// `$enableExtensionHostSearch()` is the vanilla MainThreadSearch
	// handshake; acknowledge it for callers that mirror that call.
	const EnableSearch: ReverseRoute = {
		Kind: "Request",

		Proxy: "$enableExtensionHostSearch",

		Run: async (_Payload: any, State: ReverseState) => {
			const Search = ProxyOf(State, "ExtHostSearch");

			return Search.$enableExtensionHostSearch();
		},

		Shape: "ExtHostSearch",
	};

	Routes["search.enableExtensionHostSearch"] = EnableSearch;

	Routes["$enableExtensionHostSearch"] = EnableSearch;

	// `$forwardPort(tunnelOptions, tunnelCreationOptions)` asks the extension
	// tunnel provider to open (or reuse) a tunnel for the remote address. The
	// reply is the ext host's tunnel DTO (`{ remoteAddress, localAddress,
	// public, privacy, protocol }`), a provider error string, or `undefined`.
	const ForwardPort: ReverseRoute = {
		Kind: "Request",

		Proxy: "$forwardPort",

		Run: async (Payload: any, State: ReverseState) => {
			const TunnelOptions = FieldOf(Payload, "tunnelOptions", 0) ?? {};

			const CreationOptions = FieldOf(
				Payload,

				"tunnelCreationOptions",

				1,
			);

			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			return Tunnels.$forwardPort(TunnelOptions, CreationOptions);
		},

		Shape: "ExtHostTunnelService",
	};

	Routes["tunnel.forwardPort"] = ForwardPort;

	Routes["ExtHostTunnelService$forwardPort"] = ForwardPort;

	return Routes;
};

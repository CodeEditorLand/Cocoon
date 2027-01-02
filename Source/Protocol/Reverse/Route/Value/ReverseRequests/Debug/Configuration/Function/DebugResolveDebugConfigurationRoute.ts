/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Configuration/Function/DebugResolveDebugConfigurationRoute.ts: DebugResolveDebugConfigurationRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Configuration/Function/DebugResolveDebugConfigurationRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../../Core/Value/CancellationTokenStub.js";
import DebugHandleOf from "../../../../../../Debug/Function/DebugHandleOf.js";
import RequiredURIOf from "../../../../../../Documents/Function/RequiredURIOf.js";

/** Builds the `ExtHostDebug$resolveDebugConfiguration` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$resolveDebugConfiguration",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$resolveDebugConfiguration";

			let HandleRaw: any;

			let FolderRaw: any;

			let Configuration: any;

			if (Array.isArray(Payload)) {
				if (Payload.length >= 3) {
					HandleRaw = Payload[0];

					FolderRaw = Payload[1];

					Configuration = Payload[2];
				}
			} else if (Payload && typeof Payload === "object") {
				HandleRaw = Payload.configProviderHandle ?? Payload.handle;

				FolderRaw = Payload.folderUri ?? Payload.folder;

				Configuration =
					Payload.debugConfiguration ??
					Payload.configuration ??
					Payload.config;
			}

			const Handle = DebugHandleOf(HandleRaw, Method);

			const FolderURI =
				FolderRaw === undefined || FolderRaw === null
					? undefined
					: RequiredURIOf(FolderRaw, Method);

			return ProxyOf(
				State,

				"ExtHostDebugService",
			).$resolveDebugConfiguration(
				Handle,

				FolderURI,

				Configuration ?? {},

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	};
};

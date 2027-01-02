/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Provider/Function/FSAcceptProviderInfosRoute.ts: FSAcceptProviderInfosRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Provider/Function/FSAcceptProviderInfosRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import RequiredURIOf from "../../../../../../Documents/Function/RequiredURIOf.js";
import FSRecordOf from "../../../../../../FileSystem/FS/Function/FSRecordOf.js";

/** Builds the `fs.acceptProviderInfos` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$acceptProviderInfos",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = FSRecordOf(Payload);

			const URI = RequiredURIOf(
				Record.uri ?? Record.resource ?? Record,

				"fs.acceptProviderInfos",
			);

			const Capabilities = Object.prototype.hasOwnProperty.call(
				Record,

				"capabilities",
			)
				? Record.capabilities
				: null;

			return ProxyOf(
				State,

				"ExtHostFileSystemInfo",
			).$acceptProviderInfos(
				URI,

				Capabilities,
			);
		},

		Shape: "ExtHostFileSystemInfo",
	};
};

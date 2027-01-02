/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Watch/Function/FSUnwatchRoute.ts: FSUnwatchRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Watch/Function/FSUnwatchRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSSessionOf from "../../../../../../FileSystem/FS/Function/FSSessionOf.js";

/** Builds the `fs.unwatch` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$unwatch",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.unwatch";

			const Handle = FSHandleOf(Payload, Method);

			const Session = FSSessionOf(Payload, Method);

			return ProxyOf(State, "ExtHostFileSystem").$unwatch(
				Handle,

				Session,
			);
		},

		Shape: "ExtHostFileSystem",
	};
};

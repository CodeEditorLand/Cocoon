/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Read/Function/FSStatRoute.ts: FSStatRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Read/Function/FSStatRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSURIOf from "../../../../../../FileSystem/FS/Function/FSURIOf.js";

/** Builds the `fs.stat` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$stat",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.stat";

			const Handle = FSHandleOf(Payload, Method);

			const Resource = FSURIOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			return ProxyOf(State, "ExtHostFileSystem").$stat(Handle, Resource);
		},

		Shape: "ExtHostFileSystem",
	};
};

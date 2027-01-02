/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Read/Function/FSReadDirectoryRoute.ts: FSReadDirectoryRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Read/Function/FSReadDirectoryRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSURIOf from "../../../../../../FileSystem/FS/Function/FSURIOf.js";

/** Builds the `fs.readdir` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$readdir",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.readdir";

			const Handle = FSHandleOf(Payload, Method);

			const Resource = FSURIOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			return ProxyOf(State, "ExtHostFileSystem").$readdir(
				Handle,

				Resource,
			);
		},

		Shape: "ExtHostFileSystem",
	};
};

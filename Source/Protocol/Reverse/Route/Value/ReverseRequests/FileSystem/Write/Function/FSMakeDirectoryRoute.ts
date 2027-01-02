/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Write/Function/FSMakeDirectoryRoute.ts: FSMakeDirectoryRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Write/Function/FSMakeDirectoryRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSURIOf from "../../../../../../FileSystem/FS/Function/FSURIOf.js";

/** Builds the `fs.mkdir` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$mkdir",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.mkdir";

			const Handle = FSHandleOf(Payload, Method);

			const Resource = FSURIOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			return ProxyOf(State, "ExtHostFileSystem").$mkdir(Handle, Resource);
		},

		Shape: "ExtHostFileSystem",
	};
};

/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Write/Function/FSDeleteRoute.ts: FSDeleteRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Write/Function/FSDeleteRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSOptionsOf from "../../../../../../FileSystem/FS/Function/FSOptionsOf.js";
import FSURIOf from "../../../../../../FileSystem/FS/Function/FSURIOf.js";

/** Builds the `fs.delete` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$delete",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.delete";

			const Handle = FSHandleOf(Payload, Method);

			const Resource = FSURIOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const Options = FSOptionsOf(Payload);

			return ProxyOf(State, "ExtHostFileSystem").$delete(
				Handle,

				Resource,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	};
};

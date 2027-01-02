/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Write/Function/FSCopyRoute.ts: FSCopyRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Write/Function/FSCopyRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSOptionsOf from "../../../../../../FileSystem/FS/Function/FSOptionsOf.js";
import FSURIOf from "../../../../../../FileSystem/FS/Function/FSURIOf.js";

/** Builds the `fs.copy` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$copy",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.copy";

			const Handle = FSHandleOf(Payload, Method);

			const OldURI = FSURIOf(
				Payload,

				["oldUri", "source", "from"],

				Method,
			);

			const NewURI = FSURIOf(
				Payload,

				["newUri", "target", "to"],

				Method,
			);

			const Options = FSOptionsOf(Payload);

			return ProxyOf(State, "ExtHostFileSystem").$copy(
				Handle,

				OldURI,

				NewURI,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	};
};

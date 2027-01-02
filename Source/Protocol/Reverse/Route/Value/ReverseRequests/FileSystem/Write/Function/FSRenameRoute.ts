/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Write/Function/FSRenameRoute.ts: FSRenameRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Write/Function/FSRenameRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSOptionsOf from "../../../../../../FileSystem/FS/Function/FSOptionsOf.js";
import FSURIOf from "../../../../../../FileSystem/FS/Function/FSURIOf.js";

/** Builds the `fs.rename` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$rename",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.rename";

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

			return ProxyOf(State, "ExtHostFileSystem").$rename(
				Handle,

				OldURI,

				NewURI,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	};
};

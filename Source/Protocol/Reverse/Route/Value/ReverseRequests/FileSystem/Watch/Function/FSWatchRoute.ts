/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Watch/Function/FSWatchRoute.ts: FSWatchRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Watch/Function/FSWatchRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSOptionsOf from "../../../../../../FileSystem/FS/Function/FSOptionsOf.js";
import FSSessionOf from "../../../../../../FileSystem/FS/Function/FSSessionOf.js";
import FSURIOf from "../../../../../../FileSystem/FS/Function/FSURIOf.js";

/** Builds the `fs.watch` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$watch",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.watch";

			const Handle = FSHandleOf(Payload, Method);

			const Session = FSSessionOf(Payload, Method);

			const Resource = FSURIOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const Options = FSOptionsOf(Payload);

			return ProxyOf(State, "ExtHostFileSystem").$watch(
				Handle,

				Session,

				Resource,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	};
};

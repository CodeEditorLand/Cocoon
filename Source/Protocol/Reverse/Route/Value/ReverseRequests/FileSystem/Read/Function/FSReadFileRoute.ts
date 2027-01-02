/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Read/Function/FSReadFileRoute.ts: FSReadFileRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Read/Function/FSReadFileRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import EncodeBufferReply from "../../../../../../FileSystem/Buffer/Function/EncodeBufferReply.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSURIOf from "../../../../../../FileSystem/FS/Function/FSURIOf.js";

/** Builds the `fs.readFile` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$readFile",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.readFile";

			const Handle = FSHandleOf(Payload, Method);

			const Resource = FSURIOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			return EncodeBufferReply(
				await ProxyOf(State, "ExtHostFileSystem").$readFile(
					Handle,

					Resource,
				),
			);
		},

		Shape: "ExtHostFileSystem",
	};
};

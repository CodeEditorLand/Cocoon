/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Write/Function/FSWriteFileRoute.ts: FSWriteFileRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Write/Function/FSWriteFileRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DecodeBase64Bytes from "../../../../../../FileSystem/Buffer/Function/DecodeBase64Bytes.js";
import WrapVSBuffer from "../../../../../../FileSystem/Buffer/Function/WrapVSBuffer.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSOptionsOf from "../../../../../../FileSystem/FS/Function/FSOptionsOf.js";
import FSURIOf from "../../../../../../FileSystem/FS/Function/FSURIOf.js";

/** Builds the `fs.writeFile` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$writeFile",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.writeFile";

			const Handle = FSHandleOf(Payload, Method);

			const Resource = FSURIOf(
				Payload,

				["resource", "uri"],

				Method,
			);

			const Record = Array.isArray(Payload) ? undefined : Payload;

			const Content = await WrapVSBuffer(
				DecodeBase64Bytes(
					Record
						? (Record.content ?? Record.data)
						: Array.isArray(Payload)
							? Payload[2]
							: undefined,

					Method,
				),
			);

			const Options = FSOptionsOf(Payload);

			return ProxyOf(State, "ExtHostFileSystem").$writeFile(
				Handle,

				Resource,

				Content,

				Options,
			);
		},

		Shape: "ExtHostFileSystem",
	};
};

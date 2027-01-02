/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Handle/Function/FSReadRoute.ts: FSReadRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Handle/Function/FSReadRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import EncodeBufferReply from "../../../../../../FileSystem/Buffer/Function/EncodeBufferReply.js";
import FSFDOf from "../../../../../../FileSystem/FS/Function/FSFDOf.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSNumberFieldOf from "../../../../../../FileSystem/FS/Function/FSNumberFieldOf.js";

/** Builds the `fs.read` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$read",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.read";

			const Handle = FSHandleOf(Payload, Method);

			const Fd = FSFDOf(Payload, Method);

			const Position = FSNumberFieldOf(
				Payload,

				["pos", "position", "offset"],

				Method,

				false,
			);

			const Length = FSNumberFieldOf(
				Payload,

				["length", "size", "count"],

				Method,

				true,
			);

			return EncodeBufferReply(
				await ProxyOf(State, "ExtHostFileSystem").$read(
					Handle,

					Fd,

					Position,

					Length,
				),
			);
		},

		Shape: "ExtHostFileSystem",
	};
};

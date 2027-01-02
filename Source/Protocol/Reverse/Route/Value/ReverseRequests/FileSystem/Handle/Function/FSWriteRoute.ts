/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Handle/Function/FSWriteRoute.ts: FSWriteRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Handle/Function/FSWriteRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DecodeBase64Bytes from "../../../../../../FileSystem/Buffer/Function/DecodeBase64Bytes.js";
import WrapVSBuffer from "../../../../../../FileSystem/Buffer/Function/WrapVSBuffer.js";
import FSFDOf from "../../../../../../FileSystem/FS/Function/FSFDOf.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";
import FSNumberFieldOf from "../../../../../../FileSystem/FS/Function/FSNumberFieldOf.js";
import FSRecordOf from "../../../../../../FileSystem/FS/Function/FSRecordOf.js";

/** Builds the `fs.write` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$write",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.write";

			const Handle = FSHandleOf(Payload, Method);

			const Fd = FSFDOf(Payload, Method);

			const Position = FSNumberFieldOf(
				Payload,

				["pos", "position", "offset"],

				Method,

				false,
			);

			const Record = FSRecordOf(Payload);

			const Data = await WrapVSBuffer(
				DecodeBase64Bytes(
					Record.data ?? Record.content ?? Record.buffer,

					Method,
				),
			);

			return ProxyOf(State, "ExtHostFileSystem").$write(
				Handle,

				Fd,

				Position,

				Data,
			);
		},

		Shape: "ExtHostFileSystem",
	};
};

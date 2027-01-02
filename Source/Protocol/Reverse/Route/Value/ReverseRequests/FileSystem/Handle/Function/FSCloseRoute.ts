/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Handle/Function/FSCloseRoute.ts: FSCloseRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/FileSystem/Handle/Function/FSCloseRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FSFDOf from "../../../../../../FileSystem/FS/Function/FSFDOf.js";
import FSHandleOf from "../../../../../../FileSystem/FS/Function/FSHandleOf.js";

/** Builds the `fs.close` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$close",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "fs.close";

			const Handle = FSHandleOf(Payload, Method);

			const Fd = FSFDOf(Payload, Method);

			return ProxyOf(State, "ExtHostFileSystem").$close(Handle, Fd);
		},

		Shape: "ExtHostFileSystem",
	};
};

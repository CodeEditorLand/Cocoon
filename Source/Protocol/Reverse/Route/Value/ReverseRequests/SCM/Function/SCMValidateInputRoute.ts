/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/SCMValidateInputRoute.ts: SCMValidateInputRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/SCMValidateInputRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import SCMHandleOf from "../../../../../Core/Identity/Function/SCMHandleOf.js";

/** Builds the `scm.validateInput` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$validateInput",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = SCMHandleOf(Payload, "scm.validateInput");

			const Value =
				typeof Payload?.value === "string" ? Payload.value : "";

			const CursorPosition =
				typeof Payload?.cursorPosition === "number" &&
				Number.isFinite(Payload.cursorPosition)
					? Payload.cursorPosition
					: typeof Payload?.position === "number" &&
						  Number.isFinite(Payload.position)
						? Payload.position
						: 0;

			return ProxyOf(State, "ExtHostSCM").$validateInput(
				Handle,

				Value,

				CursorPosition,
			);
		},

		Shape: "ExtHostSCM",
	};
};

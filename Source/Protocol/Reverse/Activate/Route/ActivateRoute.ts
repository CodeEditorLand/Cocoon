/**
 * # Cocoon/Source/Protocol/Reverse/Activate/Route/ActivateRoute.ts: ActivateRoute.
 *
 * @module Protocol/Reverse/Activate/Route/ActivateRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import ActivateExtensionIDOf from "../Function/ActivateExtensionIDOf.js";

import ActivateReasonOf from "../Function/ActivateReasonOf.js";

const ActivateRoute: ReverseRoute = {
	Kind: "Request",

	Proxy: "$activate",

	Run: async (Payload: any, State: ReverseState) => {
		const ExtensionID = ActivateExtensionIDOf(Payload);

		const Reason = ActivateReasonOf(Payload, ExtensionID);

		const ExtensionService = ProxyOf(
			State,

			"ExtHostExtensionService",
		);

		return ExtensionService.$activate(ExtensionID, Reason);
	},

	Shape: "ExtHostExtensionService",
};

export default ActivateRoute;

/**
 * # Cocoon/Source/Protocol/Reverse/Search/Function/StartSearchRoute.ts: StartSearchRoute.
 *
 * @module Protocol/Reverse/Search/Function/StartSearchRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import StartSearchArgs from "./StartSearchArgs.js";

/** Builds one request route on `ExtHostAiSettingsSearch`. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$startSearch",

		Run: async (Payload: any, State: ReverseState) => {
			const Settings = ProxyOf(State, "ExtHostAiSettingsSearch");

			return Settings.$startSearch(...StartSearchArgs(Payload));
		},

		Shape: "ExtHostAiSettingsSearch",
	};
};

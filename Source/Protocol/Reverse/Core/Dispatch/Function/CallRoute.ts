/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/CallRoute.ts: CallRoute.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/CallRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "./ProxyOf.js";

/** Builds a route that calls one proxy method with `Build`'s arguments. */

export default (
	Kind: "Notification" | "Request",

	Shape: string,

	Proxy: string,

	Build: (Payload: any, State: ReverseState) => unknown[],): ReverseRoute => {
	return {
		Kind,

		Proxy,

		Run: async (Payload: any, State: ReverseState) => {
			const Target = ProxyOf(State, Shape);

			return Target[Proxy](...Build(Payload, State));
		},

		Shape,
	};
};

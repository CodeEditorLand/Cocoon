/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/ProxyOf.ts: ProxyOf.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/ProxyOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

/** Resolves one `ExtHostContext` shape through `RPC.getProxy`. */

export default (State: ReverseState, Shape: string): any => {
	const Identifier = State.ExtHostContext?.[Shape];

	if (!Identifier) {
		throw new GrpcError(
			GrpcStatus.Unavailable,

			`Cocoon:Reverse:Context:Missing:${Shape}`,
		);
	}

	return State.RPC.getProxy(Identifier);
};

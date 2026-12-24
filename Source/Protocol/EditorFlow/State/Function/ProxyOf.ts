/**
 * # Cocoon/Source/Protocol/EditorFlow/State/Function/ProxyOf.ts: ProxyOf.
 *
 * @module Protocol/EditorFlow/State/Function/ProxyOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import type ReverseState from "../../../Reverse/Contract/Interface/ReverseState.js";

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

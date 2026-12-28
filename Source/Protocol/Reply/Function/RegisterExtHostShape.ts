/**
 * # Cocoon/Source/Protocol/Reply/Function/RegisterExtHostShape.ts: maps MainContext RPC IDs to generated shape names.
 *
 * @module Protocol/Reply/Function/RegisterExtHostShape
 */

import ShapeOf from "../../MainContext/Function/ShapeOf.js";

import ReplyState from "../Value/ReplyState.js";

/** Records the stable rpcId -> shape map from the MainContext proxy identifiers. */
export default (MainContext: Readonly<Record<string, unknown>>): void => {
	ReplyState.ShapeByRPCID.clear();

	for (const [Name, Identifier] of Object.entries(MainContext)) {
		const NID = (
			Identifier as { readonly nid?: unknown } | undefined
		)?.nid;

		if (
			typeof NID === "number" &&
			Number.isInteger(NID) &&
			NID >= 0 &&
			NID <= 255
		) {
			ReplyState.ShapeByRPCID.set(NID, ShapeOf(Name));
		}
	}
};

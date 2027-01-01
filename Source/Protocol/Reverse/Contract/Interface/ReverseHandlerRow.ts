/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseHandlerRow.ts: ReverseHandlerRow.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseHandlerRow
 */

import type ReverseRoute from "./ReverseRoute.js";

import type ReverseRouteDescriptor from "./ReverseRouteDescriptor.js";

/** One hand handler route attached to its generated reverse-route descriptor row. */

export default interface ReverseHandlerRow {
	readonly Descriptor: ReverseRouteDescriptor;

	readonly Route: ReverseRoute;
}

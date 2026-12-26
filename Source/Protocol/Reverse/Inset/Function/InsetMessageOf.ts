/**
 * # Cocoon/Source/Protocol/Reverse/Inset/Function/InsetMessageOf.ts: InsetMessageOf.
 *
 * @module Protocol/Reverse/Inset/Function/InsetMessageOf
 */

import CallbackArgumentOf from "../../Workbench/Helper/Function/CallbackArgumentOf.js";

/** Reads the inset message argument (`[handle, message]` or `{ handle, message }`). */

export default (Payload: any): unknown => {

	return CallbackArgumentOf(Payload, 1, "message");
};

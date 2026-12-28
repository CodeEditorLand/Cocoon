/**
 * # Cocoon/Source/Protocol/MainContext/Function/IsUnmapped.ts: whether a Relay rejection means no route.
 *
 * @module Protocol/MainContext/Function/IsUnmapped
 */

import FailureMessage from "./FailureMessage.js";

/**
 * Whether a Relay rejection means Mountain has no route for the method
 * (`-32601`, `Unimplemented` or `Method ... not found`), so the call can
 * degrade to `undefined` instead of failing the extension host.
 */
export default (Failure: unknown): boolean => {

	const Message = FailureMessage(Failure);

	return (
		Message.includes("-32601") ||
		/unimplemented/i.test(Message) ||
		/method\b.*\bnot found/i.test(Message)
	);
};

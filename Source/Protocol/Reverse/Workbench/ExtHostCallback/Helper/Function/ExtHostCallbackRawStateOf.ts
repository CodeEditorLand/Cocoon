/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackRawStateOf.ts: ExtHostCallbackRawStateOf.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackRawStateOf
 */

/** Serializes the raw memento state text `$acceptValue` expects. */

export default (Value: any): string => {

	if (typeof Value === "string") {
		return Value;
	}

	if (Value === undefined || Value === null) {
		return "null";
	}

	try {
		const Text = JSON.stringify(Value);

		return Text === undefined ? String(Value) : Text;
	} catch {
		return String(Value);
	}
};

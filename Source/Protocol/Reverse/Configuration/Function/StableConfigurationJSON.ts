/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Function/StableConfigurationJSON.ts: StableConfigurationJSON.
 *
 * @module Protocol/Reverse/Configuration/Function/StableConfigurationJSON
 */

/** Canonical JSON text for configuration signatures (sorted object keys). */

const Fn = (Value: any): string => {

	if (Array.isArray(Value)) {
		return `[${Value.map(Fn).join(",")}]`;
	}

	if (Value && typeof Value === "object") {
		return `{${Object.keys(Value)
			.filter((Key) => Value[Key] !== undefined)
			.sort()
			.map((Key) => `${JSON.stringify(Key)}:${Fn(Value[Key])}`)
			.join(",")}}`;
	}

	const Text = JSON.stringify(Value);

	return Text === undefined ? "null" : Text;
};

export default Fn;

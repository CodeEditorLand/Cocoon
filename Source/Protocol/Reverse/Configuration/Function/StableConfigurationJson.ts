/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Function/StableConfigurationJson.ts: StableConfigurationJson.
 *
 * @module Protocol/Reverse/Configuration/Function/StableConfigurationJson
 */

/** Canonical JSON text for configuration signatures (sorted object keys). */

const Fn = (Value: any): string => {
	if (Array.isArray(Value)) {
		return `[${Value.map(Fn).join(",")}]`;
	}

	if (Value && typeof Value === "object") {
		const Keys = Object.keys(Value)
			.filter((Key) => Value[Key] !== undefined)
			.sort();

		return `{${Keys.map(
			(Key) =>
				`${JSON.stringify(Key)}:${Fn(Value[Key])}`,
		).join(",")}}`;
	}

	const Text = JSON.stringify(Value);

	return Text === undefined ? "null" : Text;
};

export default Fn;

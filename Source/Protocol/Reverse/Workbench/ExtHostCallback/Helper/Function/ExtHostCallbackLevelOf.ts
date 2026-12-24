/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackLevelOf.ts: ExtHostCallbackLevelOf.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackLevelOf
 */

import ExtHostCallbackTextOf from "./ExtHostCallbackTextOf.js";

/** Maps a telemetry level number or setting string to `TelemetryLevel`. */

export default (Value: any): number => {
	if (typeof Value === "number" && Number.isFinite(Value)) {
		return Math.max(0, Math.min(3, Math.trunc(Value)));
	}

	const Text = ExtHostCallbackTextOf(Value).toLowerCase();

	switch (Text) {
		case "crash":
			return 1;

		case "error":
			return 2;

		case "all":
		case "usage":
			return 3;

		case "off":
		case "none":
		default:
			return 0;
	}
};

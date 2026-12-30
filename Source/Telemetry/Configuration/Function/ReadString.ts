/**
 * # Cocoon/Source/Telemetry/Configuration/Function/ReadString.ts: environment string reader with a fallback.
 *
 * @module Telemetry/Configuration/Function/ReadString
 */

import { ReadEnvironmentText } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

/** Reads an environment string, falling back when unset or empty. */
export default (Key: string, Fallback: string): string => {

	const Value = ReadEnvironmentText(Key);

	return Value && Value.length > 0 ? Value : Fallback;
};

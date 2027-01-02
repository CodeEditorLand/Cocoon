/**
 * # Cocoon/Source/Telemetry/Configuration/Function/ReadConfiguration.ts: reads the OTLP telemetry configuration.
 *
 * @module Telemetry/Configuration/Function/ReadConfiguration
 */

import {
	ProductionAwarePolicy,
	ResolveTelemetryConfiguration,
} from "@codeeditorland/common/Target/Function/TelemetryConfiguration.js";

import type Configuration from "../Type/Configuration.js";

/** Reads the OTLP configuration from the current process environment. */
export default (): Configuration => {
	// Build-define fold: Rest's OXC define pass replaces the static
	// `process.env.NODE_ENV` dot access with the literal from BundlePlan, so
	// this read stays raw and the production decision is passed to the shared
	// Common parser.
	const Production = process.env.NODE_ENV === "production";

	const Resolved = ResolveTelemetryConfiguration(
		process.env,

		ProductionAwarePolicy,

		Production,
	);

	return { Emit: Resolved.Emit, Pipe: Resolved.Pipe };
};

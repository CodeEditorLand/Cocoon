/**
 * # Cocoon/Source/Telemetry/Configuration/Function/ReadConfiguration.ts: reads the OTLP telemetry configuration.
 *
 * @module Telemetry/Configuration/Function/ReadConfiguration
 */

import type Configuration from "../Type/Configuration.js";

import ReadBoolean from "./ReadBoolean.js";

import ReadString from "./ReadString.js";

/** Reads the OTLP configuration from the current process environment. */
export default (): Configuration => ({
	// `Capture=false` is the master telemetry kill switch shared with
	// Mountain / Sky / Build.sh; read per call so env changes are observed.
	Emit:
		ReadBoolean("Emit", true) &&
		ReadBoolean("Capture", true) &&
		// Build-define fold: Rest's OXC define pass replaces the static
		// `process.env.NODE_ENV` dot access with the literal from BundlePlan, so
		// this read stays raw until the define-pass owner offers a folded accessor.
		process.env.NODE_ENV !== "production",
	Pipe: ReadString("Pipe", "http://127.0.0.1:4318"),
});

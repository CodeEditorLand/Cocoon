/**
 * # Cocoon/Source/Telemetry/Configuration/Type/Configuration.ts: OTLP settings read from the environment.
 *
 * @module Telemetry/Configuration/Type/Configuration
 */

/** OTLP settings read from the environment. */
type Type = {

	readonly Pipe: string;

	readonly Emit: boolean;
};

export type { Type as default };

/**
 * # Cocoon/Source/Telemetry/PostHog/Event.ts: PostHog event shape, enrichment, and trace stamping.
 *
 * @module Telemetry/PostHog/Event
 *
 * ## Contract
 *
 * - `Create(Name, Properties?) -> Event`: returns `{ Name, Properties, Timestamp }` with an ISO timestamp.
 * - `Enrich(Properties) -> Properties`: returns caller properties overlaid with `$app`, `$app_version`, `$build_mode`, `$component`, `$lib`, `$tier`, `$node_version`, and `$trace_id` when set.
 * - `SetTraceIdentifier(Identifier) -> void`: sets the process-wide trace ID stamped by `Enrich`.
 * - Base properties MUST override caller-supplied keys of the same name (mechanism: later spread).
 *
 * ## Limits
 *
 * - Does not validate property names or types (`Record<string, unknown>`).
 * - Does not stamp `$span_id`; only `$trace_id` is added.
 * - Does not copy or freeze `Properties`; the caller's object is referenced until serialization.
 */

/** Arbitrary PostHog event properties. */
export type Properties = Record<string, unknown>;

/** One PostHog event with its name, timestamp and properties. */
export type Event = {
	/** Event name sent to PostHog. */
	readonly Name: string;

	/** ISO-8601 creation timestamp. */
	readonly Timestamp: string;

	/** Caller properties before enrichment. */
	readonly Properties: Properties;
};

/** Process and build identity stamped onto every event. */
const BaseProperties: Properties = {
	$app: "fiddee",

	$app_version: "0.0.1",

	$build_mode: "debug",

	$component: "cocoon",

	$lib: "cocoon-posthog-bridge",

	$tier: "cocoon",
};

/** Build an event with an ISO timestamp and the caller's properties. */
export const Create = (Name: string, Properties: Properties = {}): Event => ({
	Name,
	Properties,
	Timestamp: new Date().toISOString(),
});

/** Process-wide trace ID stamped by `Enrich`; set after `OTLPBridge` loads. */
let CurrentTraceIdentifier: string | undefined;

/** Set the trace ID that `Enrich` stamps as `$trace_id`. */
export const SetTraceIdentifier = (Identifier: string): void => {
	CurrentTraceIdentifier = Identifier;
};

/** Overlay base properties and `$trace_id` on caller properties. */
export const Enrich = (Properties: Properties): Properties => ({
	...Properties,
	...BaseProperties,
	$node_version: process.version,
	...(CurrentTraceIdentifier ? { $trace_id: CurrentTraceIdentifier } : {}),
});

/** Named event helpers exported together for default-import callers. */
export default { Create, Enrich, SetTraceIdentifier };

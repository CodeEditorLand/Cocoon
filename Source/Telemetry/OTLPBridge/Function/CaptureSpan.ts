/**
 * # Cocoon/Source/Telemetry/OTLPBridge/Function/CaptureSpan.ts: queues, batches and POSTs OTLP spans with bounded retry.
 *
 * @module Telemetry/OTLPBridge/Function/CaptureSpan
 *
 * ## Contract
 *
 * - Builds resource/scope/span payloads through the shared Common `OTLP` helper.
 * - Queueing, batching, retry, timeout, collector-disable and HTTP transport stay local to this bridge.
 */

import * as NodeHTTP from "node:http";
import * as NodeHTTPS from "node:https";

import { BuildInfoTelemetryAttributes } from "@codeeditorland/common/Generated/BuildInfo.js";
import { ResolveOperationClass } from "@codeeditorland/common/Generated/DecisionPolicy/DecisionPolicy.js";
import { ResolveTelemetryEvent } from "@codeeditorland/common/Generated/TelemetrySchema.js";
import {
	ScheduleTimeout,
	SystemClock,
	type Timer,
} from "@codeeditorland/common/Target/Function/Clock.js";

import {
	BuildOTLPPayload,
	NewSpanIdentifier,
	OtlpSpanStatus,
} from "@codeeditorland/common/Target/Function/OTLP.js";

import type SpanAttributes from "../Type/SpanAttributes.js";
import Configuration from "../Value/Configuration.js";
import State from "../Value/State.js";
import RandomHex from "./RandomHex.js";
import TraceIdentifier from "./TraceIdentifier.js";

/** One finished span waiting to be exported. */
interface PendingSpan {
	Attributes: SpanAttributes;

	EndNano: bigint;

	Name: string;

	StartNano: bigint;
}

/** Maximum number of spans kept while the collector is slow or retrying. */
const MAX_QUEUED_SPANS = 256;

/** Total attempts (initial + retries) for one batch before it is dropped. */
const MAX_ATTEMPTS = 4;

/** First retry delay; doubled per consecutive failure. */
const RETRY_BASE_MS = ResolveOperationClass(
	"Telemetry.RetryBase",
).RetryMilliseconds;

/** Ceiling for the exponential retry delay. */
const RETRY_CAP_MS =
	ResolveOperationClass("Telemetry.RetryCap").RetryMilliseconds;

let QueuedSpans: PendingSpan[] = [];

let InFlight = false;

let Attempts = 0;

let RetryTimer: Timer | undefined;

/** Build the OTLP/HTTP JSON body for one batch of spans. */
/** Build the OTLP/HTTP JSON body for one batch of spans through the shared Common payload helper. */
const BuildPayload = (Spans: PendingSpan[]): string => {
	const TraceIdentifierResolved = TraceIdentifier();

	const ResourceAttributes: ReadonlyArray<readonly [string, string]> = [
		["service.name", "land-editor-cocoon"],
		...BuildInfoTelemetryAttributes.map(
			({ key, value }) => [key, value] as const,
		),
		["land.tier", "cocoon"],
	];

	return JSON.stringify(
		BuildOTLPPayload({
			ResourceAttributes,

			ScopeName: "land.cocoon",

			ScopeVersion: "1.0.0",

			Spans: Spans.map((Span) => ({
				Attributes: Span.Attributes,

				EndNano: Span.EndNano,

				Name: Span.Name,

				SpanID: NewSpanIdentifier(RandomHex),

				StartNano: Span.StartNano,

				Status: OtlpSpanStatus(Span.Name.includes("error")),

				TraceID: TraceIdentifierResolved,
			})),
		}),
	);
};


/** Schedule one pump after `DelayMs`; later calls while a timer is pending keep it. */
const SchedulePump = (DelayMs: number): void => {
	if (RetryTimer !== undefined) return;

	RetryTimer = ScheduleTimeout(
		SystemClock,

		() => {
			RetryTimer = undefined;

			Pump();
		},

		DelayMs,
	);

	if (!RetryTimer.IsActive()) {
		RetryTimer = undefined;

		return;
	}

	// Never keep the extension-host process alive just for telemetry.
	RetryTimer.Unreference();
};

/** Requeue `Batch` and retry with backoff, or drop it once the attempt budget is spent. */
const FailBatch = (Batch: PendingSpan[]): void => {
	InFlight = false;

	Attempts += 1;

	if (Attempts < MAX_ATTEMPTS) {
		QueuedSpans = [...Batch, ...QueuedSpans].slice(-MAX_QUEUED_SPANS);

		SchedulePump(
			Math.min(RETRY_CAP_MS, RETRY_BASE_MS * 2 ** (Attempts - 1)),
		);

		return;
	}

	// Exhausted the budget for this batch: drop it but keep the exporter
	// usable for newer spans (a fresh cycle starts at the base delay).
	Attempts = 0;

	if (QueuedSpans.length > 0) SchedulePump(RETRY_BASE_MS);
};

/** Send one batch when no request is in flight and no retry is pending. */
const Pump = (): void => {
	if (InFlight || RetryTimer !== undefined || QueuedSpans.length === 0) {
		return;
	}

	// Build-define fold: the same static dot access the RecordSpan gate below
	// relies on; keep raw until the define-pass owner offers a folded accessor.
	if (process.env.NODE_ENV === "production") return;

	if (!State.OTLPAvailable) {
		QueuedSpans = [];

		return;
	}

	const Batch = QueuedSpans;

	QueuedSpans = [];

	InFlight = true;

	let Settled = false;

	/** Run the first settlement handler for this request only. */
	const Settle = (Handler: () => void): void => {
		if (Settled) return;

		Settled = true;

		Handler();
	};

	try {
		const Address = new URL(
			"v1/traces",

			Configuration.Pipe.endsWith("/")
				? Configuration.Pipe
				: `${Configuration.Pipe}/`,
		);

		const Payload = BuildPayload(Batch);

		const Request = (
			Address.protocol === "https:" ? NodeHTTPS : NodeHTTP
		).request(
			{
				headers: {
					"Content-Length": Buffer.byteLength(Payload),
					"Content-Type": "application/json",
				},
				hostname: Address.hostname,
				method: "POST",
				path: Address.pathname,
				port:
					Address.port || (Address.protocol === "https:" ? 443 : 80),
				timeout: 200,
			},

			(Response) => {
				const Status = Response.statusCode;

				Response.resume();

				Settle(() => {
					if (Status !== undefined && Status >= 200 && Status < 300) {
						InFlight = false;

						Attempts = 0;

						if (QueuedSpans.length > 0) Pump();

						return;
					}

					// 4xx other than 408/429 means the collector rejected the
					// payload itself: retrying cannot help, so disable export.
					if (
						Status !== undefined &&
						Status >= 400 &&
						Status < 500 &&
						Status !== 408 &&
						Status !== 429
					) {
						State.OTLPAvailable = false;

						QueuedSpans = [];

						InFlight = false;

						return;
					}

					// 5xx/408/429/undefined are transient: retry the batch.
					FailBatch(Batch);
				});
			},
		);

		Request.on("error", () => {
			Settle(() => FailBatch(Batch));
		});

		Request.on("timeout", () => {
			Request.destroy();
		});

		Request.write(Payload);

		Request.end();
	} catch {
		Settle(() => FailBatch(Batch));
	}
};

/**
 * Queue one finished span and flush immediately when the exporter is idle.
 * Spans queued while a request is in flight (or waiting for a retry) are
 * coalesced into one `resourceSpans` POST with multiple spans.
 */
export default (
	Name: string,

	StartNano: bigint,

	EndNano: bigint,

	Attributes: SpanAttributes = [],
): void => {
	// Build-time gate: Rest's OXC define fold (fed by Cocoon's
	// `BundlePlan` define file) replaces the static `process.env.NODE_ENV`
	// member with the literal `"production"` for prod, this comparison
	// becomes `"production" !== "production"` → `false` → early-return.
	// Every JSON.stringify / span payload below is then dead-coded in
	// prod. Keep this a dot access: a bracket read is not a static member
	// expression and the define pass cannot fold it.
	if (process.env.NODE_ENV === "production") return;

	if (!State.OTLPAvailable) return;

	// First-party `land:*` spans must resolve to a generated telemetry schema
	// row; unknown event names are refused. Non-`land:` names (`maincontext.*`
	// and other MainContext RPC diagnostics) are the external telemetry
	// boundary and keep their existing pass-through behavior.
	if (Name.startsWith("land:") && !ResolveTelemetryEvent(Name)) return;

	QueuedSpans.push({ Attributes, EndNano, Name, StartNano });

	if (QueuedSpans.length > MAX_QUEUED_SPANS) {
		QueuedSpans.splice(0, QueuedSpans.length - MAX_QUEUED_SPANS);
	}

	Pump();
};

/**
 * # Cocoon/Source/Telemetry/PostHog/Transport.ts: single-batch PostHog `/batch/` POST.
 *
 * @module Telemetry/PostHog/Transport
 *
 * ## Contract
 *
 * - `Transport(Host, Key, DistinctIdentifier, Batch) -> void` (default export): POSTs `{ api_key, batch }` to `<Host>/batch/` via `node:https` with a 5 s timeout.
 * - Each entry MUST carry `distinct_id`, `event`, `properties: Event.Enrich(...)`, and `timestamp`.
 * - `MUST NOT` throw: URL parse errors, request errors, timeouts, and non-2xx responses are dropped silently and the response body is resumed without inspection.
 * - An empty batch MUST return without starting a request.
 *
 * ## Limits
 *
 * - Does not retry, queue, or report status; supports only `https`, so an `http://` host fails silently.
 * - Does not await the request; no guarantee of delivery before process exit.
 * - Does not inspect response status or body.
 */

import * as NodeHTTPS from "node:https";

import Event, { type Event as QueuedEvent } from "./Event.js";

const RequestTimeoutMilliseconds = 5000;

/** POSTs one batch of events to `<Host>/batch/` and drops it on any failure. */
export default (
	Host: string,

	Key: string,

	DistinctIdentifier: string,

	Batch: ReadonlyArray<QueuedEvent>,
): void => {
	if (Batch.length === 0) return;

	const Payload = JSON.stringify({
		api_key: Key,
		batch: Batch.map((Entry) => ({
			distinct_id: DistinctIdentifier,
			event: Entry.Name,
			properties: Event.Enrich(Entry.Properties),
			timestamp: Entry.Timestamp,
		})),
	});

	try {
		const Address = new URL("/batch/", Host);

		const Request = NodeHTTPS.request(
			{
				headers: {
					"Content-Length": Buffer.byteLength(Payload),
					"Content-Type": "application/json",
				},
				hostname: Address.hostname,
				method: "POST",
				path: Address.pathname,
				port: Address.port || 443,
				timeout: RequestTimeoutMilliseconds,
			},

			(Response) => {
				Response.resume();
			},
		);

		Request.on("error", () => {});

		Request.on("timeout", () => {
			Request.destroy();
		});

		Request.write(Payload);

		Request.end();
	} catch {
		// URL parse or synchronous throw - drop the batch silently.
	}
};

/**
 * # Cocoon/Source/Protocol/Relay/Function/Flow/IsTransient: transport-level backpressure classification.
 *
 * @module Protocol/Relay/Function/Flow/IsTransient
 */

/**
 * Error-message fragments that mean the HTTP/2 transport reset the stream or
 * the shared session because of backpressure or connection churn rather than a
 * rejected request. An idempotent request may be replayed after backoff; a
 * non-idempotent one must surface the failure instead.
 */
const Markers = [
	"NGHTTP2_ENHANCE_YOUR_CALM",
	"NGHTTP2_REFUSED_STREAM",
	"NGHTTP2_GOAWAY",
	"NGHTTP2_NO_ERROR",
	"ERR_HTTP2_STREAM_ERROR",
	"Relay:Connect:",
];

/** Whether a Relay failure is transport backpressure an idempotent call may retry. */
export default (Failure: unknown): boolean => {
	const Message =
		Failure instanceof Error
			? Failure.message
			: String(Failure ?? "");

	return Markers.some((Marker) => Message.includes(Marker));
};

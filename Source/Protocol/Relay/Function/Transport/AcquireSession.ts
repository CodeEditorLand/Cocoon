/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/AcquireSession: persistent HTTP/2 relay session
 *
 * ## Contract
 *
 * - `Acquire(URL, Options) -> ClientHttp2Session`: reuses one HTTP/2 session per URL/TLS policy instead of opening a new connection for every extension-host frame or RPC.
 * - Evicts a session on `error`, `close` or `goaway`; the next call reconnects. Existing streams may finish after `goaway`, but no new stream is placed on it.
 * - `WatchSessionError(Session, Listener) -> () => void`: registers one pending request's fail-fast callback in the session's single `error` fan-out. The session owns exactly one EventEmitter `error` listener, so any number of concurrent requests never raises `MaxListenersExceededWarning`; the returned function removes only that watcher and is idempotent.
 *
 * ## Limits
 *
 * - Sessions live for the Cocoon process lifetime; callers must not close or destroy a shared session on a single request failure.
 * - Cache keys include the URL, `rejectUnauthorized` and the CA material so distinct TLS policies never share a session.
 * - Watchers are notified only for an `error` on the session; a stream that fails on its own still rejects through its own `error` event or the request timeout.
 */

import EncodeBytesBase64 from "@codeeditorland/common/Target/Function/EncodeBytesBase64.js";

import * as http2 from "node:http2";

type SessionErrorListener = (Failure: Error) => void;

const Sessions = new Map<string, http2.ClientHttp2Session>();

const SessionErrorWatchers = new WeakMap<
	http2.ClientHttp2Session,

	Set<SessionErrorListener>
>();

/**
 * Subscribe one pending request to the shared session's error fan-out.
 * Returns an idempotent unsubscribe function.
 */
export const WatchSessionError = (
	Session: http2.ClientHttp2Session,

	Listener: SessionErrorListener,
): (() => void) => {

	let Watchers = SessionErrorWatchers.get(Session);

	if (!Watchers) {
		Watchers = new Set<SessionErrorListener>();

		SessionErrorWatchers.set(Session, Watchers);
	}

	Watchers.add(Listener);

	return () => {
		Watchers?.delete(Listener);
	};
};

const KeyOf = (
	URL: string,

	Options: http2.SecureClientSessionOptions | undefined,
): string => {

	if (!Options) return URL;

	const Ca = Options.ca
		? (Array.isArray(Options.ca) ? Options.ca : [Options.ca])
				.map((Each) =>
					Buffer.isBuffer(Each)
						? EncodeBytesBase64(Each)
						: String(Each),
				)
				.join(",")

		: "";

	return `${URL}|${String(Options.rejectUnauthorized ?? "")}|${Ca}`;
};

/** Return the live session for this endpoint, connecting only when none is reusable. */
export default (
	URL: string,

	Options: http2.SecureClientSessionOptions | undefined,
): http2.ClientHttp2Session => {

	const Key = KeyOf(URL, Options);

	const Existing = Sessions.get(Key);

	if (Existing && !Existing.closed && !Existing.destroyed) return Existing;

	const Session = http2.connect(URL, Options);

	Sessions.set(Key, Session);

	const Evict = (): void => {
		if (Sessions.get(Key) === Session) Sessions.delete(Key);
	};

	Session.once?.("close", Evict);

	Session.once?.("goaway", Evict);

	// One permanent `error` listener per session. Pending requests subscribe
	// through `WatchSessionError` instead of each adding their own listener,
	// which tripped Node's MaxListenersExceededWarning once more than ten
	// concurrent RPCs shared the session.
	Session.on?.("error", (Failure: Error) => {
		Evict();

		const Watchers = SessionErrorWatchers.get(Session);

		SessionErrorWatchers.delete(Session);

		if (Watchers) {
			for (const Listener of [...Watchers]) {
				try {
					Listener(Failure);
				} catch {}
			}
		}

		try {
			Session.destroy?.();
		} catch {}
	});

	return Session;
};

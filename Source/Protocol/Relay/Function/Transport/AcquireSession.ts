/**
 * # Cocoon/Source/Protocol/Relay/Function/Transport/AcquireSession: persistent HTTP/2 relay session
 *
 * ## Contract
 *
 * - `Acquire(URL, Options) -> ClientHttp2Session`: reuses one HTTP/2 session per URL/TLS policy instead of opening a new connection for every extension-host frame or RPC.
 * - Evicts a session on `error`, `close` or `goaway`; the next call reconnects. Existing streams may finish after `goaway`, but no new stream is placed on it.
 *
 * ## Limits
 *
 * - Sessions live for the Cocoon process lifetime; callers must not close or destroy a shared session on a single request failure.
 * - Cache keys include the URL, `rejectUnauthorized` and the CA material so distinct TLS policies never share a session.
 */

import * as http2 from "node:http2";

const Sessions = new Map<string, http2.ClientHttp2Session>();

const KeyOf = (
	URL: string,

	Options: http2.SecureClientSessionOptions | undefined,
): string => {

	if (!Options) return URL;

	const Ca = Options.ca
		? (Array.isArray(Options.ca) ? Options.ca : [Options.ca])
				.map((Each) =>
					Buffer.isBuffer(Each)
						? Each.toString("base64")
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

	Session.once?.("error", () => {
		Evict();

		try {
			Session.destroy?.();
		} catch {}
	});

	return Session;
};

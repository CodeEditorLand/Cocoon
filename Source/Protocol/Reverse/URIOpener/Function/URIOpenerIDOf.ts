/**
 * # Cocoon/Source/Protocol/Reverse/URIOpener/Function/URIOpenerIDOf.ts: URIOpenerIDOf.
 *
 * @module Protocol/Reverse/URIOpener/Function/URIOpenerIDOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

// ===== End workbench callbacks: tree-view/comment/diff/data-channel/profile/custom-editor/LF routes =====

// ===== URI openers ($canOpenUri / opener open requests) (append-only) =====
//
// Contract (verified against the compiled
// `Element/Rest/Target/Microsoft/VSCode/out/vs/workbench/api/common/extHostUriOpener.js`):
// - `ExtHostUriOpeners.$canOpenUri(id, uriComponents, token)` looks up the
//   registered opener by id, revives `uriComponents` with `URI.revive`, awaits
//   `opener.canOpenExternalUri(uri, token)` and returns either a numeric
//   `ExternalUriOpenerPriority` or `{ priority, targetUri }`. Unknown ids and
//   opener exceptions reject; `uriComponents` is a `{ scheme, authority, path,
//   query, fragment }` record (strings are normalized with `NormalizeURI`).
// - `ExtHostUriOpeners.$openUri(id, context, token)` revives
//   `context.resolvedUri` and `context.sourceUri` and awaits
//   `opener.openExternalUri(resolvedUri, { sourceUri, viewColumn }, token)`.
// - Requests `ExtHostUriOpeners$canOpenUri`, `$canOpenUri`,
//   `ExtHostUriOpeners$openUri` and `$openUri` are the Mountain-callable
//   aliases. Mountain `NativeHost/OpenExternal` sends the request form so a
//   failed opener call rejects back to the caller instead of being swallowed;
//   the reverse-audit note above that `NativeHost/OpenExternal` sends
//   `url:openExternal` is superseded by this section: it now sends
//   `ExtHostUriOpeners$canOpenUri` first and then the `ExtHostUriOpeners$openUri`
//   request. The `url:openExternal` notification route above stays unchanged
//   for older senders.
// - State machine: `Registered` (opener entry written to
//   `Feature.MainThread.Services.UriOpeners` with `state: "Registered"`) ->
//   `CandidateListed` (Mountain lists the scheme's openers and records the
//   attempt in `Feature.MainThread.Services.UriOpenAttempts`) ->
//   `CanOpenEvaluated` (`$canOpenUri` results ranked by priority: None=0,
//   Option=1, Default=2, Preferred=3) -> `Opened` (`$openUri` succeeded or the
//   opener's `targetUri` was opened) or `OpenFailed`.
// - Limits: a missing opener id or URI rejects with `InvalidArgument`; Mountain
//   has no quick-pick prompt for several equal `Default` openers, so the first
//   candidate in registration order wins; a `$canOpenUri` failure excludes that
//   opener and the OS default opener remains the fallback.

export default (Payload: any, Method: string): string => {

	const Raw = Array.isArray(Payload)

		? Payload[0]
		: (Payload?.id ?? Payload?.openerId ?? Payload?.openerID);

	const ID =
		typeof Raw === "string"
			? Raw
			: Raw !== undefined && Raw !== null
				? String(Raw)

				: "";

	if (!ID) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingOpenerId:${Method}`,
		);
	}

	return ID;
};

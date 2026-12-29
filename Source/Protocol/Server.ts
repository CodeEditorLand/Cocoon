/**
 * # Cocoon/Source/Protocol/Server.ts: Vine gRPC server for Mountain -> Cocoon calls.
 *
 * @module Protocol/Server
 *
 * ## Contract
 *
 * - `Start() -> http2.Http2Server`: starts a cleartext HTTP/2 (`node:http2`)
 *   server bound to `127.0.0.1:${COCOON_GRPC_PORT || 50052}` so Mountain's Vine
 *   client can connect to sidecar `cocoon-main`. Calling `Start()` while a
 *   server is already active returns the active server.
 * - `Stop() -> Promise<void>`: destroys every open session and closes the
 *   active server; resolves once the server has closed (or immediately when no
 *   server is active).
 * - Implements the `Vine.CocoonService` paths Mountain calls:
 *   - `/Vine.CocoonService/ProcessMountainRequest`: unary `GenericRequest` ->
 *     `GenericResponse`; calls `HandleMountainRequest(Method, Parameters,
 *     Token)` with the per-request cancellation token and encodes its returned
 *     JSON string into `GenericResponse.Result`.
 *   - `/Vine.CocoonService/SendMountainNotification`: unary
 *     `GenericNotification` -> `Empty`; calls
 *     `HandleMountainNotification(Method, Parameters)`.
 *   - `/Vine.CocoonService/CancelOperation`: unary `CancelOperationRequest` ->
 *     `Empty`; cancels the matching in-flight request handler (the unary
 *     `ProcessMountainRequest` or channel envelope) with `grpc-status 1`
 *     (CANCELED) when that request identifier is still pending, otherwise
 *     acknowledged as a no-op.
 *   - `/Vine.CocoonService/OpenChannelFromMountain`: bidirectional `Envelope`
 *     stream; dispatches embedded requests/notifications through the same
 *     exported handler boundaries and replies with response envelopes carrying
 *     the request identifier and channel id.
 *   - Any other path answers `grpc-status 12` (UNIMPLEMENTED).
 * - `MUST` validate the `x-vine-auth-token` metadata header against
 *   `VINE_AUTH_TOKEN` and answer trailers-only `grpc-status 16`
 *   (UNAUTHENTICATED) when it does not match (constant-time compare).
 * - `HandleMountainRequest`/`HandleMountainNotification` are exported handler
 *   boundaries; defaults throw explicit `gRPCError`s (`NOT_FOUND` /
 *   `UNIMPLEMENTED`) so unknown methods never hang. `SetMountainHandlers`
 *   replaces them. `Main.ts` installs handlers once per ext-host connection:
 *   `extensionHostMessage` notifications forward raw bytes to the ext-host
 *   sink, while every other notification/request is dispatched through
 *   `Protocol/Reverse` once the RPC handshake captured `RPC` and
 *   `ExtHostContext` (unmapped methods answer
 *   `Cocoon:Reverse:UnmappedNotification/Request:<method>`); before the
 *   handshake the same handlers answer
 *   `Cocoon:Server:UnmappedNotification/Request:<method>`.
 * - `AttachExtHost(Sink)` registers the accepted ext-host connection's
 *   protocol as `{ Send(Bytes), OnData(Next) }`; `DetachExtHost` clears it and
 *   `SendToExtHost` writes one frame to it once `MarkExtHostReady` marked the
 *   RPC handshake complete. Frames sent before attach or before the ext host
 *   reaches RPC phase are queued in arrival order and flushed by
 *   `MarkExtHostReady`; `SendToExtHost` returns `false` only when the bounded
 *   pending queue is full.
 *   `DecodeExtensionHostMessage(Parameter)` parses the
 *   `extensionHostMessage` notification JSON (`{ data: number[] }`) into bytes.
 * - With a sink attached, every ext-host frame delivered to `OnData` is relayed
 *   to Mountain as a `Vine.MountainService/SendCocoonNotification` with method
 *   `extensionHostMessage` and parameter `{ data: number[] }` (the JSON shape
 *   Mountain relays to the renderer as `cocoon:extensionHostReply`), over the
 *   same loopback HTTP/2 + route-policy client pattern as `Protocol/Relay`
 *   (`RelayAddress`, `VINE_AUTH_TOKEN`, `RouteFromEnv`/`PolicyOf`/`AllowsPeer`
 *   /`TLSEnabled`); frames are serialized in arrival order and relay failures
 *   are logged without breaking the local `RunPort` path.
 * - Reuses `Protocol/Relay`'s `DecodeRequest`, `EncodeResponse`, `Frame`,
 *   `Unframe`, `RelayAddress` and `RelayTokenHeader`, and the one shared proto3
 *   codec + framing + gRPC status/error vocabulary in
 *   `@codeeditorland/wind/Target/Transport/Codec.js` for notifications,
 *   cancels, envelopes, `DrainFrames` and `DecodegRPCMessage`; no proto3
 *   varint/length-field helper is duplicated here.
 * - `MUST` answer every stream with gRPC trailers (`grpc-status`, encoded
 *   `grpc-message`); nothing is left hanging without a status.
 *
 * ## Limits
 *
 * - Cleartext HTTP/2 only; TLS termination is Mountain's responsibility.
 * - When `VINE_AUTH_TOKEN` is unset or empty, the token check is skipped (the
 *   loopback listener accepts any caller). When set, a missing or mismatched
 *   header is rejected with UNAUTHENTICATED.
 * - `CancelOperation` aborts the Cocoon-side handler wait (the gRPC caller
 *   receives CANCELED) and fires the request's cancellation token; the
 *   vanilla `RPCProtocol` sends a cancel message for any ext-host proxy call
 *   that received that token in final argument position. A handler that does
 *   not pass the token to its proxy calls (notifications, or a token in a
 *   non-final position) keeps its already-issued call running until it settles
 *   or the ext host exits.
 * - Does not validate request parameters beyond framing/decoding; JSON
 *   interpretation belongs to the handler boundary.
 * - The ext-host reply relay sends one unary notification per frame over a
 *   fresh HTTP/2 session (serialized in arrival order) and does not retry;
 *   consecutive raw-relayed SCM state updates for one target fold into one
 *   bounded merged notification (`CoalesceSCMFrame`) with folded-request reply
 *   fan-out, and overflow is refused explicitly. Failures are logged and never
 *   block the local ext-host connection.
 *
 * The implementation lives in `Protocol/Server/`; this module is the
 * compatibility barrel re-exporting the types, interfaces, values and
 * functions.
 */

export { default as gRPCError } from "./Server/Value/gRPCError.js";

export { default as gRPCStatus } from "./Server/Value/gRPCStatus.js";

export { default as CocoonServicePath } from "./Server/Value/CocoonServicePath.js";

export { default as ProcessMountainRequestPath } from "./Server/Value/ProcessMountainRequestPath.js";

export { default as SendMountainNotificationPath } from "./Server/Value/SendMountainNotificationPath.js";

export { default as CancelOperationPath } from "./Server/Value/CancelOperationPath.js";

export { default as OpenChannelFromMountainPath } from "./Server/Value/OpenChannelFromMountainPath.js";

export { default as MountainNotificationPath } from "./Server/Value/MountainNotificationPath.js";

export { default as ExtensionHostMessageMethod } from "./Server/Value/ExtensionHostMessageMethod.js";

export type { default as MountainRequestCancellationToken } from "./Server/Interface/MountainRequestCancellationToken.js";

export type { default as MountainRequestHandler } from "./Server/Type/MountainRequestHandler.js";

export type { default as MountainNotificationHandler } from "./Server/Type/MountainNotificationHandler.js";

export { default as HandleMountainRequest } from "./Server/Function/Handler/HandleMountainRequest.js";

export { default as HandleMountainNotification } from "./Server/Function/Handler/HandleMountainNotification.js";

export { default as SetMountainHandlers } from "./Server/Function/Handler/SetMountainHandlers.js";

export type { default as ExtHostSink } from "./Server/Interface/ExtHostSink.js";

export { default as AttachExtHost } from "./Server/Function/ExtHost/AttachExtHost.js";

export { default as DetachExtHost } from "./Server/Function/ExtHost/DetachExtHost.js";

export { default as SendToExtHost } from "./Server/Function/ExtHost/SendToExtHost.js";

export { default as MarkExtHostReady } from "./Server/Function/ExtHost/MarkExtHostReady.js";

export { default as DecodeExtensionHostMessage } from "./Server/Function/ExtHost/DecodeExtensionHostMessage.js";

export { default as EncodeNotification } from "./Server/Function/Notification/EncodeNotification.js";

export { default as EncodeExtHostMessagePayload } from "./Server/Function/Notification/EncodeExtHostMessagePayload.js";

export {
	default as CoalesceSCMFrame,
	EnqueueExtHostFrame,
	FlushSCMRelayBatch,
	IsSCMFrame,
	PlanSCMFrame,
} from "./Server/Function/Notification/CoalesceSCMFrame.js";

export {
	ResetSCMRelayState,
	SCMRelayLimits,
	SCMRelaySnapshot,
} from "./Server/Value/SCMRelayState.js";

export type { default as DecodedNotification } from "./Server/Interface/DecodedNotification.js";

export type { default as DecodedCancelOperation } from "./Server/Interface/DecodedCancelOperation.js";

export type { default as DecodedEnvelope } from "./Server/Interface/DecodedEnvelope.js";

export { default as DecodeNotification } from "./Server/Function/Notification/DecodeNotification.js";

export { default as DecodeCancelOperation } from "./Server/Function/Notification/DecodeCancelOperation.js";

export { default as DecodeEnvelope } from "./Server/Function/Notification/DecodeEnvelope.js";

export { default as EncodeEnvelopeResponse } from "./Server/Function/Notification/EncodeEnvelopeResponse.js";

export { default as Start } from "./Server/Function/Lifecycle/Start.js";

export { default as Stop } from "./Server/Function/Lifecycle/Stop.js";

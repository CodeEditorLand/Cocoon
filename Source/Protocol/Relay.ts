/**
 * # Cocoon/Source/Protocol/Relay.ts: Mountain/Vine Relay transport boundary.
 *
 * @module Protocol/Relay
 *
 * ## Contract
 *
 * - `RelayAddress() -> string`: loopback `host:port` of Mountain's Vine gRPC
 *   server: `LAND_MOUNTAIN_GRPC` when set (full `host:port` or URL), else
 *   `MOUNTAIN_GRPC_HOST` (default `127.0.0.1`) + `MOUNTAIN_GRPC_PORT` (default
 *   `50051`, the value Mountain passes to the Cocoon child environment).
 * - Route policy comes from `Configuration/Route.ts` (the same route record and
 *   policy table as Vine `Configuration/Source/Route.rs`): `RouteFromEnv`,
 *   `PolicyOf`, `RoutePolicies`, `AllowsPeer`, `TLSEnabled`; `Relay` applies
 *   them before any socket (`RequireTLS` refuses a `TLS: "Required"` policy
 *   while `MOUNTAIN_ENABLE_TLS` is disabled and a `Remote` policy without a
 *   readable `MOUNTAIN_TLS_CA`).
 * - `RelayMethod(Surface, Method) -> string`: shape-aware wire method name for
 *   one `MainThread*Shape/$method` call. The generated
 *   `Generated/MainThreadProtocol.ts` `MainThreadMethodTable` maps
 *   `<Shape>/$<method>` to Mountain's canonical names: dialogs ->
 *   `UserInterface.Show*`; file
 *   system -> `fs.*` (and `MainThreadFileSystemShape/$unregisterProvider` ->
 *   `unregisterFileSystemProvider`); commands -> `executeCommand`/`registerCommand`/
 *   `unregisterCommand`/`getCommands`; terminal -> `$terminal:*`/`Terminal.*`;
 *   tree views -> `$tree:*`/`tree.*` (including
 *   `MainThreadTreeViewsShape/$resolveDropFileData` ->
 *   `$tree:resolveDropFileData`); webviews -> `$webview:*`/`webview.*`;
 *   SCM/QuickDiff -> `$scm:*`; status bar entries -> the stripped method name
 *   (`$setEntry` -> `setEntry`); output ->
 *   `output.*`; workspace -> `Workspace.*`/`saveAll`/`findFiles`/
 *   `findTextInFiles`; configuration -> `Configuration.Update`. Any other
 *   `MainThreadSCMShape`/`MainThreadQuickDiffShape` method gets `$scm:` +
 *   stripped name. An ambiguous stripped name (`show`, `dispose`, `reveal`,
 *   `register`, `close`, `update`, `clear`, `refresh`, `postMessage`,
 *   `setHtml`, `setOptions`, `setTitle`, `setMessage`, `setBadge`) falls back
 *   to `<Shape>.<name>` so Mountain can distinguish it; everything else strips
 *   the leading `$`.
 * - `RelayParameters(Method, Arguments) -> any`: normalizes the ext host's
 *   positional argument array into the object payload Mountain's
 *   `GenericRequest` atoms expect: `$readFile`/`$stat`/`$readdir`/`$mkdir`/
 *   `$delete` -> `{path, uri, options}`, `$writeFile` ->
 *   `{content, path, uri, options}`, `$rename`/`$copy` ->
 *   `{from, to, options}`, `$registerCommand` -> `{id}`,
 *   `$unregisterCommand` -> `{commandId, id}`, `$getCommands` -> `{}`,
 *   `$showMessage` -> `{severity, message, options, commands}`,
 *   `$showTextDocument`/`$tryShowTextDocument` ->
 *   `{uri, options, viewColumn, preserveFocus, position?, selection?, pinned?}`
 *   where `viewColumn` maps the ext-host 0-based `options.position` to
 *   Mountain's 1-based column (`-2` stays `Beside`, active/absent stays
 *   `null`), `$startFileSearch`/`$findFiles`
 *   -> `{include, folder, exclude, maxResults}`, `$startTextSearch`/
 *   `$findTextInFiles` -> `{pattern, folder, options}`, `$saveAll` ->
 *   `{includeUntitled}`. Dialog methods and unlisted methods keep the
 *   positional array (Mountain's dialog atoms read the first positional
 *   parameter; `$executeCommand` is handled in array form by its tile).
 * - `RegisterShowTextDocumentResolver(Resolver)` / `CreateRelay` reply mapping:
 *   a `showTextDocument` wire reply is turned into the ext-host editor id that
 *   `ExtHostEditors.showTextDocument` looks up (`land-editor-<n>`) by resolving
 *   (or attaching) the mirrored editor for the requested URI through the
 *   `Protocol/EditorFlow` resolver registered by `Protocol/Reverse`. State
 *   machine: `OpenRequested` (Mountain opened) -> `EditorShown` (URI reply) ->
 *   `EditorIDReturned` (local editor id). A null reply, `{success:false}` or an
 *   explicit error resolves `undefined` instead of a stale or foreign id.
 *   `EncodeWebviewPostMessage(Arguments) -> { handle, message, buffers }`
 *   base64-encodes the trailing `VSBuffer` arguments of
 *   `MainThreadWebviewsShape/$postMessage` so extension-to-webview binary
 *   payloads survive the JSON boundary; `CreateRelay` applies it when the wire
 *   method is `webview.postMessage`.
 *   `EncodeChatBuffers(Argument) -> JSON-safe tree` base64-encodes every
 *   `VSBuffer`/`Uint8Array` (`{ buffer: "<base64>" }`) inside the ext-host
 *   `SerializableObjectWithBuffers` of `$tryStartChatRequest` (messages) and
 *   `$reportResponsePart` (chunks), so `LanguageModelDataPart` bytes survive
 *   the JSON/gRPC boundary to Mountain and back to Cocoon's `Reverse` revival
 *   routes (`ExtHostChatProvider$startChatRequest`/`$acceptResponsePart`).
 * - `DecodeDropFileData(Value, VSBufferClass?) -> Promise<unknown>`: revives a
 *   `$tree:resolveDropFileData` (and the two language-feature file-data
 *   resolvers `resolvePasteFileData` / `resolveDocumentOnDropFileData`, whose
 *   extHost callbacks read `.buffer` off the reply) JSON reply (`{ buffer: base64 }`, `{ data:
 *   base64 }`, a bare base64 string, or a byte array) into the workbench's
 *   `VSBuffer` class loaded from the same Rest output module
 *   (`vs/base/common/buffer.js`) the ext-host `RPCProtocol` imports. The
 *   `CreateRelay` hook applies it to that method's result so the RPC reply is
 *   serialized as `ReplyOKVSBuffer` and the ext host's
 *   `$resolveDropFileData(...).buffer` is a real `Uint8Array`. `null`/absent
 *   data stays unchanged; an undecodable non-empty value or an unavailable
 *   `VSBuffer` class rejects with an explicit `Relay:DropFileData:*` error
 *   instead of returning the raw JSON value.
 * - `EncodeRequest`/`EncodeResponse`/`DecodeResponse`: thin `Buffer`-typed
 *   wrappers over the one shared proto3 codec in
 *   `@codeeditorland/wind/Target/Transport/Codec.js` (`GenericRequest {
 *   RequestIdentifier, Method, Parameter }` and `GenericResponse {
 *   RequestIdentifier, Result, error { Code, Message, Data } }`, wire types
 *   0/2 only; no generated protobuf runtime). `DecodegRPCMessage` comes from
 *   the same codec.
 * - `Frame(Bytes) -> Buffer` / `Unframe(Bytes) -> Buffer | undefined`: gRPC
 *   length-prefixed framing (5-byte header, uncompressed flag 0) over the
 *   shared codec's `Frame`/`UnframeWithFlag`.
 * - `CreateRelay(Options?) -> RelayHook`: returns the hook passed to
 *   `RegisterMainContext`; each `Relay` call takes the source-resolved
 *   generated ownership route when supplied (and otherwise resolves it from
 *   the same contract) and resolves the route policy from the
 *   environment first: `Disabled` rejects `Relay:Policy:Disabled:<route>`;
 *   a disallowed host rejects `Relay:Address:non_loopback:<host>`; a missing
 *   token rejects `Relay:Policy:Token:missing:<route>`; a required TLS route
 *   with TLS disabled rejects `Relay:Policy:TLSRequired:<route>`; a `Remote`
 *   route without a readable `MOUNTAIN_TLS_CA` rejects
 *   `Relay:Policy:CaMissing:<route>` / `Relay:Policy:CaUnreadable:<path>`.
 *   Then it opens an HTTP/2 session to `http://<RelayAddress()>` (or
 *   `https://` when `MOUNTAIN_ENABLE_TLS` is truthy), POSTs
 *   `/Vine.CocoonService/ProcessMountainRequest` with
 *   `content-type: application/grpc`, `te: trailers` and the per-session
 *   `x-vine-auth-token` metadata from `VINE_AUTH_TOKEN`, and resolves the JSON
 *   `Result` bytes. A Mountain error frame (`RPCError`), a non-zero
 *   `grpc-status` trailer, a connect error or a timeout rejects with an explicit
 *   `Relay:<kind>:<detail>` error; nothing answers a silent success.
 *   The default timeout is 5 s, except `$showMessage` which uses 300 s (the
 *   same wait Mountain gives its UI reply) so an action click or dismissal
 *   completes instead of rejecting; an explicit `Options.Timeout` overrides
 *   both.
 * - `MUST` connect only to addresses allowed by the route policy; non-loopback
 *   is refused before any socket on `Loopback`/`Bridge`/`Disabled` routes.
 * - Ext-host provider and UI state captured before forwarding:
 *   `MainThreadDecorationsShape` registrations/unregistrations are recorded in
 *   `DecorationProviderEntries()`; `MainThreadUrlsShape` registrations in
 *   `URIHandlerEntries()`; `MainThreadTaskShape` task provider registrations
 *   (`registerTaskProvider` / `unregisterTaskProvider`) in
 *   `TaskProviderEntries()`; `MainThreadQuickOpenShape` calls (`show`, `setItems`,
 *   `setError`, `input`, `createOrUpdate`, `dispose`) are answered locally and
 *   queued for Sky (`WaitForQuickInputEvents`, `ResolveQuickInputShow`,
 *   `ResolveQuickInputInput`) instead of being forwarded to Mountain. Malformed
 *   quick-input calls (non-finite instance, missing options/error, non-array
 *   items, non-object update) reject with explicit `Relay:QuickInput:*` errors
 *   instead of queueing placeholder values; the ext-host cancellation token on
 *   `$show` / `$input` resolves the pending promise as dismissed when the
 *   ext host cancels the request;
 *   `MainThreadTestingShape` controller/profile/diff events are queued for Sky
 *   (`WaitForTestEvents`). Generated `MainContext` surfaces are accepted both
 *   with and without the `Shape` suffix so runtime proxy keys
 *   (`MainThreadQuickOpen`) and generated names (`MainThreadQuickOpenShape`)
 *   both match.
 * - `ResetRelayState()` clears every process-wide capture owned by this
 *   module: decoration/URI/task provider registrations, queued quick-input and
 *   testing events, pending quick-input waiters and pending one-shot
 *   `$show`/`$input` promises (resolved as dismissed). `Main.ts` calls it when
 *   a new extension-host protocol session starts so a Cocoon restart or
 *   reconnect never reuses stale provider handles or pending promises from
 *   the previous session. The quick-input and testing event queues are bounded
 *   at `MaxQueuedEvents`: once full, the oldest queued event is dropped so a
 *   consumer that stops polling cannot grow memory without bound.
 *   `Bootstrap/Cocoon/Port` also calls it when a port closes (handshake
 *   timeout, transport loss or session cleanup), so a graceful session close
 *   releases the same capture before the next session.
 *
 * ## Limits
 *
 * - Mountain's `ProcessMountainRequest` lane resolves an explicit `Routes`
 *   table (file-system, commands, secrets, workspace, window/dialogs,
 *   provider boundaries and more) and otherwise falls back to Track's
 *   `EffectClaims` router; a method neither path knows receives Mountain's
 *   explicit `-32601` error frame and rejects here, which `Protocol/MainContext`
 *   records as a `Passthrough` reason and turns into `undefined` instead of
 *   failing the extension host. Routes without a normalization row
 *   (`applyEdit`, `getSecret`, ...) receive the positional array and are left
 *   to Mountain's explicit atoms/Track fallback until their payload shape is
 *   unambiguous.
 * - The five generated `MainThreadLegacyWireRows` keys
 *   `MainThreadOutputServiceShape/$show`,
 *   `MainThreadQuickOpenShape/$showInputBox`,
 *   `MainThreadTerminalServiceShape/$resize`,
 *   `MainThreadTextEditorsShape/$showTextDocument` and
 *   `MainThreadWorkspaceShape/$saveAs` are legacy/upstream-only spellings:
 *   the Rest protocol facts (`Store::Contract::Proxy`/`Store::Contract::Schema`
 *   rows in `Target/Knowledge.redb`) do not declare them and the compiled
 *   ext-host protocol has no such methods, so they stay
 *   as explicit legacy rows unresolved against `MainContext` (reported by
 *   `Maintain/Test/RelayTable.rs`) while their wire values keep mapping to
 *   existing Mountain routes
 *   (`output.show`, `UserInterface.ShowInputBox`, `Terminal.Resize`,
 *   `showTextDocument`, `Workspace.SaveAs`).
 * - Quick-open calls answered locally never reach Mountain; a Sky client that
 *   never calls the `quickInput.poll` reverse route leaves pending `$show` /
 *   `$input` promises unresolved until their 120 s timeout resolves them as
 *   cancelled. Pending quick-input promises and event queues are process-wide
 *   in `Protocol/Relay`; `Protocol/Reverse` keeps a per-dispatcher
 *   `ReverseState.QuickInput` mirror of sessions and resolved requests.
 *   Provider registrations and other MainThread calls follow the shared
 *   ownership policy (`Protocol/Ownership/SurfaceDescriptorOwnership.ts` over the generated SurfaceDescriptor projection):
 *   `StockRenderer` methods (language-feature registrations/unregister,
 *   diagnostics change/clear, decoration register/unregister/onDidChange)
 *   return resolved `undefined` without forwarding to Mountain; `Mountain`
 *   and `Split` methods keep forwarding. A stock-owned `AwaitRenderer` or
 *   `RefuseNoRenderer` reply row is refused with a typed `NoRendererSink`
 *   error when no renderer relay sink is attached or the generated route/preset
 *   policy row (`Family=NoRendererSink`) marks the route; no-sink routes never
 *   forward renderer-reply rows to Mountain.
 * - `ResetRelayState()` cancels pending `$show`/`$input` promises with
 *   `undefined` and wakes long-poll waiters with empty arrays; it does not
 *   notify the ext host or Mountain. It is called when a new protocol session
 *   starts and when `Protocol/Port` closes a port; the listener/process
 *   `Cleanup` on SIGINT/SIGTERM does not call it because the process exits and
 *   discards the state.
 * - The inbound bidirectional `OpenChannelFromMountain` stream is implemented
 *   by `Protocol/Server` (`HandleOpenChannel`); this outbound Relay hook still
 *   uses unary `ProcessMountainRequest` calls only and does not open the
 *   generated `ExtHostRPC` service channel.
 * - TLS uses `MOUNTAIN_TLS_CA` when set; without a CA on an `Optional` TLS
 *   loopback route certificates are accepted without verification
 *   (`rejectUnauthorized: false`); a `Remote` route always requires a readable
 *   CA.
 * - If the Rest output cannot be resolved or the `VSBuffer` class cannot be
 *   imported, `$tree:resolveDropFileData` rejects with
 *   `Relay:DropFileData:VSBufferUnavailable` instead of resolving a raw JSON
 *   value.
 *
 * The implementation lives in `Protocol/Relay/`; this module is the
 * compatibility barrel re-exporting the types, interfaces, values and
 * functions.
 */

export type { default as RelayHook } from "./Relay/Type/RelayHook.js";

export type { default as ShowTextDocumentResolver } from "./Relay/Type/ShowTextDocumentResolver.js";

export type { default as RelayOptions } from "./Relay/Interface/RelayOptions.js";

export { default as RelayPath } from "./Relay/Value/RelayPath.js";

export { default as RelayTokenHeader } from "./Relay/Value/RelayTokenHeader.js";

export { default as RegisterShowTextDocumentResolver } from "./Relay/Function/Capture/RegisterShowTextDocumentResolver.js";

export { default as RelayAddress } from "./Relay/Function/Address/RelayAddress.js";

export { default as RelayMethod } from "./Relay/Function/Method/RelayMethod.js";

export { default as RelayParameters } from "./Relay/Function/Method/RelayParameters.js";

export { default as EncodeChatBuffers } from "./Relay/Function/Method/EncodeChatBuffers.js";

export { default as EncodeWebviewPostMessage } from "./Relay/Function/Method/EncodeWebviewPostMessage.js";

export type { default as DecorationProviderEntry } from "./Relay/Interface/DecorationProviderEntry.js";

export type { default as URIHandlerEntry } from "./Relay/Interface/URIHandlerEntry.js";

export type { default as TaskProviderEntry } from "./Relay/Interface/TaskProviderEntry.js";

export { default as DecorationProviderEntries } from "./Relay/Function/Capture/DecorationProviderEntries.js";

export { default as URIHandlerEntries } from "./Relay/Function/Capture/URIHandlerEntries.js";

export { default as TaskProviderEntries } from "./Relay/Function/Capture/TaskProviderEntries.js";

export { default as WaitForQuickInputEvents } from "./Relay/Function/Capture/WaitForQuickInputEvents.js";

export { default as WaitForTestEvents } from "./Relay/Function/Capture/WaitForTestEvents.js";

export { default as ResolveQuickInputShow } from "./Relay/Function/Queue/ResolveQuickInputShow.js";

export { default as ResolveQuickInputInput } from "./Relay/Function/Queue/ResolveQuickInputInput.js";

export { default as ResetRelayState } from "./Relay/Function/Queue/ResetRelayState.js";

export type { default as LocalCallResult } from "./Relay/Interface/LocalCallResult.js";

export { default as InterceptMainThreadCall } from "./Relay/Function/Queue/InterceptMainThreadCall.js";

export { default as DecodeDropFileData } from "./Relay/Function/Transport/DecodeDropFileData.js";

export { default as EncodeRequest } from "./Relay/Function/Codec/EncodeRequest.js";

export type { default as DecodedRequest } from "./Relay/Interface/DecodedRequest.js";

export { default as DecodeRequest } from "./Relay/Function/Codec/DecodeRequest.js";

export { default as EncodeResponse } from "./Relay/Function/Codec/EncodeResponse.js";

export type { default as DecodedResponse } from "./Relay/Interface/DecodedResponse.js";

export { default as DecodeResponse } from "./Relay/Function/Codec/DecodeResponse.js";

export { default as Frame } from "./Relay/Function/Codec/Frame.js";

export { default as Unframe } from "./Relay/Function/Codec/Unframe.js";

export { default as CreateRelay } from "./Relay/Function/Transport/CreateRelay.js";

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
 *   one `MainThread*Shape/$method` call. `MethodTable` maps `<Shape>/$<method>`
 *   to Mountain's canonical names: dialogs -> `UserInterface.Show*`; file
 *   system -> `fs.*` (and `MainThreadFileSystemShape/$unregisterProvider` ->
 *   `unregisterFileSystemProvider`); commands -> `executeCommand`/`registerCommand`/
 *   `unregisterCommand`/`getCommands`; terminal -> `$terminal:*`/`Terminal.*`;
 *   tree views -> `$tree:*`/`tree.*` (including
 *   `MainThreadTreeViewsShape/$resolveDropFileData` ->
 *   `$tree:resolveDropFileData`); webviews -> `$webview:*`/`webview.*`;
 *   SCM/QuickDiff -> `$scm:*`; status bar -> `$statusBar:*`; output ->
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
 *   `EditorIdReturned` (local editor id). A null reply, `{success:false}` or an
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
 * - `EncodeRequest`/`EncodeResponse`/`DecodeResponse`: minimal proto3 codec for
 *   `Vine.GenericRequest { RequestIdentifier, Method, Parameter }` and
 *   `Vine.GenericResponse { RequestIdentifier, Result, error { Code, Message,
 *   Data } }` (wire types 0/2 only; no generated protobuf runtime).
 * - `Frame(Bytes) -> Buffer` / `Unframe(Bytes) -> Buffer | undefined`: gRPC
 *   length-prefixed framing (5-byte header, uncompressed flag 0).
 * - `CreateRelay(Options?) -> RelayHook`: returns the hook passed to
 *   `RegisterMainContext`; each `Relay` call resolves the route policy from the
 *   environment first: `Disabled` rejects `Relay:Policy:Disabled:<route>`;
 *   a disallowed host rejects `Relay:Address:non_loopback:<host>`; a missing
 *   token rejects `Relay:Policy:Token:missing:<route>`; a required TLS route
 *   with TLS disabled rejects `Relay:Policy:TlsRequired:<route>`; a `Remote`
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
 *   `UriHandlerEntries()`; `MainThreadTaskShape` task provider registrations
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
 * - Quick-open calls answered locally never reach Mountain; a Sky client that
 *   never calls the `quickInput.poll` reverse route leaves pending `$show` /
 *   `$input` promises unresolved until their 120 s timeout resolves them as
 *   cancelled. Pending quick-input promises and event queues are process-wide
 *   in `Protocol/Relay`; `Protocol/Reverse` keeps a per-dispatcher
 *   `ReverseState.QuickInput` mirror of sessions and resolved requests.
 *   Provider registrations are still forwarded so Mountain keeps its own
 *   acknowledgements.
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
 */

import fs from "node:fs";

import * as http2 from "node:http2";

import path from "node:path";

import { pathToFileURL } from "node:url";

import {
	AllowsPeer,
	PolicyOf,
	RouteFromEnv,
	TLSEnabled,
	TlsEnv,
	type RelayPolicy,
} from "../Configuration/Route.js";

import { ResolveOut } from "./Rest.js";

import { EncodeBufferBase64 } from "./ReverseDefaults.js";

/** Hook signature consumed by `RegisterMainContext`. */
export type RelayHook = (
	Surface: string,

	Method: string,

	Arguments: any[],
) => any;

/**
 * Resolves the ext-host editor id for a document URI after Mountain reported
 * that it opened the document. Registered by `Protocol/Reverse` from
 * `Protocol/EditorFlow`, so this module does not import the reverse state (or
 * the `Server` module that imports this one).
 */
export type ShowTextDocumentResolver = (
	Uri: unknown,

	Position: number,

	TimeoutMs?: number,
) => Promise<string | undefined>;

let ShowTextDocumentResolver: ShowTextDocumentResolver | undefined;

/** Registers the editor-id resolver used for `showTextDocument` replies. */
export function RegisterShowTextDocumentResolver(
	Resolver: ShowTextDocumentResolver,
): void {

	ShowTextDocumentResolver = Resolver;
}

/** Refuses a required-TLS policy while TLS is disabled or a Remote CA is missing. */
function RequireTLS(Policy: RelayPolicy, Route: string): void {

	if (Policy.TLS !== "Required") return;

	if (!TLSEnabled()) {
		throw new Error(
			`Relay:Policy:TlsRequired:${Route}:set ${TlsEnv} to enable it`,
		);
	}

	if (Policy.Transport === "Remote") {
		const CaPath = process.env["MOUNTAIN_TLS_CA"]?.trim();

		if (!CaPath) {
			throw new Error(`Relay:Policy:CaMissing:${Route}:MOUNTAIN_TLS_CA`);
		}

		try {
			fs.accessSync(CaPath, fs.constants.R_OK);
		} catch {
			throw new Error(`Relay:Policy:CaUnreadable:${CaPath}`);
		}
	}
}

/** Transport options for `CreateRelay` (defaults read from the environment). */
export interface RelayOptions {

	readonly Address?: string;

	readonly Token?: string;

	readonly Timeout?: number;
}

/** gRPC path for Mountain's generic request handler. */
export const RelayPath = "/Vine.CocoonService/ProcessMountainRequest";

/** gRPC metadata key carrying the Vine per-session token. */
export const RelayTokenHeader = "x-vine-auth-token";

let Counter = 0;

/** Shapes whose methods Mountain's SCM domain matches under `$scm:`. */
const ScmSurfaces = new Set([
	"MainThreadSCMShape",

	"MainThreadQuickDiffShape",
]);

/**
 * Shape-aware canonical wire names (`<Shape>/$<method>` -> Mountain method).
 * Kept local to Relay so the mapping is deterministic and JSON-serializable;
 * the surface is never sent on the wire.
 */
const MethodTable: Readonly<Record<string, string>> = {

	"MainThreadCommandsShape/$executeCommand": "executeCommand",

	"MainThreadCommandsShape/$getCommands": "getCommands",

	"MainThreadCommandsShape/$registerCommand": "registerCommand",

	"MainThreadCommandsShape/$unregisterCommand": "unregisterCommand",

	"MainThreadConfigurationShape/$removeConfigurationOption": "Configuration.Update",

	"MainThreadConfigurationShape/$updateConfigurationOption": "Configuration.Update",

	"MainThreadDiaglogsShape/$showOpenDialog": "UserInterface.ShowOpenDialog",

	"MainThreadDiaglogsShape/$showSaveDialog": "UserInterface.ShowSaveDialog",

	"MainThreadFileSystemShape/$copy": "fs.copy",

	"MainThreadFileSystemShape/$delete": "fs.delete",

	"MainThreadFileSystemShape/$mkdir": "fs.createDir",

	"MainThreadFileSystemShape/$readFile": "fs.readFile",

	"MainThreadFileSystemShape/$readdir": "fs.readdir",

	"MainThreadFileSystemShape/$rename": "fs.rename",

	"MainThreadFileSystemShape/$stat": "fs.stat",

	"MainThreadFileSystemShape/$writeFile": "fs.writeFile",

	"MainThreadFileSystemShape/$unregisterProvider": "unregisterFileSystemProvider",

	"MainThreadMessageServiceShape/$showMessage": "showMessage",

	"MainThreadOutputServiceShape/$close": "output.dispose",

	"MainThreadOutputServiceShape/$dispose": "output.dispose",

	"MainThreadOutputServiceShape/$register": "output.create",

	"MainThreadOutputServiceShape/$reveal": "output.show",

	"MainThreadOutputServiceShape/$show": "output.show",

	"MainThreadOutputServiceShape/$update": "output.replace",

	"MainThreadQuickOpenShape/$showInputBox": "UserInterface.ShowInputBox",

	"MainThreadStatusBarShape/$disposeEntry": "$statusBar:dispose",

	"MainThreadStatusBarShape/$setEntry": "$statusBar:set",

	"MainThreadTerminalServiceShape/$createTerminal": "$terminal:create",

	"MainThreadTerminalServiceShape/$dispose": "$terminal:dispose",

	"MainThreadTerminalServiceShape/$hide": "Terminal.Hide",

	"MainThreadTerminalServiceShape/$resize": "Terminal.Resize",

	"MainThreadTerminalServiceShape/$sendText": "$terminal:sendText",

	"MainThreadTerminalServiceShape/$setEnvironmentVariableCollection": "$terminal:setEnvironmentVariableCollection",

	"MainThreadTerminalServiceShape/$show": "Terminal.Show",

	"MainThreadTerminalShellIntegrationShape/$executeCommand": "executeCommand",

	"MainThreadTextEditorsShape/$showTextDocument": "showTextDocument",

	"MainThreadTextEditorsShape/$tryShowTextDocument": "showTextDocument",

	"MainThreadTreeViewsShape/$disposeTree": "tree.dispose",

	"MainThreadTreeViewsShape/$refresh": "$tree:refresh",

	"MainThreadTreeViewsShape/$registerTreeViewDataProvider": "$tree:register",

	"MainThreadTreeViewsShape/$resolveDropFileData": "$tree:resolveDropFileData",

	"MainThreadTreeViewsShape/$reveal": "tree.reveal",

	"MainThreadTreeViewsShape/$setBadge": "$tree:setBadge",

	"MainThreadTreeViewsShape/$setMessage": "$tree:setMessage",

	"MainThreadTreeViewsShape/$setTitle": "$tree:setTitle",

	"MainThreadWebviewPanelsShape/$createWebviewPanel": "$webview:create",

	"MainThreadWebviewPanelsShape/$disposeWebview": "webview.dispose",

	"MainThreadWebviewPanelsShape/$reveal": "webview.reveal",

	"MainThreadWebviewPanelsShape/$setIconPath": "webview.setIconPath",

	"MainThreadWebviewPanelsShape/$setTitle": "webview.setTitle",

	"MainThreadWebviewViewsShape/$registerWebviewViewProvider": "webview.registerView",

	"MainThreadWebviewViewsShape/$setWebviewViewBadge": "webview.setViewBadge",

	"MainThreadWebviewViewsShape/$setWebviewViewDescription": "webview.setViewDescription",

	"MainThreadWebviewViewsShape/$setWebviewViewTitle": "webview.setViewTitle",

	"MainThreadWebviewViewsShape/$show": "webview.show",

	"MainThreadWebviewViewsShape/$unregisterWebviewViewProvider": "webview.unregisterView",

	"MainThreadWebviewsShape/$postMessage": "webview.postMessage",

	"MainThreadWebviewsShape/$setHtml": "webview.setHtml",

	"MainThreadWebviewsShape/$setOptions": "webview.setOptions",

	"MainThreadWorkspaceShape/$isResourceTrusted": "Workspace.IsResourceTrusted",

	"MainThreadWorkspaceShape/$requestResourceTrust": "Workspace.RequestResourceTrust",

	"MainThreadWorkspaceShape/$save": "Workspace.Save",

	"MainThreadWorkspaceShape/$saveAll": "saveAll",

	"MainThreadWorkspaceShape/$saveAs": "Workspace.SaveAs",

	"MainThreadWorkspaceShape/$startFileSearch": "findFiles",

	"MainThreadWorkspaceShape/$startTextSearch": "findTextInFiles",

	"MainThreadWorkspaceShape/$updateWorkspaceFolders": "$updateWorkspaceFolders",
};

/** Stripped names that need a shape-qualified fallback when unmapped. */
const AmbiguousNames = new Set([
	"show",

	"dispose",

	"reveal",

	"register",

	"close",

	"update",

	"clear",

	"refresh",

	"postMessage",

	"setHtml",

	"setOptions",

	"setTitle",

	"setMessage",

	"setBadge",
]);

/** Splits `host:port` or `http(s)://host:port` into host and port. */
function SplitAddress(Address: string): { Host: string; Port: number } {

	const Clean = Address.replace(/^https?:\/\//, "").replace(/\/$/, "");

	const Match = /^\[([^\]]+)\]:(\d+)$/.exec(Clean);

	if (Match) {
		return { Host: Match[1]!, Port: Number(Match[2]) };
	}

	const Index = Clean.lastIndexOf(":");

	if (Index < 0) {
		throw new Error(`Relay:Address:missing_port:${Address}`);
	}

	return {
		Host: Clean.slice(0, Index),

		Port: Number(Clean.slice(Index + 1)),
	};
}

/** Loopback `host:port` of Mountain's Vine gRPC server. */
export function RelayAddress(): string {
	const Full = process.env["LAND_MOUNTAIN_GRPC"]?.trim();

	if (Full && Full.length > 0) {
		return Full.replace(/^https?:\/\//, "").replace(/\/$/, "");
	}

	return `${process.env["MOUNTAIN_GRPC_HOST"]?.trim() || "127.0.0.1"}:${process.env["MOUNTAIN_GRPC_PORT"]?.trim() || "50051"}`;
}

/** Wire method name for one `MainThread*Shape/$method` Relay call. */
export function RelayMethod(Surface: string, Method: string): string {
	const Shape = Surface.startsWith("ExtHostRPC/")
		? Surface.slice("ExtHostRPC/".length)
		: Surface;

	const Mapped = MethodTable[`${Shape}/${Method}`];

	if (Mapped !== undefined) return Mapped;

	if (ScmSurfaces.has(Shape) && Method.startsWith("$")) {
		return `$scm:${Method.slice(1)}`;
	}

	const Stripped = Method.startsWith("$") ? Method.slice(1) : Method;

	if (AmbiguousNames.has(Stripped)) return `${Shape}.${Stripped}`;

	return Stripped;
}

/**
 * Maps the ext-host 0-based `options.position` (`EditorGroupColumn`) to
 * Mountain's 1-based view column: `>= 0` -> `position + 1`; `-2` (`SIDE_GROUP`
 * / `ViewColumn.Beside`) stays `-2`; `-1` (`ACTIVE_GROUP`) and anything else
 * become `null` (active group).
 */
function ViewColumnFromPosition(Position: number): number | null {

	if (Position >= 0) return Position + 1;

	if (Position === -2) return -2;

	return null;
}

/**
 * Normalizes one `MainThread*Shape` positional argument list into the object
 * payload Mountain's `GenericRequest` atoms expect. Methods without a verified
 * object mapping keep the positional array.
 */
export function RelayParameters(Method: string, Arguments: any[]): any {
	const Args = Array.isArray(Arguments) ? Arguments : [];

	switch (Method) {
		// Chat streaming binary data parts (`LanguageModelDataPart`) carry
		// `VSBuffer` values inside the ext-host `SerializableObjectWithBuffers`.
		// `JSON.stringify` would flatten a `Uint8Array` into a numeric-key
		// object; encode every buffer as `{ buffer: "<base64>" }` so Mountain
		// can store/forward the part and Cocoon's `Reverse` routes revive it
		// into a real `VSBuffer` for the requesting extension.
		case "$tryStartChatRequest": {
			const Encoded = [...Args];

			if (Encoded.length > 3) {
				Encoded[3] = EncodeChatBuffers(Encoded[3]);
			}

			return Encoded;
		}

		case "$reportResponsePart": {
			const Encoded = [...Args];

			if (Encoded.length > 1) {
				Encoded[1] = EncodeChatBuffers(Encoded[1]);
			}

			return Encoded;
		}

		case "$readFile":
		case "$stat":
		case "$readdir":
		case "$mkdir":
		case "$delete":
			return { options: Args[1], path: Args[0], uri: Args[0] };

		case "$writeFile":
			return {
				content: Args[1],
				options: Args[2],
				path: Args[0],
				uri: Args[0],
			};

		case "$rename":
		case "$copy":
			return { from: Args[0], options: Args[2], to: Args[1] };

		case "$registerCommand":
			return { id: Args[0] };

		case "$unregisterCommand":
			return { commandId: Args[0], id: Args[0] };

		case "$getCommands":
			return {};

		case "$showMessage":
			return {
				commands: Args[3],
				message: Args[1],
				options: Args[2],
				severity: Args[0],
			};

		case "$showTextDocument":
		case "$tryShowTextDocument": {
			const Options =
				Args[1] && typeof Args[1] === "object" ? Args[1] : {};

			const Position =
				typeof Options.position === "number"
					? Options.position
					: undefined;

			const ViewColumn =
				Position !== undefined
					? ViewColumnFromPosition(Position)
					: typeof Options.viewColumn === "number"
						? Options.viewColumn
						: undefined;

			const Payload: Record<string, unknown> = {
				options: Args[1],

				preserveFocus:
					typeof Options.preserveFocus === "boolean"
						? Options.preserveFocus
						: Args[2] === true,

				uri: Args[0],

				viewColumn: ViewColumn,
			};

			if (Position !== undefined) Payload.position = Position;

			if (Options.selection !== undefined) {
				Payload.selection = Options.selection;
			}

			if (Options.pinned !== undefined) Payload.pinned = Options.pinned;

			return Payload;
		}

		case "$startFileSearch":
		case "$findFiles":
			return {
				exclude: Args[2],
				folder: Args[1],
				include: Args[0],
				maxResults: Args[3],
			};

		case "$startTextSearch":
		case "$findTextInFiles":
			return {
				folder: Args[1],
				options: Args[2],
				pattern: Args[0],
			};

		case "$saveAll":
			return { includeUntitled: Args[0] };

		default:
			return Args;
	}
}

/**
 * Encodes one chat argument (`SerializableObjectWithBuffers` or plain value)
 * into a JSON-safe tree: every `VSBuffer`/`Uint8Array` becomes
 * `{ buffer: "<base64>" }` so binary data parts survive the JSON/gRPC
 * boundary between Cocoon and Mountain.
 */
export function EncodeChatBuffers(Argument: any, Depth = 0): any {
	if (Argument === null || Argument === undefined || Depth > 24) {
		return Argument;
	}

	if (Argument instanceof Uint8Array) {
		return { buffer: EncodeBufferBase64(Argument) };
	}

	if (Array.isArray(Argument)) {
		return Argument.map((Each) => EncodeChatBuffers(Each, Depth + 1));
	}

	if (typeof Argument !== "object") return Argument;

	if (
		Argument.buffer instanceof Uint8Array &&
		typeof Argument.byteLength === "number"
	) {
		const Encoded = EncodeBufferBase64(Argument);

		if (Encoded !== undefined) return { buffer: Encoded };
	}

	if ("value" in Argument && Object.keys(Argument).length === 1) {
		return { value: EncodeChatBuffers(Argument.value, Depth + 1) };
	}

	const Out: Record<string, any> = {};

	for (const [Key, Field] of Object.entries(Argument)) {
		Out[Key] = EncodeChatBuffers(Field, Depth + 1);
	}

	return Out;
}

/**
 * Normalizes `MainThreadWebviewsShape/$postMessage(handle, jsonMessage,
 * ...buffers)` into `{ handle, message, buffers: [base64...] }` so
 * extension-to-webview binary payloads survive the JSON/Tauri boundary.
 */
export function EncodeWebviewPostMessage(Arguments: any[]): {
	handle: any;
	message: any;
	buffers: string[];
} {
	const Args = Array.isArray(Arguments) ? Arguments : [];

	const Buffers: string[] = [];

	for (let Index = 2; Index < Args.length; Index += 1) {
		const Encoded = EncodeBufferBase64(Args[Index]);

		if (Encoded !== undefined) Buffers.push(Encoded);
	}

	return { buffers: Buffers, handle: Args[0], message: Args[1] };
}

// ---- Ext-host provider and UI event capture ----
//
// The vanilla extension host talks to its "main thread" through
// `MainThread*Shape` proxies. In Land those calls reach this Relay hook, and
// some of them are the only source of workbench state that Mountain does not
// forward to Sky (provider registrations, quick-input sessions and test
// controller/diff events). Recording them here lets the reverse routes in
// `Protocol/Reverse` hand them to the Sky bridge without touching Mountain.

/** One decoration provider registration tracked from the ext host. */
export interface DecorationProviderEntry {
	readonly Handle: number;
	readonly Label: string;
}

/** One URI handler registration tracked from the ext host. */
export interface UriHandlerEntry {
	readonly Handle: number;
	readonly ExtensionId: string;
	readonly DisplayName: string;
}

/** One task provider registration tracked from the ext host. */
export interface TaskProviderEntry {
	readonly Handle: number;
	readonly Type: string;
}

const DecorationProviders = new Map<number, string>();

const UriHandlers = new Map<
	number,
	{ ExtensionId: string; DisplayName: string }
>();

const TaskProviders = new Map<number, string>();

/** Maximum number of quick-input or testing events retained for polling. */
const MaxQueuedEvents = 1024;

const QuickInputEvents: any[] = [];

const QuickInputWaiters: Array<() => void> = [];

const QuickInputShowPending = new Map<number, (Value: any) => void>();

const QuickInputInputPending = new Map<number, (Value: any) => void>();

let QuickInputInputId = 0;

const TestEvents: any[] = [];

const TestEventWaiters: Array<() => void> = [];

/** Resolve the short `MainThread*` name from either surface spelling. */
function NormalizeShape(Surface: string): string {

	const Name = Surface.startsWith("ExtHostRPC/")
		? Surface.slice("ExtHostRPC/".length)
		: Surface;

	return Name.endsWith("Shape") ? Name.slice(0, -"Shape".length) : Name;
}

/** Strip the proxy `$` prefix from one method name. */
function BareMethod(Method: string): string {

	return Method.startsWith("$") ? Method.slice(1) : Method;
}

/** Push one quick-input event and wake a pending poll. */
function PushQuickInputEvent(Event: any): void {

	if (QuickInputEvents.length >= MaxQueuedEvents) {
		QuickInputEvents.shift();
	}

	QuickInputEvents.push(Event);

	for (const Wake of QuickInputWaiters.splice(0)) {
		try {
			Wake();
		} catch {}
	}
}

/** Push one testing event and wake a pending poll. */
function PushTestEvent(Event: any): void {

	if (TestEvents.length >= MaxQueuedEvents) {
		TestEvents.shift();
	}

	TestEvents.push(Event);

	for (const Wake of TestEventWaiters.splice(0)) {
		try {
			Wake();
		} catch {}
	}
}

/** Return the decoration providers currently registered by the ext host. */
export function DecorationProviderEntries(): DecorationProviderEntry[] {

	return [...DecorationProviders.entries()].map(([Handle, Label]) => ({
		Handle,
		Label,
	}));
}

/** Return the URI handlers currently registered by the ext host. */
export function UriHandlerEntries(): UriHandlerEntry[] {

	return [...UriHandlers.entries()].map(
		([Handle, Handler]) => ({
			DisplayName: Handler.DisplayName,
			ExtensionId: Handler.ExtensionId,
			Handle,
		}),
	);
}

/** Return the task providers currently registered by the ext host. */
export function TaskProviderEntries(): TaskProviderEntry[] {

	return [...TaskProviders.entries()].map(([Handle, Type]) => ({
		Handle,
		Type,
	}));
}

/**
 * Wait up to `TimeoutMs` for queued quick-input events and return (and drain)
 * them. Resolves with an empty array on timeout so Sky can long-poll.
 */
export function WaitForQuickInputEvents(TimeoutMs: number): Promise<any[]> {

	if (QuickInputEvents.length > 0) {
		return Promise.resolve(QuickInputEvents.splice(0));
	}

	const Wait = Math.max(0, Math.min(TimeoutMs, 20000));

	if (Wait === 0) return Promise.resolve([]);

	return new Promise((Resolve) => {
		let Settled = false;

		let Timer: ReturnType<typeof setTimeout> | undefined;

		const Finish = () => {
			if (Settled) return;

			Settled = true;

			if (Timer !== undefined) clearTimeout(Timer);

			Resolve(QuickInputEvents.splice(0));
		};

		Timer = setTimeout(Finish, Wait);

		QuickInputWaiters.push(Finish);
	});
}

/**
 * Wait up to `TimeoutMs` for queued testing events and return (and drain)
 * them. Resolves with an empty array on timeout so Sky can long-poll.
 */
export function WaitForTestEvents(TimeoutMs: number): Promise<any[]> {

	if (TestEvents.length > 0) {
		return Promise.resolve(TestEvents.splice(0));
	}

	const Wait = Math.max(0, Math.min(TimeoutMs, 20000));

	if (Wait === 0) return Promise.resolve([]);

	return new Promise((Resolve) => {
		let Settled = false;

		let Timer: ReturnType<typeof setTimeout> | undefined;

		const Finish = () => {
			if (Settled) return;

			Settled = true;

			if (Timer !== undefined) clearTimeout(Timer);

			Resolve(TestEvents.splice(0));
		};

		Timer = setTimeout(Finish, Wait);

		TestEventWaiters.push(Finish);
	});
}

/** Resolve one pending one-shot `$show` promise (`false` when unknown). */
export function ResolveQuickInputShow(Instance: number, Result: any): boolean {

	const Resolve = QuickInputShowPending.get(Instance);

	if (!Resolve) return false;

	QuickInputShowPending.delete(Instance);

	Resolve(Result);

	return true;
}

/** Resolve one pending one-shot `$input` promise (`false` when unknown). */
export function ResolveQuickInputInput(
	RequestId: number,
	Value: any,
): boolean {

	const Resolve = QuickInputInputPending.get(RequestId);

	if (!Resolve) return false;

	QuickInputInputPending.delete(RequestId);

	Resolve(Value);

	return true;
}

/**
 * Clears every process-wide ext-host capture recorded by this module. Called
 * when Cocoon starts a new extension-host protocol session so a restart or
 * reconnect never inherits provider handles, queued events or pending
 * quick-input promises from the previous session.
 */
export function ResetRelayState(): void {

	DecorationProviders.clear();

	UriHandlers.clear();

	TaskProviders.clear();

	QuickInputEvents.length = 0;

	for (const Wake of QuickInputWaiters.splice(0)) {
		try {
			Wake();
		} catch {}
	}

	for (const Finish of [...QuickInputShowPending.values()]) {
		try {
			Finish(undefined);
		} catch {}
	}

	QuickInputShowPending.clear();

	for (const Finish of [...QuickInputInputPending.values()]) {
		try {
			Finish(undefined);
		} catch {}
	}

	QuickInputInputPending.clear();

	QuickInputInputId = 0;

	TestEvents.length = 0;

	for (const Wake of TestEventWaiters.splice(0)) {
		try {
			Wake();
		} catch {}
	}
}

/** Create one pending one-shot `$show` promise with a cancellation timeout. */
function CreateShowPromise(Instance: number): Promise<any> {

	return new Promise((Resolve) => {
		let Done = false;

		let Timer: ReturnType<typeof setTimeout> | undefined;

		const Finish = (Value: any) => {
			if (Done) return;

			Done = true;

			if (Timer !== undefined) clearTimeout(Timer);

			if (QuickInputShowPending.get(Instance) === Finish) {
				QuickInputShowPending.delete(Instance);
			}

			Resolve(Value);
		};

		QuickInputShowPending.set(Instance, Finish);

		Timer = setTimeout(() => Finish(undefined), 120_000);
	});
}

/** Create one pending one-shot `$input` promise with a cancellation timeout. */
function CreateInputPromise(RequestId: number): Promise<any> {

	return new Promise((Resolve) => {
		let Done = false;

		let Timer: ReturnType<typeof setTimeout> | undefined;

		const Finish = (Value: any) => {
			if (Done) return;

			Done = true;

			if (Timer !== undefined) clearTimeout(Timer);

			if (QuickInputInputPending.get(RequestId) === Finish) {
				QuickInputInputPending.delete(RequestId);
			}

			Resolve(Value);
		};

		QuickInputInputPending.set(RequestId, Finish);

		Timer = setTimeout(() => Finish(undefined), 120_000);
	});
}

/** Result of an intercepted `MainThread*` call that must not be forwarded. */
export interface LocalCallResult {

	readonly Handled: true;

	readonly Value: any;
}

/**
 * Record provider registrations/testing events and answer quick-input calls
 * locally. Returns `undefined` when the call should be forwarded to Mountain.
 */
export function InterceptMainThreadCall(
	Surface: string,
	Method: string,
	Arguments: any[],
): LocalCallResult | undefined {

	const Shape = NormalizeShape(Surface);

	const Name = BareMethod(Method);

	const Args = Array.isArray(Arguments) ? Arguments : [];

	if (Shape === "MainThreadDecorations") {
		if (Name === "registerDecorationProvider") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) {
				DecorationProviders.set(Handle, String(Args[1] ?? ""));
			}
		} else if (Name === "unregisterDecorationProvider") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) DecorationProviders.delete(Handle);
		}

		return undefined;
	}

	if (Shape === "MainThreadUrls") {
		if (Name === "registerUriHandler") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) {
				const Extension = Args[1];

				UriHandlers.set(Handle, {
					DisplayName: String(Args[2] ?? ""),

					ExtensionId: String(
						Extension?.value ??
							Extension?.Value ??
							Extension ??
							"",
					),
				});
			}
		} else if (Name === "unregisterUriHandler") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) UriHandlers.delete(Handle);
		}

		return undefined;
	}

	if (Shape === "MainThreadTask") {
		if (Name === "registerTaskProvider") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) {
				TaskProviders.set(Handle, String(Args[1] ?? ""));
			}
		} else if (Name === "unregisterTaskProvider") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) TaskProviders.delete(Handle);
		}

		return undefined;
	}

	if (Shape === "MainThreadTesting") {
		if (Name === "registerTestController") {
			PushTestEvent({
				capabilities: typeof Args[2] === "number" ? Args[2] : 0,

				controllerId: String(Args[0] ?? ""),

				kind: "controller",

				label: String(Args[1] ?? ""),
			});
		} else if (Name === "unregisterTestController") {
			PushTestEvent({
				controllerId: String(Args[0] ?? ""),

				kind: "unregister-controller",
			});
		} else if (Name === "publishDiff") {
			PushTestEvent({
				controllerId: String(Args[0] ?? ""),

				diff: Array.isArray(Args[1]) ? Args[1] : [],

				kind: "diff",
			});
		} else if (Name === "publishTestRunProfile") {
			PushTestEvent({
				kind: "profile",

				profile: Args[0] ?? {},
			});
		} else if (Name === "removeTestProfile") {
			PushTestEvent({
				controllerId: String(Args[0] ?? ""),

				kind: "remove-profile",

				profileId: Args[1],
			});
		} else if (Name === "updateTestRunConfig") {
			PushTestEvent({
				controllerId: String(Args[0] ?? ""),

				kind: "update-profile",

				profileId: Args[1],

				update: Args[2] ?? {},
			});
		}

		return undefined;
	}

	if (Shape === "MainThreadQuickOpen") {
		switch (Name) {
			case "show": {
				const Instance = Number(Args[0]);

				if (!Number.isFinite(Instance)) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error(
								"Relay:QuickInput:InvalidInstance:show",
							),
						),
					};
				}

				if (!Args[1] || typeof Args[1] !== "object") {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error("Relay:QuickInput:MissingOptions:show"),
						),
					};
				}

				const Promise_ = CreateShowPromise(Instance);

				// Honor the ext-host cancellation token: a cancelled `$show`
				// resolves as dismissed instead of waiting for the 120 s timeout.
				const ShowToken = Args[2];

				if (
					ShowToken &&
					typeof ShowToken.onCancellationRequested === "function"
				) {
					try {
						ShowToken.onCancellationRequested(() => {
							ResolveQuickInputShow(Instance, undefined);
						});
					} catch {}
				}

				PushQuickInputEvent({
					instance: Instance,

					kind: "show",

					options: Args[1] ?? {},
				});

				return { Handled: true, Value: Promise_ };
			}

			case "setItems": {
				const Instance = Number(Args[0]);

				if (!Number.isFinite(Instance)) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error(
								"Relay:QuickInput:InvalidInstance:setItems",
							),
						),
					};
				}

				if (!Array.isArray(Args[1])) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error(
								"Relay:QuickInput:InvalidItems:setItems",
							),
						),
					};
				}

				PushQuickInputEvent({
					instance: Instance,

					items: Args[1],

					kind: "items",
				});

				return { Handled: true, Value: Promise.resolve(undefined) };
			}

			case "setError": {
				const Instance = Number(Args[0]);

				if (!Number.isFinite(Instance)) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error(
								"Relay:QuickInput:InvalidInstance:setError",
							),
						),
					};
				}

				if (Args[1] === undefined || Args[1] === null) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error(
								"Relay:QuickInput:MissingError:setError",
							),
						),
					};
				}

				PushQuickInputEvent({
					error:
						Args[1] instanceof Error
							? Args[1].message
							: String(Args[1]),

					instance: Instance,

					kind: "error",
				});

				return { Handled: true, Value: Promise.resolve(undefined) };
			}

			case "input": {
				QuickInputInputId += 1;

				const RequestId = QuickInputInputId;

				const Promise_ = CreateInputPromise(RequestId);

				// Honor the ext-host cancellation token for `$input` as well.
				const InputToken = Args[2];

				if (
					InputToken &&
					typeof InputToken.onCancellationRequested === "function"
				) {
					try {
						InputToken.onCancellationRequested(() => {
							ResolveQuickInputInput(RequestId, undefined);
						});
					} catch {}
				}

				PushQuickInputEvent({
					kind: "input",

					options: Args[0] ?? {},

					requestId: RequestId,

					validateInput: Boolean(Args[1]),
				});

				return { Handled: true, Value: Promise_ };
			}

			case "createOrUpdate": {
				if (!Args[0] || typeof Args[0] !== "object") {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error(
								"Relay:QuickInput:MissingParams:createOrUpdate",
							),
						),
					};
				}

				PushQuickInputEvent({
					kind: "createOrUpdate",

					params: Args[0],
				});

				return { Handled: true, Value: Promise.resolve(undefined) };
			}

			case "dispose": {
				const SessionId = Number(Args[0]);

				if (!Number.isFinite(SessionId)) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error(
								"Relay:QuickInput:InvalidInstance:dispose",
							),
						),
					};
				}

				PushQuickInputEvent({
					kind: "dispose",

					sessionId: SessionId,
				});

				return { Handled: true, Value: Promise.resolve(undefined) };
			}

			default:
				return undefined;
		}
	}

	return undefined;
}

/** Wire method whose JSON reply is revived into a vanilla `VSBuffer`. */
const DropFileDataMethod = "$tree:resolveDropFileData";

/**
 * Language-feature file-data resolver wire methods whose JSON reply is revived
 * into a vanilla `VSBuffer`. `MainThreadLanguageFeaturesShape/$resolvePasteFileData`
 * and `/$resolveDocumentOnDropFileData` keep the default stripped wire names
 * (claimed by Mountain's `MainThread` effect domain), and the extHost reads
 * `(await proxy.$resolvePasteFileData(...)).buffer`, so the `{ buffer: base64 }`
 * reply must become a workbench `VSBuffer` exactly like `$tree:resolveDropFileData`.
 */
const LanguageFileDataMethods = new Set([
	"resolvePasteFileData",
	"resolveDocumentOnDropFileData",
]);

/** Cached workbench `VSBuffer` class loaded from the Rest output. */
let VSBufferClassPromise: Promise<any> | undefined;

/**
 * Load the workbench's `VSBuffer` class from the Rest output module the
 * ext-host `RPCProtocol` imports (`vs/base/common/buffer.js`). The exact same
 * file URL must be used so `instanceof VSBuffer` in `serializeReplyOK` holds.
 */
function LoadVSBufferClass(): Promise<any> {
	if (!VSBufferClassPromise) {
		VSBufferClassPromise = (async () => {
			try {
				const Root =
					(globalThis as any)._VSCODE_FILE_ROOT ?? ResolveOut();

				if (typeof Root !== "string" || Root.length === 0) {
					return undefined;
				}

				const Module = await import(
					pathToFileURL(
						path.join(Root, "vs/base/common/buffer.js"),
					).href
				);

				return Module?.VSBuffer;
			} catch {
				return undefined;
			}
		})();
	}

	return VSBufferClassPromise;
}

/**
 * Revive one `$tree:resolveDropFileData` JSON reply into a real `VSBuffer`.
 * Accepts `{ buffer: base64 }` (Sky's shape), `{ data: base64 }`, a bare
 * base64 string, a byte array, or a `{ buffer: number[] }` shape. Returns the
 * value unchanged when it is `null`/`undefined`; a non-empty value that cannot
 * be decoded or revived rejects explicitly (`Relay:DropFileData:*`) instead of
 * handing the ext host a broken raw JSON value.
 */
export async function DecodeDropFileData(
	Value: unknown,

	VSBufferClass?: any,
): Promise<unknown> {
	if (Value === null || Value === undefined) return Value;

	const Ctor = VSBufferClass ?? (await LoadVSBufferClass());

	if (!Ctor) {
		throw new Error("Relay:DropFileData:VSBufferUnavailable");
	}

	let Base64: string | undefined;

	let Bytes: Uint8Array | undefined;

	if (typeof Value === "string") {
		Base64 = Value;
	} else if (Array.isArray(Value)) {
		Bytes = Uint8Array.from(Value as number[]);
	} else if (typeof Value === "object") {
		const Record = Value as Record<string, unknown>;

		const Field =
			Record["buffer"] ??
			Record["data"] ??
			Record["base64"] ??
			Record["bytes"];

		if (typeof Field === "string") {
			Base64 = Field;
		} else if (Array.isArray(Field)) {
			Bytes = Uint8Array.from(Field as number[]);
		} else if (Field instanceof Uint8Array) {
			Bytes = Field;
		}
	}

	if (Base64 !== undefined && Bytes === undefined) {
		const NodeBuffer = (globalThis as any).Buffer;

		if (NodeBuffer?.from) {
			Bytes = new Uint8Array(NodeBuffer.from(Base64, "base64"));
		} else if (typeof atob === "function") {
			try {
				const Binary = atob(Base64);

				const Decoded = new Uint8Array(Binary.length);

				for (let Index = 0; Index < Binary.length; Index += 1) {
					Decoded[Index] = Binary.charCodeAt(Index);
				}

				Bytes = Decoded;
			} catch {
				throw new Error("Relay:DropFileData:DecodeFailed");
			}
		} else {
			throw new Error("Relay:DropFileData:Base64Unavailable");
		}
	}

	if (!Bytes) {
		throw new Error("Relay:DropFileData:InvalidBuffer");
	}

	if (typeof Ctor.wrap === "function") return Ctor.wrap(Bytes);

	return new Ctor(Bytes);
}

/** Encodes one proto3 varint (unsigned, up to 53-bit safe integers). */
function Varint(Value: number): Buffer {
	const Bytes: number[] = [];

	let Remaining = BigInt(Math.trunc(Value));

	if (Remaining < 0n) {
		Remaining = BigInt.asUintN(64, Remaining);
	}

	do {
		let Byte = Number(Remaining & 0x7fn);

		Remaining >>= 7n;

		if (Remaining > 0n) {
			Byte |= 0x80;
		}

		Bytes.push(Byte);
	} while (Remaining > 0n);

	return Buffer.from(Bytes);
}

/** Decodes one proto3 varint at `Offset`; returns `[value, nextOffset]`. */
function ReadVarint(
	Bytes: Buffer,

	Offset: number,
): [bigint, number] {
	let Result = 0n;

	let Shift = 0n;

	let Position = Offset;

	for (;;) {
		const Byte = Bytes[Position];

		if (Byte === undefined) {
			throw new Error("Relay:Decode:truncated_varint");
		}

		Position += 1;

		Result |= BigInt(Byte & 0x7f) << Shift;

		if ((Byte & 0x80) === 0) {
			return [Result, Position];
		}

		Shift += 7n;

		if (Shift > 63n) {
			throw new Error("Relay:Decode:varint_too_long");
		}
	}
}

/** Encodes one length-delimited (wire type 2) field. */
function LengthField(Field: number, Value: Buffer): Buffer {
	return Buffer.concat([
		Varint((Field << 3) | 2),

		Varint(Value.length),

		Value,
	]);
}

/** Encodes one varint (wire type 0) field. */
function VarintField(Field: number, Value: number): Buffer {
	return Buffer.concat([Varint((Field << 3) | 0), Varint(Value)]);
}

/** Encodes `Vine.GenericRequest`. */
export function EncodeRequest(
	RequestIdentifier: number,

	Method: string,

	Parameter: Buffer,
): Buffer {
	return Buffer.concat([
		VarintField(1, RequestIdentifier),

		LengthField(2, Buffer.from(Method, "utf8")),

		LengthField(3, Parameter),
	]);
}

/** Decoded `Vine.GenericRequest`. */
export interface DecodedRequest {
	readonly RequestIdentifier: number;
	readonly Method: string;
	readonly Parameter: Buffer;
}

/** Decodes `Vine.GenericRequest` (used by tests and the wire contract). */
export function DecodeRequest(Bytes: Buffer): DecodedRequest {
	let RequestIdentifier = 0;

	let Method = "";

	let Parameter: Buffer = Buffer.alloc(0);

	let Position = 0;

	while (Position < Bytes.length) {
		const [Tag, Next] = ReadVarint(Bytes, Position);

		Position = Next;

		const Field = Number(Tag >> 3n);

		const Wire = Number(Tag & 7n);

		if (Wire === 0) {
			const [Value, After] = ReadVarint(Bytes, Position);

			Position = After;

			if (Field === 1) {
				RequestIdentifier = Number(Value);
			}

			continue;
		}

		if (Wire !== 2) {
			throw new Error(`Relay:Decode:wire:${Wire}`);
		}

		const [Length, After] = ReadVarint(Bytes, Position);

		Position = After;

		const End = Position + Number(Length);

		if (End > Bytes.length) {
			throw new Error("Relay:Decode:truncated_field");
		}

		const Value = Bytes.subarray(Position, End);

		Position = End;

		if (Field === 2) {
			Method = Value.toString("utf8");
		} else if (Field === 3) {
			Parameter = Buffer.from(Value);
		}
	}

	return { Method, Parameter, RequestIdentifier };
}

/** Encodes `Vine.GenericResponse` (used by tests and the wire contract). */
export function EncodeResponse(
	RequestIdentifier: number,

	Result: Buffer,

	Error?: { Code: number; Message: string; Data?: Buffer },
): Buffer {
	const Parts: Buffer[] = [
		VarintField(1, RequestIdentifier),
		LengthField(2, Result),
	];

	if (Error) {
		Parts.push(
			LengthField(
				3,

				Buffer.concat([
					VarintField(1, Error.Code),

					LengthField(2, Buffer.from(Error.Message, "utf8")),

					LengthField(3, Error.Data ?? Buffer.alloc(0)),
				]),
			),
		);
	}

	return Buffer.concat(Parts);
}

/** Decoded `Vine.GenericResponse`. */
export interface DecodedResponse {
	readonly RequestIdentifier: number;
	readonly Result: Buffer;
	readonly Error?: {
		readonly Code: number;
		readonly Message: string;
		readonly Data: Buffer;
	};
}

/** Decodes `Vine.GenericResponse`. */
export function DecodeResponse(Bytes: Buffer): DecodedResponse {
	let RequestIdentifier = 0;

	let Result: Buffer = Buffer.alloc(0);

	let Remote: DecodedResponse["Error"];

	let Position = 0;

	while (Position < Bytes.length) {
		const [Tag, Next] = ReadVarint(Bytes, Position);

		Position = Next;

		const Field = Number(Tag >> 3n);

		const Wire = Number(Tag & 7n);

		if (Wire === 0) {
			const [Value, After] = ReadVarint(Bytes, Position);

			Position = After;

			if (Field === 1) {
				RequestIdentifier = Number(Value);
			}

			continue;
		}

		if (Wire !== 2) {
			throw new Error(`Relay:Decode:wire:${Wire}`);
		}

		const [Length, After] = ReadVarint(Bytes, Position);

		Position = After;

		const End = Position + Number(Length);

		if (End > Bytes.length) {
			throw new Error("Relay:Decode:truncated_field");
		}

		const Value = Bytes.subarray(Position, End);

		Position = End;

		if (Field === 2) {
			Result = Buffer.from(Value);
		} else if (Field === 3) {
			let Inner = 0;

			let Code = 0;

			let Message = "";

			let Data: Buffer = Buffer.alloc(0);

			while (Inner < Value.length) {
				const [InnerTag, InnerNext] = ReadVarint(Value, Inner);

				Inner = InnerNext;

				const InnerField = Number(InnerTag >> 3n);

				const InnerWire = Number(InnerTag & 7n);

				if (InnerWire === 0) {
					const [InnerValue, InnerAfter] = ReadVarint(
						Value,

						Inner,
					);

					Inner = InnerAfter;

					if (InnerField === 1) {
						Code = Number(BigInt.asIntN(32, InnerValue));
					}

					continue;
				}

				if (InnerWire !== 2) {
					throw new Error(`Relay:Decode:error_wire:${InnerWire}`);
				}

				const [InnerLength, InnerAfter] = ReadVarint(
					Value,

					Inner,
				);

				Inner = InnerAfter;

				const InnerEnd = Inner + Number(InnerLength);

				if (InnerEnd > Value.length) {
					throw new Error("Relay:Decode:truncated_error");
				}

				const InnerValue = Value.subarray(Inner, InnerEnd);

				Inner = InnerEnd;

				if (InnerField === 2) {
					Message = InnerValue.toString("utf8");
				} else if (InnerField === 3) {
					Data = Buffer.from(InnerValue);
				}
			}

			Remote = { Code, Data, Message };
		}
	}

	return Remote
		? { Error: Remote, RequestIdentifier, Result }
		: { RequestIdentifier, Result };
}

/** Wraps one message in the gRPC 5-byte length-prefixed frame. */
export function Frame(Bytes: Buffer): Buffer {
	const Header = Buffer.alloc(5);

	Header[0] = 0;

	Header.writeUInt32BE(Bytes.length, 1);

	return Buffer.concat([Header, Bytes]);
}

/** Extracts the first uncompressed message from a gRPC frame stream. */
export function Unframe(Bytes: Buffer): Buffer | undefined {
	if (Bytes.length < 5) {
		return undefined;
	}

	if (Bytes[0] !== 0) {
		throw new Error("Relay:Frame:compressed_unsupported");
	}

	const Length = Bytes.readUInt32BE(1);

	if (Bytes.length < 5 + Length) {
		return undefined;
	}

	return Bytes.subarray(5, 5 + Length);
}

/** Builds the HTTP/2 session URL and TLS options for the route policy. */
function Connection(
	Address: string,

	Policy: RelayPolicy,
): {
	URL: string;
	Options: http2.SecureClientSessionOptions | undefined;
} {
	const { Host, Port } = SplitAddress(Address);

	if (!AllowsPeer(Policy, Host)) {
		throw new Error(`Relay:Address:non_loopback:${Host}`);
	}

	const Enabled = TLSEnabled();

	const Formatted = Host.includes(":") ? `[${Host}]` : Host;

	if (!Enabled) {
		return { Options: undefined, URL: `http://${Formatted}:${Port}` };
	}

	const CaPath = process.env["MOUNTAIN_TLS_CA"]?.trim();

	let Ca: Buffer | undefined;

	if (CaPath) {
		try {
			Ca = fs.readFileSync(CaPath);
		} catch {
			throw new Error(`Relay:Policy:CaUnreadable:${CaPath}`);
		}
	}

	if (Policy.TLS === "Required" && !Ca) {
		throw new Error(
			`Relay:Policy:CaMissing:${Policy.Transport}:MOUNTAIN_TLS_CA`,
		);
	}

	return {
		Options: Ca
			? { ca: Ca, rejectUnauthorized: true }
			: { rejectUnauthorized: false },

		URL: `https://${Formatted}:${Port}`,
	};
}

/** Decodes a percent-encoded gRPC trailer message. */
function gRPCMessage(Value: string | undefined): string {
	if (!Value) return "";

	try {
		return decodeURIComponent(Value);
	} catch {
		return Value;
	}
}

/**
 * Extracts an already-local ext-host editor id from Mountain's reply. Only
 * `land-editor-<n>` ids (the ids `Protocol/EditorFlow` assigns) are accepted;
 * Sky/Mountain tab ids use a different shape and would make the ext host throw
 * "another editor opened in the meantime".
 */
function ExplicitLocalEditorId(Value: unknown): string | undefined {
	const Candidate =
		Value && typeof Value === "object"
			? (Value as Record<string, unknown>)["editorId"]
			: Value;

	if (typeof Candidate === "string" && Candidate.startsWith("land-editor-")) {
		return Candidate;
	}

	return undefined;
}

/**
 * Turns Mountain's `showTextDocument` reply into the editor id the ext host's
 * `ExtHostEditors.showTextDocument` looks up. Mountain/Sky know the opened
 * document URI; the ext-host editor id is assigned by `Protocol/EditorFlow`, so
 * the registered resolver waits for (or attaches) the mirrored editor for that
 * URI. State machine: `OpenRequested` (Mountain opened) -> `EditorShown` (URI
 * reply) -> `EditorIdReturned` (local editor id).
 */
async function ResolveShowTextDocumentEditor(
	Arguments: any[],

	Value: unknown,
): Promise<string | undefined> {
	if (Value === null || Value === undefined) return undefined;

	if (Value === false) return undefined;

	if (typeof Value === "object") {
		const Record = Value as Record<string, unknown>;

		if (Record["success"] === false) return undefined;

		if (
			typeof Record["error"] === "string" &&
			Record["error"].length > 0
		) {
			return undefined;
		}
	}

	const Options =
		Arguments[1] && typeof Arguments[1] === "object" ? Arguments[1] : {};

	const Position =
		typeof Options.position === "number" && Options.position >= 0
			? Options.position
			: 0;

	if (ShowTextDocumentResolver) {
		try {
			const EditorId = await ShowTextDocumentResolver(
				Arguments[0],

				Position,

				4000,
			);

			if (EditorId !== undefined) return EditorId;
		} catch {
			/* fall through to an explicit local id */
		}
	}

	return ExplicitLocalEditorId(Value);
}

/**
 * Creates the Relay hook that forwards `MainThread*Shape` `Relay` calls to
 * Mountain's `Vine.CocoonService/ProcessMountainRequest` over loopback gRPC.
 */
export function CreateRelay(Options: RelayOptions = {}): RelayHook {
	const Timeout = Options.Timeout ?? 5000;

	// `$showMessage` with actions waits for the user to click or dismiss a
	// notification; Mountain waits up to 300 s for that UI reply, so the
	// default 5 s RPC timeout would reject before the user can choose.
	const ShowMessageTimeout = Options.Timeout ?? 300_000;

	return (Surface: string, Method: string, Arguments: any[]) => {
		const Local = InterceptMainThreadCall(Surface, Method, Arguments);

		if (Local) return Local.Value;

		const ID = ++Counter;

		const Address = Options.Address ?? RelayAddress();

		const Token = Options.Token ?? process.env["VINE_AUTH_TOKEN"]?.trim();

		const WireMethod = RelayMethod(Surface, Method);

		const MethodTimeout =
			WireMethod === "showMessage" ? ShowMessageTimeout : Timeout;

		const Parameters =
			WireMethod === "webview.postMessage"
				? EncodeWebviewPostMessage(Arguments)
				: RelayParameters(Method, Arguments);

		const Body = Frame(
			EncodeRequest(
				ID,

				WireMethod,

				Buffer.from(
					JSON.stringify(Parameters),

					"utf8",
				),
			),
		);

		return new Promise((Resolve, Reject) => {
			let ConnectionInfo: ReturnType<typeof Connection>;

			try {
				const Record = RouteFromEnv();

				const Policy = PolicyOf(Record);

				if (Policy.Transport === "Disabled") {
					throw new Error(`Relay:Policy:Disabled:${Record.Route}`);
				}

				const { Host } = SplitAddress(Address);

				if (!AllowsPeer(Policy, Host)) {
					throw new Error(`Relay:Address:non_loopback:${Host}`);
				}

				if (Policy.RequireToken && !Token) {
					throw new Error(
						`Relay:Policy:Token:missing:${Record.Route}`,
					);
				}

				RequireTLS(Policy, Record.Route);

				ConnectionInfo = Connection(Address, Policy);
			} catch (Failure: any) {
				Reject(Failure);

				return;
			}

			const Client = http2.connect(
				ConnectionInfo.URL,

				ConnectionInfo.Options,
			);

			let Settled = false;

			const Fail = (Failure: Error): void => {
				if (Settled) return;

				Settled = true;

				try {
					Client.destroy();
				} catch {}

				Reject(Failure);
			};

			const Timer = setTimeout(() => {
				Fail(
					new Error(
						`Relay:Timeout:${Surface}/${Method}:${MethodTimeout}ms`,
					),
				);
			}, MethodTimeout);

			Client.on("error", (Failure: Error) => {
				clearTimeout(Timer);

				Fail(new Error(`Relay:Connect:${Failure.message}`));
			});

			const Headers: Record<string, string> = {
				":method": "POST",

				":path": RelayPath,

				"content-type": "application/grpc",

				te: "trailers",
			};

			if (Token) {
				Headers[RelayTokenHeader] = Token;
			}

			const Request = Client.request(Headers);

			const Chunks: Buffer[] = [];

			let Status = "0";

			let Message = "";

			const ReadStatus = (Source: Record<string, any>): void => {
				if (Source["grpc-status"] !== undefined) {
					Status = String(Source["grpc-status"]);
				}

				if (Source["grpc-message"] !== undefined) {
					Message = String(Source["grpc-message"]);
				}
			};

			Request.on("response", (ResponseHeaders: Record<string, any>) => {
				ReadStatus(ResponseHeaders);
			});

			Request.on("data", (Chunk: Buffer | string) => {
				Chunks.push(
					typeof Chunk === "string"
						? Buffer.from(Chunk)
						: Buffer.from(Chunk),
				);
			});

			Request.on("trailers", (Trailers: Record<string, any>) => {
				ReadStatus(Trailers);
			});

			Request.on("error", (Failure: Error) => {
				clearTimeout(Timer);

				Fail(new Error(`Relay:Stream:${Failure.message}`));
			});

			Request.on("end", () => {
				clearTimeout(Timer);

				if (Settled) return;

				if (Status !== "0") {
					Fail(
						new Error(
							`Relay:Status:${Status}:${gRPCMessage(Message) || "unknown"}`,
						),
					);

					return;
				}

				try {
					const Message = Unframe(Buffer.concat(Chunks));

					if (!Message) {
						Fail(new Error("Relay:Response:empty_frame"));

						return;
					}

					const Response = DecodeResponse(Message);

					if (Response.Error) {
						Fail(
							new Error(
								`Relay:Remote:${Response.Error.Code}:${Response.Error.Message}`,
							),
						);

						return;
					}

					const Text = Response.Result.toString("utf8").trim();

					let Value: unknown = undefined;

					if (Text.length > 0) {
						Value = JSON.parse(Text);
					}

					const Finish = (Final: unknown): void => {
						Settled = true;

						try {
							Client.close();
						} catch {}

						Resolve(Final);
					};

					if (WireMethod === "showTextDocument") {
						// Mountain already answered; the editor-id resolver has
						// its own bounded wait, so the RPC timer must not reject
						// while the ext-host editor mirror catches up.
						clearTimeout(Timer);

						void ResolveShowTextDocumentEditor(
							Arguments,

							Value,
						).then(
							(EditorId) => Finish(EditorId),

							() => Finish(undefined),
						);

						return;
					}

					if (
						WireMethod === DropFileDataMethod ||
						LanguageFileDataMethods.has(WireMethod)
					) {
						void DecodeDropFileData(Value).then(
							(Decoded) => Finish(Decoded),

							(Failure: unknown) =>
								Fail(
									Failure instanceof Error
										? Failure
										: new Error(String(Failure)),
								),
						);

						return;
					}

					Finish(Value);
				} catch (Failure: any) {
					Fail(
						Failure instanceof Error
							? Failure
							: new Error(String(Failure)),
					);
				}
			});

			Request.end(Body);
		});
	};
}

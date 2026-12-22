/**
 * # Cocoon/Source/Protocol/Reverse.ts: Mountain/Sky reverse calls into the vanilla extension host.
 *
 * @module Protocol/Reverse
 *
 * ## Contract
 *
 * - `ReverseNotifications` / `ReverseRequests`: tables keyed by the Mountain
 *   method name (the string Sky passes to `cocoon:notify` / `cocoon:request`)
 *   mapping each method to the `ExtHostContext` shape and `$` method on the
 *   hosted vanilla extension host:
 *   - `webview.message` -> `ExtHostWebviews.$onMessage(handle, JSON, { value: [] })`.
 *   - `webview.dispose` -> `ExtHostWebviewPanels.$onDidDisposeWebviewPanel(handle)`
 *     for panel payloads, or `ExtHostWebviewViews.$disposeWebviewView(handle)`
 *     for payloads carrying `viewId`.
 *   - `webview.viewState` -> `ExtHostWebviewPanels.$onDidChangeWebviewPanelViewStates({ [handle]: { active, visible, position } })`
 *     for panel payloads (`viewColumn` is 1-based and converted to the 0-based
 *     `position` the ext host expects), or
 *     `ExtHostWebviewViews.$onDidChangeWebviewViewVisibility(handle, visible)`
 *     for view payloads (`viewId` present).
 *   - `webview.resolveView` -> `ExtHostWebviewViews.$resolveWebviewView(handle, viewId, title, state, cancellationTokenStub)`.
 *   - `progress.cancel` -> `ExtHostProgress.$acceptProgressCanceled(handle)`;
 *     Sky's stringified numeric handles are coerced back to numbers.
 *   - `configuration.changed` -> `ExtHostConfiguration.$acceptConfigurationChanged(configuration, change)`
 *     with the normalized vanilla `IConfigurationInitData` and
 *     `IConfigurationChange` (`{ keys, overrides }`). The payload is
 *     `{ configuration, change }` (also accepts `data` or a bare configuration
 *     object); the last accepted configuration is remembered on the state.
 *   - `configuration.change` -> legacy keys-only senders whose provider write
 *     already sent the full `configuration.changed`: a payload carrying full
 *     configuration data is applied like `configuration.changed`, a keys-only
 *     payload is acknowledged without a second `$acceptConfigurationChanged`.
 *   - `$deltaWorkSpaceFolders` -> `ExtHostWorkspace.$acceptWorkspaceData(workspace, 1)`
 *     (mode 1 = `WorkbenchMode.Editor`, matching `Drive`'s
 *     `$initializeWorkspace` mode). A payload carrying the `workspace` field
 *     uses it directly (folder/configuration URIs normalized to component
 *     records); otherwise the `{ added, removed }` delta is applied to the
 *     workspace seeded once from `LAND_INIT_DATA_FILE`.
 *   - `$activateByEvent` (request) -> `ExtHostExtensionService.$activateByEvent(event, kind)`
 *     for Mountain's lazy-activation requests (`{ activationEvent }`, a bare
 *     string or a positional string; `activationKind` defaults to `0` =
 *     `ActivationKind.Normal`).
 *   - `$deltaExtensions` (request) -> `ExtHostExtensionService.$deltaExtensions(delta)`
 *     for Mountain's `{ toAdd, toRemove }` payloads: extension descriptions
 *     are normalized (`NormalizeExtension`), `addActivationEvents` /
 *     `myToAdd` / `myToRemove` are synthesized when absent, and a full vanilla
 *     `IExtensionDescriptionDelta` is passed through.
 * - `CreateReverse(RPC, ExtHostContext) -> ReverseDispatcher` builds a
 *   stateful dispatcher: `Request(Method, Parameters)` returns the JSON text
 *   for `GenericResponse.Result`, `Notification(Method, Parameters)` resolves
 *   after the proxy call. `DispatchRequest(State, Method, Parameters)` /
 *   `DispatchNotification(State, Method, Parameters)` are the same dispatchers
 *   over an explicit state.
 * - `Parameters` is the JSON text from the gRPC handler; `ParseParameters`
 *   parses it (empty/whitespace -> `undefined`, invalid JSON ->
 *   `GrpcError(InvalidArgument, "Cocoon:Reverse:InvalidJson:<method>")`).
 * - Unknown methods throw `GrpcError(NotFound, "Cocoon:Reverse:UnmappedRequest:<method>")`
 *   or `GrpcError(Unimplemented, "Cocoon:Reverse:UnmappedNotification:<method>")`.
 *   Known-method failures are wrapped as
 *   `GrpcError(Internal, "Cocoon:Reverse:Failed:<method>:<detail>")`.
 * - View visibility/dispose that arrives before `webview.resolveView` is
 *   remembered per handle and applied after `$resolveWebviewView` succeeds, so
 *   Sky's immediate `visible: true` notification never races the resolver.
 * - `extensionHostMessage` is not mapped here; `Main.ts` forwards it raw to the
 *   ext-host sink before consulting this dispatcher.
 *
 * ## Limits
 *
 * - Covers only the methods Sky sends through `cocoon:notify`/`cocoon:request`
 *   (`webview.*`, `progress.cancel`) plus Mountain's configuration and
 *   workspace notifications (`configuration.changed`, `configuration.change`,
 *   `$deltaWorkSpaceFolders`) and the extension-host control requests
 *   (`$activateByEvent`, `$deltaExtensions`). Mountain's legacy shim methods
 *   (`$provideTreeChildren`, `ExtHost*$*`) and Wind's Node-tier channel methods
 *   (`commands:execute`, `localPty:start`) are not ext-host proxies and answer
 *   explicit unmapped errors.
 * - Webview messages are JSON-serialized with an empty buffer list; ArrayBuffer
 *   payloads cannot survive the Tauri JSON boundary.
 * - The `$resolveWebviewView` cancellation token is a minimal stub accepted by
 *   `CancellationToken.isCancellationToken`; the RPC protocol converts it into
 *   a real token on the ext-host side, but no cancellation is forwarded.
 * - `webview.resolveView` title defaults to `""` and state to `undefined` when
 *   absent from the payload (Sky sends only `handle` and `viewId`).
 * - A keys-only `configuration.change` payload is acknowledged without calling
 *   the ext host: the same provider write already sent the full
 *   `configuration.changed`, and a second accept would fire
 *   `onDidChangeConfiguration` twice for one change.
 * - `$deltaWorkSpaceFolders` without a `workspace` field can only be applied
 *   to a workspace seeded from `LAND_INIT_DATA_FILE`; with neither, added
 *   folders create a minimal untitled workspace and an empty delta is a no-op.
 * - State is per dispatcher (per ext-host connection); a new `CreateReverse`
 *   forgets pending view state, the cached configuration and the workspace.
 */

import { GrpcError, GrpcStatus } from "./Server.js";

import {
	NormalizeConfigurationData,
	NormalizeExtension,
	NormalizeUri,
	ReadInitDataFile,
} from "./InitData.js";

/**
 * Minimal cancellation token accepted by the vanilla `RPCProtocol`: it is
 * popped before argument serialization and replaced with a real
 * `CancellationTokenSource` token on the ext-host side.
 */
export const CancellationTokenStub = Object.freeze({
	isCancellationRequested: false,

	onCancellationRequested: () => ({ dispose: () => {} }),
});

/** Pending state for webview views that have not resolved yet. */
export interface ReverseState {

	readonly RPC: any;

	readonly ExtHostContext: any;

	/** Handles whose `$resolveWebviewView` call has succeeded. */
	readonly ResolvedViews: Set<string>;

	/** Visibility notifications that arrived before the view resolved. */
	readonly PendingVisibility: Map<string, boolean>;

	/** Dispose notifications that arrived before the view resolved. */
	readonly PendingDispose: Set<string>;

	/** Last configuration accepted by the ext host (or `undefined`). */
	Configuration: any;

	/** Cached vanilla `IWorkspaceData` (`null` when there is no workspace). */
	Workspace: any;

	/** Whether `Workspace` was seeded from the init-data file. */
	WorkspaceSeeded: boolean;
}

/** One reverse route from a Mountain method to an ext-host proxy call. */
export interface ReverseRoute {

	readonly Kind: "Notification" | "Request";

	/** `ExtHostContext` key or a selector for panel/view payloads. */
	readonly Shape: string | ((Payload: any) => string);

	/** `$` method on the selected proxy or a selector. */
	readonly Proxy: string | ((Payload: any) => string);

	/** Performs the proxy call and returns its result (ignored for notifications). */
	readonly Run: (Payload: any, State: ReverseState) => Promise<unknown> | unknown;
}

/** Resolves one `ExtHostContext` shape through `RPC.getProxy`. */
function ProxyOf(State: ReverseState, Shape: string): any {

	const Identifier = State.ExtHostContext?.[Shape];

	if (!Identifier) {
		throw new GrpcError(
			GrpcStatus.Unavailable,

			`Cocoon:Reverse:Context:Missing:${Shape}`,
		);
	}

	return State.RPC.getProxy(Identifier);
}

/** Builds a route that calls one proxy method with `Build`'s arguments. */
function CallRoute(
	Kind: "Notification" | "Request",

	Shape: string,

	Proxy: string,

	Build: (Payload: any, State: ReverseState) => unknown[],
): ReverseRoute {

	return {
		Kind,

		Proxy,

		Run: async (Payload: any, State: ReverseState) => {
			const Target = ProxyOf(State, Shape);

			return Target[Proxy](...Build(Payload, State));
		},

		Shape,
	};
}

/** Parses the gRPC handler's JSON parameter text. */
export function ParseParameters(Parameters: string, Method: string): any {

	if (typeof Parameters !== "string" || Parameters.trim().length === 0) {
		return undefined;
	}

	try {
		return JSON.parse(Parameters);
	} catch {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidJson:${Method}`,
		);
	}
}

/** Extracts a non-empty webview handle from a payload. */
function HandleOf(Payload: any, Method: string): string | number {

	const Handle = Payload?.handle;

	if (
		(typeof Handle !== "string" && typeof Handle !== "number") ||
		(typeof Handle === "string" && Handle.length === 0) ||
		(typeof Handle === "number" && !Number.isFinite(Handle))
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return Handle;
}

/** Whether a payload addresses a webview view (it carries `viewId`). */
function HasViewId(Payload: any): boolean {

	const ViewId = Payload?.viewId;

	return (
		(typeof ViewId === "string" || typeof ViewId === "number") &&
		String(ViewId).length > 0
	);
}

/** Extracts the view id from a payload (`viewId`, falling back to `viewType`). */
function ViewIdOf(Payload: any, Method: string): string {

	const ViewId = Payload?.viewId ?? Payload?.viewType;

	if (
		(typeof ViewId !== "string" && typeof ViewId !== "number") ||
		String(ViewId).length === 0
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingViewId:${Method}`,
		);
	}

	return String(ViewId);
}

/** Extracts a progress handle, coercing Sky's stringified numeric handles. */
function ProgressHandleOf(Payload: any, Method: string): string | number {

	const Raw = Payload?.handle ?? Payload?.id;

	if (typeof Raw === "number" && Number.isFinite(Raw)) {
		return Raw;
	}

	if (typeof Raw !== "string" || Raw.length === 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return /^\d+$/.test(Raw) ? Number(Raw) : Raw;
}

/** Serializes one webview message for `$onMessage`'s JSON argument. */
function SerializeMessage(Message: unknown): string {

	try {
		const Text = JSON.stringify(Message);

		return Text === undefined ? "null" : Text;
	} catch {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			"Cocoon:Reverse:Message:Unserializable",
		);
	}
}

/** Computes the 0-based `EditorGroupColumn` for a panel view state. */
function PanelPosition(Payload: any): number {

	if (typeof Payload?.position === "number" && Payload.position >= 0) {
		return Payload.position;
	}

	if (typeof Payload?.viewColumn === "number" && Payload.viewColumn >= 1) {
		return Payload.viewColumn - 1;
	}

	return 0;
}

/** `WorkbenchMode.Editor`, the mode `Drive` passes to `$initializeWorkspace`. */
const WorkspaceMode = 1;

/** Extracts a full, normalized `IConfigurationInitData` from a payload. */
function ConfigurationDataOf(Payload: any): any {

	const Candidate =
		Payload?.configuration ??
		Payload?.data ??
		(Payload &&
		typeof Payload === "object" &&
		!Array.isArray(Payload) &&
		(Payload.defaults !== undefined ||
			Payload.userLocal !== undefined ||
			Payload.workspace !== undefined)
			? Payload
			: undefined);

	if (
		!Candidate ||
		typeof Candidate !== "object" ||
		Array.isArray(Candidate)
	) {
		return undefined;
	}

	return NormalizeConfigurationData(Candidate);
}

/** Extracts a vanilla `IConfigurationChange` (`{ keys, overrides }`). */
function ConfigurationChangeOf(Payload: any): {

	keys: any[];

	overrides: any[];
} {

	const Change = Payload?.change;

	const Keys = Array.isArray(Change?.keys)

		? Change.keys
		: Array.isArray(Payload?.keys)

			? Payload.keys
			: [];

	const Overrides = Array.isArray(Change?.overrides)

		? Change.overrides
		: Array.isArray(Payload?.overrides)

			? Payload.overrides
			: [];

	return { keys: [...Keys], overrides: [...Overrides] };
}

/** Normalizes one workspace folder wire entry (`{ index, name, uri }`). */
function NormalizeWorkspaceFolder(Folder: any): any {

	if (!Folder || typeof Folder !== "object") return Folder;

	return {
		...Folder,

		index: typeof Folder.index === "number" ? Folder.index : 0,

		name: typeof Folder.name === "string" ? Folder.name : "",

		uri: NormalizeUri(Folder.uri),
	};
}

/** Normalizes a vanilla `IWorkspaceData` payload (`null` when absent). */
function NormalizeWorkspaceData(Data: any): any {

	if (!Data || typeof Data !== "object" || Array.isArray(Data)) return null;

	const Workspace: any = { ...Data };

	Workspace.folders = Array.isArray(Workspace.folders)

		? Workspace.folders.map(NormalizeWorkspaceFolder)

		: [];

	if (typeof Workspace.configuration === "string") {
		Workspace.configuration = NormalizeUri(Workspace.configuration);
	}

	return Workspace;
}

/** Stable comparison key for a URI component record or string. */
function UriKey(Value: any): string {

	const Uri = NormalizeUri(Value);

	if (!Uri || typeof Uri !== "object") return String(Uri);

	return `${Uri.scheme ?? ""}://${Uri.authority ?? ""}${Uri.path ?? ""}`;
}

/** Returns the workspace cached on `State`, seeding it once from init data. */
function SeededWorkspace(State: ReverseState): any {

	if (!State.WorkspaceSeeded) {
		State.WorkspaceSeeded = true;

		try {
			const InitData = ReadInitDataFile();

			State.Workspace = NormalizeWorkspaceData(
				InitData?.workspace ?? null,
			);
		} catch {
			State.Workspace = null;
		}
	}

	return State.Workspace;
}

/** Computes the full `IWorkspaceData` for a `$deltaWorkSpaceFolders` payload. */
function WorkspaceDataOf(Payload: any, State: ReverseState): any {

	if (
		Payload &&
		Object.prototype.hasOwnProperty.call(Payload, "workspace")
	) {
		return NormalizeWorkspaceData(Payload.workspace);
	}

	const Current = SeededWorkspace(State);

	const Removed = new Set<string>(
		(Array.isArray(Payload?.removed) ? Payload.removed : []).map(
			(Folder: any) => UriKey(Folder?.uri),
		),
	);

	const Folders: any[] = (Array.isArray(Current?.folders)
		? Current.folders
		: []
	)
		.filter((Folder: any) => !Removed.has(UriKey(Folder?.uri)))
		.map((Folder: any) => ({ ...Folder }));

	const Existing = new Set<string>(
		Folders.map((Folder: any) => UriKey(Folder.uri)),
	);

	for (const Added of Array.isArray(Payload?.added)
		? Payload.added
		: []) {
		const Folder = NormalizeWorkspaceFolder(Added);

		const Key = UriKey(Folder?.uri);

		if (Existing.has(Key)) continue;

		Existing.add(Key);

		Folders.push(Folder);
	}

	Folders.forEach((Folder: any, Index: number) => {
		Folder.index = Index;
	});

	if (!Current && Folders.length === 0) return null;

	const Base = Current ?? {};

	return NormalizeWorkspaceData({
		...Base,

		configuration: Base.configuration ?? null,

		folders: Folders,

		id: Base.id ?? "",

		isUntitled: Base.isUntitled ?? true,

		name: Base.name ?? Folders[0]?.name ?? "",

		transient: Base.transient ?? false,
	});
}

/** Normalizes one extension identifier to `{ _lower, value }`. */
function NormalizeIdentifier(Each: any): any {

	if (typeof Each === "string") {
		return { _lower: Each.toLowerCase(), value: Each };
	}

	if (Each && typeof Each === "object") {
		const Value = String(Each.value ?? Each.Value ?? "");

		return {
			...Each,

			_lower: String(
				Each._lower ?? Each.Lower ?? Value.toLowerCase(),
			),

			value: Value,
		};
	}

	return Each;
}

/** Builds the vanilla `IExtensionDescriptionDelta` for `$deltaExtensions`. */
function ExtensionDeltaOf(Payload: any): any {

	const ToAdd = (Array.isArray(Payload?.toAdd)
		? Payload.toAdd
		: []
	).map(NormalizeExtension);

	const ToRemove = (Array.isArray(Payload?.toRemove)
		? Payload.toRemove
		: []
	).map(NormalizeExtension);

	const AddActivationEvents: Record<string, string[]> =
		Payload?.addActivationEvents &&
		typeof Payload.addActivationEvents === "object" &&
		!Array.isArray(Payload.addActivationEvents)

			? { ...Payload.addActivationEvents }

			: {};

	for (const Extension of ToAdd) {
		const Key = String(
			Extension?.identifier?._lower ??
				Extension?.identifier?.value ??
				"",
		).toLowerCase();

		if (Key && !Array.isArray(AddActivationEvents[Key])) {
			AddActivationEvents[Key] = Array.isArray(
				Extension?.activationEvents,
			)

				? Extension.activationEvents
				: [];
		}
	}

	const MyToAdd = Array.isArray(Payload?.myToAdd)

		? Payload.myToAdd.map(NormalizeIdentifier).filter(Boolean)

		: ToAdd.map((Extension: any) => Extension?.identifier).filter(
				Boolean,
			);

	const MyToRemove = Array.isArray(Payload?.myToRemove)

		? Payload.myToRemove.map(NormalizeIdentifier).filter(Boolean)

		: ToRemove.map((Extension: any) => Extension?.identifier).filter(
				Boolean,
			);

	return {
		addActivationEvents: AddActivationEvents,

		myToAdd: MyToAdd,

		myToRemove: MyToRemove,

		toAdd: ToAdd,

		toRemove: ToRemove,

		versionId: Number.isFinite(Payload?.versionId)

			? Payload.versionId
			: 0,
	};
}

/** Extracts the activation event from a `$activateByEvent` payload. */
function ActivationEventOf(Payload: any): string {

	const Event =
		typeof Payload === "string"
			? Payload
			: typeof Payload?.activationEvent === "string"
				? Payload.activationEvent
				: typeof Payload?.[0] === "string"
					? Payload[0]
					: undefined;

	if (!Event) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			"Cocoon:Reverse:MissingActivationEvent:$activateByEvent",
		);
	}

	return Event;
}

/** Extracts the activation kind (`0` Normal, `1` Immediate; default `0`). */
function ActivationKindOf(Payload: any): number {

	const Kind =
		Payload && typeof Payload === "object"
			? Payload.activationKind
			: undefined;

	return typeof Kind === "number" && Number.isFinite(Kind) ? Kind : 0;
}

/** Reverse notification table keyed by Mountain method name. */
export const ReverseNotifications: Readonly<
	Record<string, ReverseRoute>
> = {

	"$deltaWorkSpaceFolders": {
		Kind: "Notification",

		Proxy: "$acceptWorkspaceData",

		Run: async (Payload: any, State: ReverseState) => {
			const Workspace = WorkspaceDataOf(Payload, State);

			State.Workspace = Workspace;

			State.WorkspaceSeeded = true;

			const ExtHostWorkspace = ProxyOf(State, "ExtHostWorkspace");

			await ExtHostWorkspace.$acceptWorkspaceData(
				Workspace,

				WorkspaceMode,
			);

			return undefined;
		},

		Shape: "ExtHostWorkspace",
	},

	"configuration.change": {
		Kind: "Notification",

		Proxy: "$acceptConfigurationChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Data = ConfigurationDataOf(Payload);

			if (!Data) {
				// Legacy keys-only sender: the provider write already sent
				// the full `configuration.changed`, so acknowledge without a
				// second accept/event.
				return undefined;
			}

			State.Configuration = Data;

			const Configuration = ProxyOf(State, "ExtHostConfiguration");

			await Configuration.$acceptConfigurationChanged(
				Data,

				ConfigurationChangeOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	},

	"configuration.changed": {
		Kind: "Notification",

		Proxy: "$acceptConfigurationChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Data =
				ConfigurationDataOf(Payload) ?? State.Configuration;

			if (!Data) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingConfiguration:configuration.changed",
				);
			}

			State.Configuration = Data;

			const Configuration = ProxyOf(State, "ExtHostConfiguration");

			await Configuration.$acceptConfigurationChanged(
				Data,

				ConfigurationChangeOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	},

	"progress.cancel": CallRoute(
		"Notification",

		"ExtHostProgress",

		"$acceptProgressCanceled",

		(Payload: any) => [ProgressHandleOf(Payload, "progress.cancel")],
	),

	"webview.dispose": {
		Kind: "Notification",

		Proxy: (Payload: any) =>
			HasViewId(Payload)

				? "$disposeWebviewView"
				: "$onDidDisposeWebviewPanel",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "webview.dispose";

			const Handle = HandleOf(Payload, Method);

			const Key = String(Handle);

			if (HasViewId(Payload)) {
				if (!State.ResolvedViews.has(Key)) {
					State.PendingDispose.add(Key);

					State.PendingVisibility.delete(Key);

					return undefined;
				}

				const Views = ProxyOf(State, "ExtHostWebviewViews");

				await Views.$disposeWebviewView(Handle);

				State.ResolvedViews.delete(Key);

				State.PendingVisibility.delete(Key);

				State.PendingDispose.delete(Key);

				return undefined;
			}

			const Panels = ProxyOf(State, "ExtHostWebviewPanels");

			await Panels.$onDidDisposeWebviewPanel(Handle);

			return undefined;
		},

		Shape: (Payload: any) =>
			HasViewId(Payload) ? "ExtHostWebviewViews" : "ExtHostWebviewPanels",
	},

	"webview.message": CallRoute(
		"Notification",

		"ExtHostWebviews",

		"$onMessage",

		(Payload: any) => [
			HandleOf(Payload, "webview.message"),

			SerializeMessage(Payload?.message),

			{ value: [] },
		],
	),

	"webview.viewState": {
		Kind: "Notification",

		Proxy: (Payload: any) =>
			HasViewId(Payload)

				? "$onDidChangeWebviewViewVisibility"
				: "$onDidChangeWebviewPanelViewStates",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = HandleOf(Payload, "webview.viewState");

			const Visible = Boolean(Payload?.visible);

			if (HasViewId(Payload)) {
				const Key = String(Handle);

				if (!State.ResolvedViews.has(Key)) {
					State.PendingVisibility.set(Key, Visible);

					return undefined;
				}

				const Views = ProxyOf(State, "ExtHostWebviewViews");

				await Views.$onDidChangeWebviewViewVisibility(Handle, Visible);

				return undefined;
			}

			const Panels = ProxyOf(State, "ExtHostWebviewPanels");

			await Panels.$onDidChangeWebviewPanelViewStates({
				[String(Handle)]: {
					active: Boolean(Payload?.active),

					position: PanelPosition(Payload),

					visible: Visible,
				},
			});

			return undefined;
		},

		Shape: (Payload: any) =>
			HasViewId(Payload) ? "ExtHostWebviewViews" : "ExtHostWebviewPanels",
	},
};

/** Reverse request table keyed by Mountain method name. */
export const ReverseRequests: Readonly<Record<string, ReverseRoute>> = {

	"$activateByEvent": {
		Kind: "Request",

		Proxy: "$activateByEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const Event = ActivationEventOf(Payload);

			const ExtensionService = ProxyOf(
				State,

				"ExtHostExtensionService",
			);

			await ExtensionService.$activateByEvent(
				Event,

				ActivationKindOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostExtensionService",
	},

	"$deltaExtensions": {
		Kind: "Request",

		Proxy: "$deltaExtensions",

		Run: async (Payload: any, State: ReverseState) => {
			const ExtensionService = ProxyOf(
				State,

				"ExtHostExtensionService",
			);

			await ExtensionService.$deltaExtensions(
				ExtensionDeltaOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostExtensionService",
	},

	"webview.resolveView": {
		Kind: "Request",

		Proxy: "$resolveWebviewView",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "webview.resolveView";

			const Handle = HandleOf(Payload, Method);

			const ViewId = ViewIdOf(Payload, Method);

			const Title =
				typeof Payload?.title === "string" ? Payload.title : "";

			const StateValue = Payload?.state;

			const Views = ProxyOf(State, "ExtHostWebviewViews");

			await Views.$resolveWebviewView(
				Handle,

				ViewId,

				Title,

				StateValue,

				CancellationTokenStub,
			);

			const Key = String(Handle);

			State.ResolvedViews.add(Key);

			if (State.PendingDispose.delete(Key)) {
				State.PendingVisibility.delete(Key);

				await Views.$disposeWebviewView(Handle);

				State.ResolvedViews.delete(Key);

				return undefined;
			}

			const PendingVisible = State.PendingVisibility.get(Key);

			if (PendingVisible !== undefined) {
				State.PendingVisibility.delete(Key);

				await Views.$onDidChangeWebviewViewVisibility(
					Handle,

					PendingVisible,
				);
			}

			return undefined;
		},

		Shape: "ExtHostWebviewViews",
	},
};

/** Bound reverse dispatcher for one ext-host RPC connection. */
export interface ReverseDispatcher {

	Request(Method: string, Parameters: string): Promise<string>;

	Notification(Method: string, Parameters: string): Promise<void>;
}

/** Wraps a handler failure while preserving explicit `GrpcError`s. */
function WrapFailure(Method: string, Failure: unknown): GrpcError {

	if (Failure instanceof GrpcError) {
		return Failure;
	}

	const Detail =
		Failure instanceof Error ? Failure.message : String(Failure);

	return new GrpcError(
		GrpcStatus.Internal,

		`Cocoon:Reverse:Failed:${Method}:${Detail}`,
	);
}

/** Creates the state used by the reverse dispatcher. */
function CreateState(RPC: any, ExtHostContext: any): ReverseState {

	return {
		Configuration: undefined,

		ExtHostContext,

		PendingDispose: new Set<string>(),

		PendingVisibility: new Map<string, boolean>(),

		RPC,

		ResolvedViews: new Set<string>(),

		Workspace: undefined,

		WorkspaceSeeded: false,
	};
}

/** Dispatches one request; returns the JSON text for `GenericResponse.Result`. */
export async function DispatchRequest(
	State: ReverseState,

	Method: string,

	Parameters: string,
): Promise<string> {

	const Route = ReverseRequests[Method];

	if (!Route) {
		throw new GrpcError(
			GrpcStatus.NotFound,

			`Cocoon:Reverse:UnmappedRequest:${Method}`,
		);
	}

	const Payload = ParseParameters(Parameters, Method);

	try {
		const Result = await Route.Run(Payload, State);

		return JSON.stringify(Result ?? null);
	} catch (Failure: unknown) {
		throw WrapFailure(Method, Failure);
	}
}

/** Dispatches one notification; resolves after the ext-host proxy call. */
export async function DispatchNotification(
	State: ReverseState,

	Method: string,

	Parameters: string,
): Promise<void> {

	const Route = ReverseNotifications[Method];

	if (!Route) {
		throw new GrpcError(
			GrpcStatus.Unimplemented,

			`Cocoon:Reverse:UnmappedNotification:${Method}`,
		);
	}

	const Payload = ParseParameters(Parameters, Method);

	try {
		await Route.Run(Payload, State);
	} catch (Failure: unknown) {
		throw WrapFailure(Method, Failure);
	}
}

/** Creates a bound reverse dispatcher for `RPC` and `ExtHostContext`. */
export function CreateReverse(
	RPC: any,

	ExtHostContext: any,
): ReverseDispatcher {

	if (!RPC || typeof RPC.getProxy !== "function") {
		throw new GrpcError(
			GrpcStatus.Unavailable,

			"Cocoon:Reverse:Rpc:Unavailable",
		);
	}

	const State = CreateState(RPC, ExtHostContext);

	return {
		Notification: (Method: string, Parameters: string) =>
			DispatchNotification(State, Method, Parameters),

		Request: (Method: string, Parameters: string) =>
			DispatchRequest(State, Method, Parameters),
	};
}

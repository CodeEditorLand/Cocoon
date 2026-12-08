/**
 * @module Services/Handler/NotificationHandler
 * @description
 * Fan-out for Mountain → Cocoon notifications. Every incoming method is
 * translated into a domain event on either the shared `Emitter` (reached
 * by `createFileSystemWatcher`, `createWebviewPanel`, etc.) or the
 * `WorkspaceEventEmitter` (reached by `onDidChange*TextDocument*` and the
 * workspace-folder subscriber chain).
 *
 * ## Channels
 *
 * | Emitter                  | Events                                                         |
 * | ------------------------ | -------------------------------------------------------------- |
 * | `Emitter`                | `extensionChanged`, `configurationChanged`, `windowFocused`, `windowBlurred`, `systemShutdown`, `webview.message:<handle>`, `webview.dispose:<handle>`, `webview.viewState:<handle>`, `fileWatcher:<handle>`, `debug.didStartSession`, `debug.didTerminateSession`, `debug.didChangeActiveSession`, `debug.didReceiveCustomEvent`, `debug.didChangeBreakpoints`, `debug.didChangeActiveStackItem`, `customEditor.saveDocument`, `customEditor.saveDocumentAs`, `customEditor.revertCustomDocument`, `customEditor.backupCustomDocument`, `customEditor.willSaveCustomDocument`, `customEditor.didChangeCustomDocument`, `unknownNotification` |
 * | `WorkspaceEventEmitter`  | `didOpenTextDocument`, `didChangeTextDocument`, `didCloseTextDocument`, `didSaveTextDocument` |
 *
 * ## Why two emitters
 *
 * Text-document events are high-volume (one per keystroke when an
 * extension is in `onDidChangeTextDocument`) and have a distinct
 * subscriber population - they must not block on
 * extension-lifecycle listeners. Keeping them on a dedicated emitter
 * bounds the worst-case fan-out cost.
 *
 * ## Subscription contracts
 *
 * All emitters use Node's built-in `EventEmitter`. Subscribers added via
 * the vscode API shims (in `Handler/VscodeAPI/*`) return a VS Code
 * `Disposable` whose `dispose()` calls `Emitter.removeListener`. The
 * per-event memory leak check (`MaxListeners`) is left at the Node
 * default (10) - extensions that register >10 listeners receive a
 * runtime warning and should rethink their design.
 *
 * ## Unknown methods
 *
 * Methods that do not match any case land in the `default` arm, are
 * printed to `process.stdout` (survives esbuild's `drop: ["console"]`
 * in production), and re-emitted as `unknownNotification` so a plugin
 * / telemetry listener can surface the gap.
 */

import type { EventEmitter } from "events";

import { CocoonDevLog } from "../../Dev/Log.js";
import type { HandlerContext } from "../Handler/Context.js";
import * as WindowNamespaceModule from "../VscodeAPI/Window/Namespace.js";

type WorkspaceFolderWire = {
	uri?: string;

	name?: string;

	index?: number;
};

type WorkspaceDeltaPayload = {
	added?: WorkspaceFolderWire[];

	removed?: WorkspaceFolderWire[];
};

/**
 * Atom I3 - last-resort uncaught-exception handler.
 *
 * `PatchProcess/` used to register one via an Effect, but esbuild
 * tree-shook that path out of `Cocoon/Main.js` (a bundle scan found zero
 * `uncaughtException` strings) and the subsystem has since been deleted
 * outright. Without a handler, Node's default is log-and-exit-1, which is
 * exactly how we've been losing Cocoon when the built-in `gulp` extension
 * throws on workspace folder changes.
 *
 * This module-level registration is intentionally colocated with the
 * notification dispatch because that's where the explosive event cascades
 * fan out to extension callbacks. One handler is enough - Node dedupes via
 * reference and we only register once per process.
 */
type URIObject = {
	scheme: string;

	authority: string;

	path: string;

	query: string;

	fragment: string;

	fsPath: string;

	toString(): string;
};

// Real `URI` class from the workbench bundle, imported lazily so an import
// failure can never take down this module's load (a top-level `await import`
// here previously either crashed the module or silently downgraded every
// workspace URI to a stub - `URI.isUri()` then returned false inside
// vscode.git). The import is cached in a module-level promise; while it is
// pending or after it fails, `HydrateUri` falls back to `MakeUriStub` and a
// one-time CocoonDevLog warn records the degradation.
let LazyURI: { parse: (Raw: string) => URIObject } | undefined;

let LazyURIImport: Promise<void> | undefined;

let WarnedLazyURIUnavailable = false;

const WarnLazyURIUnavailable = (Reason: string): void => {
	if (WarnedLazyURIUnavailable) return;

	WarnedLazyURIUnavailable = true;

	CocoonDevLog(
		"uri-hydrate",

		`real URI class unavailable (${Reason}) - URIs degrade to stub objects`,
	);
};

const EnsureLazyURI = (): void => {
	if (LazyURI || LazyURIImport) return;

	LazyURIImport =
		import("@codeeditorland/output/Target/Microsoft/VSCode/vs/base/common/uri.js")
			.then((Module) => {
				const Candidate = (
					Module as { URI?: { parse: (Raw: string) => URIObject } }
				).URI;

				if (Candidate && typeof Candidate.parse === "function") {
					LazyURI = Candidate;
				} else {
					WarnLazyURIUnavailable(
						"module loaded without a URI export",
					);
				}
			})
			.catch((Error) => {
				WarnLazyURIUnavailable(
					Error instanceof globalThis.Error
						? Error.message
						: String(Error),
				);
			});
};

// Warm the cache at module load (non-blocking) so the pending-import window
// where HydrateURI must hand out stubs is as short as possible.
EnsureLazyURI();

// Minimal stub for when LazyURI.parse is unavailable (import failed or not
// yet resolved). Enough shape for extensions to call fsPath / toString().
const MakeURIStub = (Raw: string): URIObject => {
	const Path = Raw.replace(/^file:\/\//, "");
	return {
		scheme: Raw.startsWith("file://") ? "file" : "unknown",
		authority: "",
		path: Path,
		query: "",
		fragment: "",
		fsPath: Path,
		toString: () => Raw,
	};
};

const HydrateURI = (Raw: string | URIObject | undefined): URIObject | null => {
	EnsureLazyURI();

	if (!Raw) return null;
	if (typeof Raw === "string") {
		if (!LazyURI) {
			// Import still pending or failed - degrade to a stub so the
			// folder is not silently dropped from the workspace list.
			WarnLazyURIUnavailable("import pending or failed at parse time");

			return MakeURIStub(Raw);
		}

		try {
			return LazyURI.parse(Raw);
		} catch {
			// Parse error - fall back to a stub so the folder is not
			// silently dropped from the workspace list.
			return MakeURIStub(Raw);
		}
	}
	// Already a URI-shaped object - check for the critical getters extensions
	// rely on (`fsPath`, `toString`). If present, use as-is; otherwise try to
	// reparse via `toString()`.
	if (
		typeof Raw.toString === "function" &&
		typeof (Raw as URIObject).fsPath === "string"
	)
		return Raw;
	try {
		const RawStr =
			Raw.toString !== Object.prototype.toString
				? Raw.toString()
				: (Raw as any).scheme && (Raw as any).path
					? `${(Raw as any).scheme}://${(Raw as any).authority ?? ""}${(Raw as any).path}`
					: null;

		if (!RawStr) return null;

		if (!LazyURI) {
			WarnLazyURIUnavailable("import pending or failed at parse time");

			return MakeURIStub(RawStr);
		}

		return LazyURI.parse(RawStr);
	} catch {
		const FallbackStr =
			Raw.toString !== Object.prototype.toString
				? Raw.toString()
				: (Raw as any).scheme && (Raw as any).path
					? `${(Raw as any).scheme}://${(Raw as any).authority ?? ""}${(Raw as any).path}`
					: null;

		return FallbackStr ? MakeURIStub(FallbackStr) : null;
	}
};

// Register once at module load so any sync throw inside a listener chain
// cannot nuke the extension host.
if (
	!(process as { _landUncaughtHandlerInstalled?: boolean })
		._landUncaughtHandlerInstalled
) {
	process.on("uncaughtException", (Error) => {
		try {
			const Stack =
				Error instanceof globalThis.Error
					? Error.stack?.split("\n").slice(0, 6).join(" | ")
					: String(Error);

			process.stdout.write(
				`[LandFix:UncaughtException] ${Stack ?? "unknown"}\n`,
			);
		} catch {}
	});
	process.on("unhandledRejection", (Reason) => {
		try {
			const Stack =
				Reason instanceof globalThis.Error
					? Reason.stack?.split("\n").slice(0, 6).join(" | ")
					: String(Reason);

			// Benign first-boot probes: extensions read state files that
			// don't exist on a fresh profile (vim's `.registers`, gitlens
			// launchpad cache, copilot session state). The
			// `[LandFix:UnhandledRejection]` log is intended for *real*
			// crashes - downgrade per-extension lazy-creation ENOENTs +
			// known extension-internal type errors to
			// `landfix-rejection-verbose` so `Trace=short` runs
			// only surface unexpected rejections.
			const Text = Stack ?? "unknown";

			const IsBenignEnoent =
				Text.includes("ENOENT") &&
				(Text.includes("/.registers") ||
					Text.includes("/globalStorage/") ||
					Text.includes("/workspaceStorage/") ||
					Text.includes("/User/snippets") ||
					Text.includes("/User/prompts") ||
					Text.includes("/User/keybindings.json") ||
					Text.includes("aiGeneratedWorkspaces.json") ||
					Text.includes("languageDetectionWorkerCache.json"));

			// Extension-internal bugs: an extension's own code throws a
			// TypeError whose stack lives entirely under an extension
			// install root (`~/.fiddee/extensions/<extId>/`,
			// `~/.land/extensions/<extId>/`, or the bundled
			// `Dependency/.../extensions/<extId>/`). These are NOT Land
			// bugs - the extension would throw on stock VS Code too,
			// it's just visible because Cocoon catches every rejection.
			// Classified structurally (not via an extension-ID allowlist,
			// which masked shim regressions inside listed extensions):
			// benign requires EVERY path-bearing frame to sit inside an
			// extension directory AND no frame to touch Cocoon's own
			// source or compiled bundle (`…/Cocoon/Main.js`).
			// Node-internal and `<anonymous>` frames are neutral.
			const FrameLines = Text.split(" | ")
				.map((Line) => Line.trim())
				.filter((Line) => Line.startsWith("at "));

			const IsExtensionFramePath = (Line: string): boolean =>
				Line.includes("/.fiddee/extensions/") ||
				Line.includes("/.land/extensions/") ||
				Line.includes("/extensions/");

			const IsCocoonFramePath = (Line: string): boolean =>
				Line.includes("/Cocoon/") || Line.includes("@codeeditorland/");

			const IsNeutralFramePath = (Line: string): boolean =>
				Line.includes("node:") ||
				Line.includes("<anonymous>") ||
				!Line.includes("/");

			const PathFrames = FrameLines.filter(
				(Line) => !IsNeutralFramePath(Line),
			);

			const HasExtensionFrame =
				PathFrames.length > 0 &&
				!PathFrames.some(IsCocoonFramePath) &&
				PathFrames.every(IsExtensionFramePath);

			const IsBenignExtensionTypeError =
				HasExtensionFrame &&
				(Text.includes("TypeError: Cannot read properties of null") ||
					Text.includes(
						"TypeError: Cannot read properties of undefined",
					) ||
					Text.includes("TypeError: Cannot set properties of null") ||
					Text.includes(
						"TypeError: Cannot set properties of undefined",
					) ||
					Text.includes("is not a function") ||
					Text.includes("is not iterable"));

			const IsBenign = IsBenignEnoent || IsBenignExtensionTypeError;

			const Tag = IsBenign
				? "LandFix:UnhandledRejection:Verbose"
				: "LandFix:UnhandledRejection";

			if (
				IsBenign &&
				!process.env["Trace"]?.includes("landfix-rejection-verbose")
			) {
				return;
			}

			process.stdout.write(`[${Tag}] ${Text}\n`);
		} catch {}
	});
	(
		process as { _landUncaughtHandlerInstalled?: boolean }
	)._landUncaughtHandlerInstalled = true;
	try {
		process.stdout.write(
			"[LandFix:UncaughtHandlers] uncaughtException + unhandledRejection handlers installed at NotificationHandler module load\n",
		);
	} catch {}
}

/**
 * Apply a `$deltaWorkspaceFolders` payload to the cached InitWorkspace snapshot
 * so subsequent synchronous reads of `vscode.workspace.workspaceFolders`
 * reflect the mutation. `Context.ExtensionHostInitData.workspace.folders` is
 * the list the WorkspaceNamespace shim captures at construction time; mutating
 * it in place preserves the reference so extensions that cached the array at
 * activation still observe the new folders.
 *
 * Returns the final merged folder list for downstream consumers (e.g. the
 * workspaceContains re-activation scan in BATCH-15).
 */
const ApplyWorkspaceDelta = (
	Context: HandlerContext,

	Payload: WorkspaceDeltaPayload,
): WorkspaceFolderWire[] => {
	const Added = Payload?.added ?? [];
	const Removed = Payload?.removed ?? [];
	const RemovedUris = new Set<string>(
		Removed.map((Folder) => Folder?.uri ?? "").filter(
			(Uri) => Uri.length > 0,
		),
	);

	const InitialData = (Context.ExtensionHostInitData ??= {});
	const Workspace = (InitialData.workspace ??=
		InitialData.workspaceData ?? {});
	const Existing: WorkspaceFolderWire[] = Array.isArray(Workspace.folders)
		? (Workspace.folders as WorkspaceFolderWire[])
		: [];

	const Kept = Existing.filter(
		(Folder) => !RemovedUris.has(Folder?.uri ?? ""),
	);
	const ExistingUris = new Set<string>(
		Kept.map((Folder) => Folder?.uri ?? "").filter((Uri) => Uri.length > 0),
	);
	for (const Candidate of Added) {
		const Uri = Candidate?.uri ?? "";

		if (Uri.length === 0 || ExistingUris.has(Uri)) continue;

		Kept.push(Candidate);

		ExistingUris.add(Uri);
	}
	// Re-index so the exposed list stays VS Code-compatible.
	for (let Index = 0; Index < Kept.length; Index += 1) {
		Kept[Index] = { ...Kept[Index], index: Index };
	}
	Workspace.folders = Kept;
	// Workspace.workspaceData mirror for consumers that read the alternate
	// shape - keep them in sync so no extension reads stale state.
	InitialData.workspaceData = Workspace;
	// Null the hydrated-folder memo the WorkspaceNamespace getter caches on
	// Context so the next `workspace.workspaceFolders` read re-hydrates from
	// the mutated list.
	(Context as { __workspaceFoldersMemo?: unknown }).__workspaceFoldersMemo =
		undefined;
	// `workspace.name` is derived from the first folder when the workspace has
	// not been explicitly named. Refresh it so it survives open/close cycles.
	if (typeof Workspace.name !== "string" || Workspace.name.length === 0) {
		const First = Kept[0];

		if (First?.name) Workspace.name = First.name;
	}
	return Kept;
};

/**
 * Invoke every listener for `Event` individually, isolating each from the
 * others with try/catch. Node's default `emitter.emit()` calls listeners
 * synchronously in registration order and rethrows the first one that
 * throws - which skips every subsequent listener AND propagates the
 * error up, crashing the extension host when an extension's listener
 * has an uncaught bug.
 *
 * Atom I2 (2026-04-21): the built-in `gulp` extension's
 * `TaskDetector.updateWorkspaceFolders` throws
 * `ERR_INVALID_ARG_TYPE` (`path.join(undefined, …)`) whenever the
 * workspace transitions from empty to one-folder. Without SafeEmit,
 * that kills Cocoon with exit code 1 - every extension dies, and the
 * whole post-folder-open experience silently breaks.
 *
 * We cannot patch `extensions/gulp/out/main.js` (VS Code source) so the
 * isolation has to live at the emitter level. Per-listener try/catch is
 * the minimum change that preserves ordering and lets subsequent
 * listeners run when an upstream one throws.
 */
const SafeEmit = (
	Source: EventEmitter | undefined,

	Event: string,

	Payload: unknown,
): void => {
	if (!Source) return;
	const Listeners = Source.listeners(Event);
	if (Listeners.length === 0) return;
	for (const Listener of Listeners) {
		try {
			(Listener as (..._Args: unknown[]) => void)(Payload);
		} catch (Caught) {
			const Err = Caught as { message?: string; stack?: string };

			const Summary =
				typeof Err?.stack === "string"
					? Err.stack.split("\n").slice(0, 3).join(" | ")
					: typeof Err?.message === "string"
						? Err.message
						: String(Caught);

			try {
				process.stdout.write(
					`[LandFix:SafeEmit] listener for "${Event}" threw: ${Summary}\n`,
				);
			} catch {}
		}
	}
};

/**
 * Build a `vscode.TextDocument`-shaped shim backed by `DocumentContentCache`.
 *
 * Used by every notification path that needs to fabricate a document on
 * demand because Mountain only sent URIs (e.g. `$acceptVisibleEditorsChanged`,
 * `$acceptVisibleRangesChanged`, `$acceptTextEditorOptionsChanged`). The
 * shim implements every method built-in extensions reach for inside
 * `applyDecorations` / `onDidChangeVisibleTextEditors` callbacks - notably
 * `getText`, `lineAt`, `positionAt`, `offsetAt`, `getWordRangeAtPosition`.
 *
 * Calls first prefer a live entry from `Context.__textDocuments` (the
 * full-fidelity doc that `$acceptModelChanged` keeps in sync) when one
 * exists for the URI; otherwise they fall back to a content-cache-backed
 * shim so listener crashes don't propagate (empty string is the safe
 * "no conflicts / no decorations" answer for every extension that asks).
 */
const BuildTextDocumentShim = (
	Context: HandlerContext | undefined,

	Uri: string,
): any => {
	const ExistingDocs: any[] = Array.isArray((Context as any).__textDocuments)
		? (Context as any).__textDocuments
		: [];
	const Found = ExistingDocs.find((D: any) => {
		try {
			const DocURI = D?.uri?.toString?.() ?? "";

			return DocURI === Uri || D?.fileName === Uri;
		} catch {
			return false;
		}
	});
	if (Found) return Found;
	const Text = Context?.DocumentContentCache?.get(Uri) ?? "";
	const Lines = Text.split(/\r?\n/);
	const FsPath = Uri.replace(/^file:\/\//, "");
	return {
		uri: {
			toString: () => Uri,
			fsPath: FsPath,
			path: FsPath,
			scheme: Uri.split(":")[0] || "file",
			authority: "",
			query: "",
			fragment: "",
			external: Uri,
		},
		fileName: FsPath,
		languageId: "plaintext",
		version: 1,
		isDirty: false,
		isClosed: false,
		isUntitled: Uri.startsWith("untitled:"),
		eol: 1,
		get lineCount() {
			return Lines.length;
		},
		getText: (Range?: any) => {
			if (!Range) return Text;

			const SL = Range?.start?.line ?? 0;

			const SC = Range?.start?.character ?? 0;

			const EL = Range?.end?.line ?? Lines.length - 1;

			const EC = Range?.end?.character ?? Lines[EL]?.length ?? 0;

			if (SL === EL) return (Lines[SL] ?? "").slice(SC, EC);

			const Parts = [(Lines[SL] ?? "").slice(SC)];

			for (let I = SL + 1; I < EL; I++) Parts.push(Lines[I] ?? "");

			Parts.push((Lines[EL] ?? "").slice(0, EC));

			return Parts.join("\n");
		},
		lineAt: (N: any) => {
			const Ln = typeof N === "number" ? N : (N?.line ?? 0);

			const Clamped = Math.max(0, Math.min(Ln, Lines.length - 1));

			const T = Lines[Clamped] ?? "";

			const FNW = T.search(/\S/);

			return {
				text: T,
				lineNumber: Clamped,
				range: {
					start: { line: Clamped, character: 0 },
					end: { line: Clamped, character: T.length },
				},
				firstNonWhitespaceCharacterIndex: FNW < 0 ? T.length : FNW,
				isEmptyOrWhitespace: T.trim().length === 0,
			};
		},
		save: async () => false,
		getWordRangeAtPosition: (Position: any, Pat?: RegExp) => {
			const L = Lines[Position?.line ?? 0] ?? "";

			const R = Pat ?? /\w+/g;

			R.lastIndex = 0;

			const C = Position?.character ?? 0;

			let M: RegExpExecArray | null;

			while ((M = R.exec(L)) !== null) {
				if (M.index <= C && M.index + M[0].length >= C)
					return {
						start: {
							line: Position?.line ?? 0,
							character: M.index,
						},
						end: {
							line: Position?.line ?? 0,
							character: M.index + M[0].length,
						},
					};
			}

			return undefined;
		},
		validateRange: (R: any) => R,
		validatePosition: (P: any) => P,
		offsetAt: (P: any) => {
			let O = 0;

			for (let I = 0; I < (P?.line ?? 0) && I < Lines.length; I++)
				O += (Lines[I]?.length ?? 0) + 1;

			return O + (P?.character ?? 0);
		},
		positionAt: (Off: number) => {
			let R = Off;

			for (let I = 0; I < Lines.length; I++) {
				const L = (Lines[I]?.length ?? 0) + 1;

				if (R < L) return { line: I, character: R };

				R -= L;
			}

			return {
				line: Lines.length - 1,
				character: Lines[Lines.length - 1]?.length ?? 0,
			};
		},
	};
};

/**
 * Run all `workspace.onWillSaveTextDocument` listeners for a willSave
 * payload and collect the TextEdits their `waitUntil` thenables resolve to.
 *
 * Serves two callers:
 * - the `document.willSave` / `$acceptWillSaveDocument` NOTIFICATION case
 *   (fire-and-forget back-compat path that pushes edits to Mountain via
 *   `window.applyTextEdits`), and
 * - the `$willSaveDocument` REQUEST route (RequestRoutingHandler) whose
 *   response carries the edits so Mountain can apply them BEFORE persisting.
 *
 * A 1.5s overall budget caps the listener thenables (VS Code's
 * `ExtHostDocumentSaveParticipant` timeout); on overrun the edits collected
 * so far are dropped and `[]` is returned so the save is never blocked.
 */
export const CollectWillSaveDocumentEdits = async (
	Context: HandlerContext | undefined,

	DocumentContentCache: Map<string, string>,

	Parameters: any,

	WorkspaceEventEmitter?: EventEmitter,
): Promise<{ Uri: string; Edits: unknown[] }> => {
	const Payload = Array.isArray(Parameters) ? Parameters[0] : Parameters;

	const Uri: string = Payload?.uri ?? Payload?.Uri ?? "";

	const Reason = Payload?.reason ?? Payload?.Reason ?? 1; // 1=Manual

	const Listeners: ((...A: any[]) => any)[] =
		(Context as any)?.__willSaveListeners ?? [];

	const Edits: unknown[] = [];

	if (Listeners.length > 0 && Uri) {
		const Doc = {
			uri: {
				toString: () => Uri,
				fsPath: Uri.replace(/^file:\/\//, ""),
				scheme: "file",
			},
			fileName: Uri.replace(/^file:\/\//, ""),
			languageId: "plaintext",

			version: 1,

			isDirty: true,

			isClosed: false,

			isUntitled: false,

			getText: () => DocumentContentCache.get(Uri) ?? "",

			save: async () => true,
		};

		const WillSaveThenables: Promise<any>[] = [];

		const Event = {
			document: Doc,

			reason: Reason,

			// Collect thenables so we can await them all before any edit
			// is handed back. This ensures all `waitUntil(promise)` calls
			// in the same save cycle complete before any edit is applied,
			// matching VS Code's `ExtHostDocuments.$acceptWillSaveDocument`
			// ordering.
			waitUntil: (Thenable: Promise<any>) => {
				WillSaveThenables.push(
					Promise.resolve(Thenable).catch(() => undefined),
				);
			},
		};

		for (const Listener of Listeners) {
			try {
				Listener(Event);
			} catch {
				/* never block save */
			}
		}

		// Emit before awaiting the thenables so emitter subscribers see
		// the event at the same point in the save cycle as before this
		// path could be awaited (the notification case used to emit
		// synchronously right after invoking the listeners).
		if (WorkspaceEventEmitter) {
			SafeEmit(WorkspaceEventEmitter, "willSaveTextDocument", {
				uri: Uri,
				reason: Reason,
			});
		}

		if (WillSaveThenables.length > 0) {
			const Settled = await Promise.race([
				Promise.allSettled(WillSaveThenables),

				new Promise<undefined>((Resolve) => {
					const Timer = setTimeout(() => Resolve(undefined), 1_500);

					(Timer as any).unref?.();
				}),
			]);

			if (Settled === undefined) {
				CocoonDevLog(
					"workspace",

					`[NotificationHandler] willSave listeners for ${Uri} exceeded 1.5s budget; saving without their edits`,
				);
			} else {
				for (const R of Settled) {
					if (
						R.status === "fulfilled" &&
						Array.isArray(R.value) &&
						R.value.length > 0
					) {
						Edits.push(...R.value);
					}
				}
			}
		}
	}

	if (WorkspaceEventEmitter && (Listeners.length === 0 || !Uri)) {
		SafeEmit(WorkspaceEventEmitter, "willSaveTextDocument", {
			uri: Uri,
			reason: Reason,
		});
	}

	return { Uri, Edits };
};

/**
 * Handle specific notification types by routing to domain handlers.
 * DocumentContentHandler methods are passed directly to avoid circular imports.
 * WorkspaceEventEmitter is forwarded to document handlers for event emission.
 */
const HandleSpecificNotification = (
	Emitter: EventEmitter,

	DocumentContentCache: Map<string, string>,

	HandleDocumentChange: (
		Cache: Map<string, string>,

		Parameters: any,

		WorkspaceEventEmitter?: EventEmitter,
	) => void,

	HandleDocumentOpen: (
		Cache: Map<string, string>,

		Parameters: any,

		WorkspaceEventEmitter?: EventEmitter,
	) => void,

	HandleDocumentClose: (
		Cache: Map<string, string>,

		Parameters: any,

		WorkspaceEventEmitter?: EventEmitter,
	) => void,

	HandleDocumentSave: (
		Cache: Map<string, string>,

		Parameters: any,

		WorkspaceEventEmitter?: EventEmitter,
	) => void,

	Method: string,

	Parameters: any,

	WorkspaceEventEmitter?: EventEmitter,

	Context?: HandlerContext,
): void => {
	switch (Method) {
		// Mountain's `extensions:activate` Wind IPC arm fires
		// `$activateByEvent` as a *notification* (fire-and-forget) to
		// kick off extension activation. The matching *request* path is
		// handled by `Services/gRPC/Server/Service.ts`; this notification
		// path didn't have a handler so Wind-triggered activations
		// landed in the `default` arm and got tagged as unknown. Route
		// to the same `HandleActivateByEvent` so the activation actually
		// runs. Payload: `{ event?, extensionId?, activationEvent? }`.
		case "$activateByEvent": {
			const ActivationEvent: string =
				typeof Parameters?.activationEvent === "string"
					? Parameters.activationEvent
					: typeof Parameters?.event === "string"
						? Parameters.event
						: "";

			if (!ActivationEvent || !Context) {
				break;
			}

			const CapturedActivationContext = Context;

			setImmediate(() => {
				import("../Extension/Host/Handler.js")
					.then(({ default: ExtensionHostHandler }) => {
						void ExtensionHostHandler.HandleActivateByEvent(
							CapturedActivationContext,

							{ activationEvent: ActivationEvent },
						).catch((Error: unknown) => {
							try {
								process.stdout.write(
									`[NotificationHandler] $activateByEvent ${ActivationEvent} failed: ${
										Error instanceof globalThis.Error
											? Error.message
											: String(Error)
									}\n`,
								);
							} catch {}
						});
					})
					.catch(() => {});
			});

			break;
		}

		case "extension.change":
			Emitter.emit("extensionChanged", Parameters);

			break;

		case "configuration.change":
			Emitter.emit("configurationChanged", Parameters);

			break;

		case "window.focused":
			Emitter.emit("windowFocused", Parameters);

			if (Context) {
				(Context as any).__windowState = {
					focused: true,
					active: true,
				};

				Emitter.emit("window.didChangeWindowState", {
					focused: true,
					active: true,
				});
			}

			break;

		case "window.blurred":
			Emitter.emit("windowBlurred", Parameters);

			if (Context) {
				(Context as any).__windowState = {
					focused: false,
					active: false,
				};

				Emitter.emit("window.didChangeWindowState", {
					focused: false,
					active: false,
				});
			}

			break;

		case "system.shutdown":
			Emitter.emit("systemShutdown", Parameters);

			break;

		// `window.withProgress` cancellation. Keyed by the handle the
		// shim sent in its `progress.start` notification; the matching
		// listener lives in `WindowNamespace.ts::withProgress` and flips
		// that task's CancellationToken.
		case "progress.cancel": {
			const CancelPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;

			const CancelHandle =
				CancelPayload?.handle ?? CancelPayload?.id ?? CancelPayload;

			if (CancelHandle !== undefined && CancelHandle !== null) {
				Emitter.emit("progress.cancel", { handle: CancelHandle });
			}

			break;
		}

		case "$acceptModelChanged":
		case "document.didChange":
			HandleDocumentChange(
				DocumentContentCache,

				Parameters,

				WorkspaceEventEmitter,
			);

			// Update the `version` in `__textDocuments` so extensions that
			// compare document.version don't see stale values.
			// Payload shape: [uriComponents, { versionId, changes, isDirty }]
			if (Context) {
				const URIPart = Array.isArray(Parameters)
					? Parameters[0]
					: Parameters;

				const EventPart = Array.isArray(Parameters)
					? Parameters[1]
					: Parameters;

				const ChangeURI =
					URIPart?.external ??
					URIPart?.uri ??
					URIPart?.Uri ??
					URIPart?.fileName;

				const NewVersion =
					EventPart?.versionId ??
					EventPart?.VersionId ??
					EventPart?.version ??
					URIPart?.version;

				if (ChangeURI) {
					const TextDocs = (Context as any).__textDocuments ?? [];

					const Doc = TextDocs.find(
						(D: any) =>
							D?.uri?.toString?.() === ChangeURI ||
							D?.fileName === ChangeURI,
					);

					if (Doc) {
						if (NewVersion != null) Doc.version = NewVersion;

						Doc.isDirty = true;
					}
				}
			}

			break;

		case "$acceptModelAdded":
		case "$acceptModelOpen":
		case "document.didOpen":
			HandleDocumentOpen(
				DocumentContentCache,

				Parameters,

				WorkspaceEventEmitter,
			);

			// Populate `workspace.textDocuments` - the global flat list of all
			// open documents that extensions iterate with `workspace.textDocuments`.
			// Previously always an empty array; now reflects the real open set.
			if (Context) {
				const OpenModels = Array.isArray(Parameters)
					? Parameters
					: [Parameters];

				const TextDocs = (Context as any).__textDocuments ?? [];

				for (const Model of OpenModels) {
					const Uri =
						Model?.Uri ?? Model?.uri ?? Model?.fileName ?? "";

					if (!Uri) continue;

					const LangID =
						Model?.LanguageIdentifier ??
						Model?.languageId ??
						"plaintext";

					const Existing = TextDocs.find(
						(D: any) =>
							D?.uri?.toString?.() === Uri || D?.fileName === Uri,
					);

					if (!Existing) {
						const DocURI = {
							toString: () => Uri,
							fsPath: Uri.replace(/^file:\/\//, ""),
							scheme: Uri.includes(":")
								? Uri.split(":")[0]
								: "file",

							path: Uri.replace(/^file:\/\//, ""),
							external: Uri,
						};
						TextDocs.push({
							uri: DocURI,
							fileName: Uri.replace(/^file:\/\//, ""),
							languageId: LangID,

							version: Model?.VersionId ?? Model?.version ?? 1,

							isDirty: false,

							isClosed: false,

							isUntitled: Uri.startsWith("untitled:"),

							eol: 1,

							get lineCount() {
								return (
									DocumentContentCache.get(Uri) ?? ""
								).split(/\r?\n/).length;
							},

							getText: (Range?: any) => {
								const Text =
									DocumentContentCache.get(Uri) ?? "";

								if (!Range) return Text;

								const Lines = Text.split(/\r?\n/);

								const SL = Range?.start?.line ?? 0;

								const SC = Range?.start?.character ?? 0;

								const EL = Range?.end?.line ?? Lines.length - 1;

								const EC =
									Range?.end?.character ??
									Lines[EL]?.length ??
									0;

								if (SL === EL)
									return (Lines[SL] ?? "").slice(SC, EC);

								const Parts = [(Lines[SL] ?? "").slice(SC)];

								for (let I = SL + 1; I < EL; I++)
									Parts.push(Lines[I] ?? "");

								Parts.push((Lines[EL] ?? "").slice(0, EC));

								return Parts.join("\n");
							},

							lineAt: (N: any) => {
								const Text =
									DocumentContentCache.get(Uri) ?? "";

								const Lines = Text.split(/\r?\n/);

								const Ln =
									typeof N === "number" ? N : (N?.line ?? 0);

								const Clamped = Math.max(
									0,

									Math.min(Ln, Lines.length - 1),
								);

								const T = Lines[Clamped] ?? "";

								const FNW = T.search(/\S/);

								return {
									text: T,
									lineNumber: Clamped,
									range: {
										start: { line: Clamped, character: 0 },
										end: {
											line: Clamped,
											character: T.length,
										},
									},
									firstNonWhitespaceCharacterIndex:
										FNW < 0 ? T.length : FNW,
									isEmptyOrWhitespace: T.trim().length === 0,
								};
							},

							save: async () => false,

							getWordRangeAtPosition: (
								Position: any,

								Pat?: RegExp,
							) => {
								const Text =
									DocumentContentCache.get(Uri) ?? "";

								const Lines = Text.split(/\r?\n/);

								const L = Lines[Position?.line ?? 0] ?? "";

								const R = Pat ?? /\w+/g;

								R.lastIndex = 0;

								const C = Position?.character ?? 0;

								let M: RegExpExecArray | null;

								while ((M = R.exec(L)) !== null) {
									if (
										M.index <= C &&
										M.index + M[0].length >= C
									)
										return {
											start: {
												line: Position?.line ?? 0,
												character: M.index,
											},
											end: {
												line: Position?.line ?? 0,
												character:
													M.index + M[0].length,
											},
										};
								}

								return undefined;
							},

							validateRange: (R: any) => R,

							validatePosition: (P: any) => P,

							offsetAt: (P: any) => {
								const Text =
									DocumentContentCache.get(Uri) ?? "";

								const Lines = Text.split(/\r?\n/);

								let O = 0;

								for (
									let I = 0;
									I < (P?.line ?? 0) && I < Lines.length;
									I++
								)
									O += (Lines[I]?.length ?? 0) + 1;

								return O + (P?.character ?? 0);
							},

							positionAt: (Off: number) => {
								const Text =
									DocumentContentCache.get(Uri) ?? "";

								const Lines = Text.split(/\r?\n/);

								let R = Off;

								for (let I = 0; I < Lines.length; I++) {
									const L = (Lines[I]?.length ?? 0) + 1;

									if (R < L) return { line: I, character: R };

									R -= L;
								}

								return {
									line: Lines.length - 1,
									character:
										Lines[Lines.length - 1]?.length ?? 0,
								};
							},
						});
					}
				}
				(Context as any).__textDocuments = TextDocs;
			}
			// BATCH-15 step 5: fire `onLanguage:<id>` activation for any
			// extension that declares interest in the freshly-opened file's
			// language. Lazy-load the activator so NotificationHandler
			// module-init stays side-effect-free.
			if (Context) {
				const CapturedContext = Context;
				const Models = Array.isArray(Parameters)
					? Parameters
					: [Parameters];
				const LanguageIdentifiers = new Set<string>();
				for (const Model of Models) {
					const Id: string | undefined =
						Model?.LanguageIdentifier ??
						Model?.languageId ??
						Model?.language;

					if (typeof Id === "string" && Id.length > 0) {
						LanguageIdentifiers.add(Id);
					}
				}
				if (LanguageIdentifiers.size > 0) {
					setImmediate(() => {
						import("../Extension/Host/Handler.js")
							.then(({ default: ExtensionHostHandler }) => {
								for (const Id of LanguageIdentifiers) {
									void ExtensionHostHandler.HandleActivateByEvent(
										CapturedContext,

										{ activationEvent: `onLanguage:${Id}` },
									).catch((Error) => {
										try {
											process.stdout.write(
												`[LandFix:Activator] onLanguage:${Id} activation failed: ${Error instanceof globalThis.Error ? Error.message : String(Error)}\n`,
											);
										} catch {}
									});
								}
							})
							.catch(() => {});
					});
				}
			}
			break;
		case "$acceptModelRemoved":
		case "$acceptModelClosed":
		case "document.didClose":
			HandleDocumentClose(
				DocumentContentCache,

				Parameters,

				WorkspaceEventEmitter,
			);
			// Remove from workspace.textDocuments
			if (Context) {
				const CloseModels = Array.isArray(Parameters)
					? Parameters
					: [Parameters];

				const ClosedUris = new Set(
					CloseModels.map(
						(M: any) => M?.uri ?? M?.Uri ?? M?.fileName ?? "",
					).filter(Boolean),
				);
				const Docs = (Context as any).__textDocuments ?? [];
				(Context as any).__textDocuments = Docs.filter((D: any) => {
					const DUri = D?.uri?.toString?.() ?? D?.fileName ?? "";

					return !ClosedUris.has(DUri);
				});
				// Also remove from visibleTextEditors so the array stays
				// in sync with what's actually open in the workbench.
				const Visible: unknown[] =
					(Context as any).__visibleTextEditors ?? [];
				(Context as any).__visibleTextEditors = Visible.filter(
					(E: unknown) => {
						const EUri =
							(E as any)?.document?.uri?.toString?.() ?? "";

						return !ClosedUris.has(EUri);
					},
				);
			}
			break;
		// `document.willSave` - Mountain fires this BEFORE the file is persisted
		// (from `Workspace.Save` Track effect). Extensions subscribe via
		// `workspace.onWillSaveTextDocument` to apply last-minute edits.
		// We run all registered save listeners and collect any TextEdits they
		// return, then forward the collected edits back to Mountain as
		// `window.applyTextEdits` so they are applied before disk-write.
		case "document.willSave":
		case "$acceptWillSaveDocument": {
			// Fire-and-forget back-compat path: collect the listeners'
			// waitUntil edits and push them to Mountain. Saves routed
			// through the `$willSaveDocument` REQUEST instead get the
			// edits in the response (see RequestRoutingHandler) so
			// Mountain can apply them BEFORE persisting.
			void CollectWillSaveDocumentEdits(
				Context,

				DocumentContentCache,

				Parameters,

				WorkspaceEventEmitter,
			).then(({ Uri, Edits }) => {
				if (Edits.length > 0 && Uri) {
					Context?.SendToMountain("window.applyTextEdits", {
						uri: Uri,
						edits: Edits,
					}).catch(() => {});
				}
			});
			break;
		}

		case "$acceptModelSaved":
		case "document.didSave":
			HandleDocumentSave(
				DocumentContentCache,

				Parameters,

				WorkspaceEventEmitter,
			);
			// Update isDirty → false in __textDocuments so extensions that
			// check `document.isDirty` after saving see the correct state.
			if (Context) {
				const SavePayload = Array.isArray(Parameters)
					? Parameters[0]
					: Parameters;

				const SaveURI =
					SavePayload?.uri ??
					SavePayload?.Uri ??
					SavePayload?.external;

				if (SaveURI) {
					const TextDocs = (Context as any).__textDocuments ?? [];

					const SaveDoc = TextDocs.find(
						(D: any) =>
							D?.uri?.toString?.() === SaveURI ||
							D?.fileName === SaveURI,
					);
					if (SaveDoc) {
						SaveDoc.isDirty = false;
					}
				}
			}
			break;
		case "webview.message": {
			// { handle, message } - the webview posted a message to the extension.
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			if (Payload?.handle) {
				Emitter.emit(
					`webview.message:${Payload.handle}`,

					Payload.message,
				);
			}
			break;
		}
		case "webview.dispose": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			if (Payload?.handle) {
				Emitter.emit(`webview.dispose:${Payload.handle}`);
				// Webview-view branch: dispose the per-handle proxy
				// view so its onDispose listeners fire on the
				// extension side. Builders entry stays in case the
				// view is later re-resolved (workbench may show the
				// panel again).
				try {
					import("../VscodeAPI/Window/Namespace.js").then(
						({ WebviewViewBuilders: _Builders }) => {
							/* builders are factories - no per-instance state to dispose here */
						},
					);
				} catch (_e) {
					/* swallow */
				}
			}
			break;
		}
		case "webview.viewState": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			if (Payload?.handle) {
				Emitter.emit(`webview.viewState:${Payload.handle}`, {
					active: Payload.active,
					visible: Payload.visible,
					viewColumn: Payload.viewColumn,
				});
				// Webview-view onDidChangeVisibility forward. The most
				// recent proxy view for this handle stored its
				// `_FireVisibility` hook on a per-resolve closure; we
				// drop the visible flag onto the channel above so any
				// proxy that subscribed via `view.onDidChangeVisibility(
				// listener)` receives it through the same Emitter
				// channel. Per-resolve subscriptions live on the proxy
				// itself and are reaped when the next resolve runs.
				Emitter.emit(
					`webview.viewVisibility:${Payload.handle}`,

					!!Payload.visible,
				);
			}
			break;
		}
		case "$deltaWorkspaceFolders": {
			// Mountain fires this whenever the workspace folder set mutates
			// (boot seed, user-pick, Tauri command, Cocoon-driven update).
			// Refresh the cached InitWorkspace snapshot first so synchronous
			// reads see fresh data, then emit didChangeWorkspaceFolders so
			// extensions that subscribed via vscode.workspace fire their
			// listeners. BATCH-15 hooks the activation scan off the same
			// event on WorkspaceEventEmitter.
			const Payload = (
				Array.isArray(Parameters) ? Parameters[0] : Parameters
			) as WorkspaceDeltaPayload | undefined;
			const Added = Payload?.added ?? [];
			const Removed = Payload?.removed ?? [];
			let Merged: WorkspaceFolderWire[] = [];
			if (Context) {
				Merged = ApplyWorkspaceDelta(Context, Payload ?? {});
			}
			try {
				process.stdout.write(
					`[LandFix:WsDelta] $deltaWorkspaceFolders +${Added.length} -${Removed.length} → folders=${Merged.length}\n`,
				);
			} catch {}
			// Atom I3 (root-cause fix): hydrate wire URIs into real
			// `vscode.Uri` objects before emitting. Built-in extensions
			// (gulp, task-detectors, lint providers, …) call
			// `folder.uri.fsPath`, `folder.uri.toString()`, `URI.revive`
			// etc. on the folder payload. Raw wire `{uri: "file://…"}`
			// strings don't carry those getters, so `add.uri.fsPath` is
			// undefined and downstream `path.join(undefined)` explodes.
			//
			// Each hydrated entry matches vscode.WorkspaceFolder shape:
			//   { uri: Uri, name: string, index: number }
			const HydrateFolder = (
				Wire: WorkspaceFolderWire,

				Index: number,
			): {
				uri: URIObject;
				name: string;
				index: number;
			} | null => {
				const Uri = HydrateURI(Wire.uri);
				if (!Uri) return null;
				return {
					uri: Uri,

					name: Wire.name ?? Uri.fsPath.split("/").pop() ?? "",

					index: typeof Wire.index === "number" ? Wire.index : Index,
				};
			};
			const AddedHydrated = Added.map((W, I) =>
				HydrateFolder(W, I),
			).filter((V): V is Exclude<typeof V, null> => V !== null);
			const RemovedHydrated = Removed.map((W, I) =>
				HydrateFolder(W, I),
			).filter((V): V is Exclude<typeof V, null> => V !== null);
			const MergedHydrated = Merged.map((W, I) =>
				HydrateFolder(W, I),
			).filter((V): V is Exclude<typeof V, null> => V !== null);
			try {
				process.stdout.write(
					`[LandFix:WsDelta] hydrated +${AddedHydrated.length}/${Added.length} -${RemovedHydrated.length}/${Removed.length} folders=${MergedHydrated.length}/${Merged.length}\n`,
				);
			} catch {}

			// Atom I2 (retained): SafeEmit isolates each listener's
			// throws so one buggy extension still can't crash the host.
			const Event = {
				added: AddedHydrated,

				removed: RemovedHydrated,

				folders: MergedHydrated,
			};
			SafeEmit(WorkspaceEventEmitter, "didChangeWorkspaceFolders", Event);
			// Also emit on the generic Emitter so non-workspace listeners
			// (e.g. BATCH-15's activator) can subscribe in one place.
			SafeEmit(Emitter, "workspaceFoldersChanged", Event);
			// Mirror into the Effect-TS WorkspaceService (when built) so its
			// `workspaceFolders` getter and folder-change listeners stay in
			// lockstep with the shim Context.
			try {
				(
					globalThis as any
				).__COCOON_WORKSPACE_BRIDGE__?.AcceptWorkspaceData?.({
					id: (Context as any)?.InitWorkspace?.id ?? "workspace",
					name: (Context as any)?.InitWorkspace?.name ?? "Workspace",
					folders: MergedHydrated.map((Folder) => ({
						uri: Folder.uri.toString(),
						name: Folder.name,
						index: Folder.index,
					})),
				});
			} catch {}
			// BATCH-15: run the workspaceContains activation pass. Lazy-load to
			// avoid a circular import with the handler suite at module init.
			if (Context && Added.length > 0) {
				const CapturedContext = Context;
				setImmediate(() => {
					import("../Workspace/Contains/Activator.js")
						.then(({ default: Activate }) =>
							Activate(CapturedContext, Added),
						)
						.catch((Error) => {
							try {
								process.stdout.write(
									`[LandFix:Activator] activation pass failed: ${Error instanceof Error ? Error.message : String(Error)}\n`,
								);
							} catch {}
						});
				});
			}
			break;
		}
		case "window.didChangeActiveTextEditor": {
			// Mountain fires this when a document is opened or focused.
			// Payload: { uri, languageId, version? } or just a URI string.
			// Build a minimal TextEditor stub and emit so extensions that
			// subscribe to `vscode.window.onDidChangeActiveTextEditor` fire.
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const URIRaw: string | undefined =
				typeof Payload === "string"
					? Payload
					: (Payload?.uri ??
						Payload?.document?.uri ??
						Payload?.document);
			const DeriveLang = (UriStr: string | undefined): string => {
				if (!UriStr) return "plaintext";

				const Ext =
					(UriStr.split(".").pop() ?? "")
						.toLowerCase()
						.split("?")[0] ?? "";

				const Map: Record<string, string> = {
					rs: "rust",

					ts: "typescript",

					tsx: "typescriptreact",

					js: "javascript",

					jsx: "javascriptreact",

					mjs: "javascript",

					json: "json",

					jsonc: "jsonc",

					json5: "json5",

					py: "python",

					go: "go",

					rb: "ruby",

					java: "java",

					c: "c",

					cpp: "cpp",

					cs: "csharp",

					h: "c",

					hpp: "cpp",

					html: "html",

					css: "css",

					scss: "scss",

					less: "less",

					md: "markdown",

					mdx: "mdx",

					txt: "plaintext",

					toml: "toml",

					yaml: "yaml",

					yml: "yaml",

					xml: "xml",

					sh: "shellscript",

					bash: "shellscript",

					zsh: "shellscript",

					fish: "fish",

					ps1: "powershell",

					php: "php",

					sql: "sql",

					kt: "kotlin",

					swift: "swift",

					r: "r",

					dart: "dart",

					lua: "lua",

					vim: "viml",

					vue: "vue",

					svelte: "svelte",

					astro: "astro",

					graphql: "graphql",

					proto: "proto",
				};

				return Map[Ext] ?? "plaintext";
			};
			const LanguageID: string =
				Payload?.languageId ?? Payload?.language ?? DeriveLang(URIRaw);
			const HydratedURI = URIRaw ? HydrateURI(URIRaw) : null;
			// Update `vscode.window.activeTextEditor`. Extensions read this
			// synchronously; mutating the shim's `__activeTextEditor` makes
			// it observable without a restart. The stub now includes a real
			// `setDecorations`, `edit`, and `selection` so language extensions
			// (Error Lens, GitLens, formatters) can call them immediately.
			const DocCached = URIRaw
				? Context?.DocumentContentCache?.get(URIRaw)
				: undefined;
			const DocText = DocCached ?? "";
			const DocLines = DocText.split(/\r?\n/);
			const MakeDoc = (RealText: string) => {
				const Lines = RealText.split(/\r?\n/);
				return {
					uri: HydratedURI,

					fileName: HydratedURI?.fsPath ?? URIRaw ?? "",

					languageId: LanguageID,

					version: Payload?.version ?? 1,

					isDirty: false,

					isClosed: false,

					eol: 1,

					get lineCount() {
						return Lines.length;
					},

					getText: (Range?: any) => {
						if (!Range) return RealText;

						const SL = Range?.start?.line ?? 0;

						const SC = Range?.start?.character ?? 0;

						const EL = Range?.end?.line ?? Lines.length - 1;

						const EC =
							Range?.end?.character ?? Lines[EL]?.length ?? 0;

						if (SL === EL) return (Lines[SL] ?? "").slice(SC, EC);

						const Parts = [(Lines[SL] ?? "").slice(SC)];

						for (let I = SL + 1; I < EL; I++)
							Parts.push(Lines[I] ?? "");

						Parts.push((Lines[EL] ?? "").slice(0, EC));

						return Parts.join("\n");
					},

					lineAt: (LineOrPos: number | { line: number }) => {
						const N =
							typeof LineOrPos === "number"
								? LineOrPos
								: LineOrPos.line;

						const T = Lines[N] ?? "";

						const FNW = T.search(/\S/);

						return {
							text: T,
							lineNumber: N,
							range: {
								start: { line: N, character: 0 },
								end: { line: N, character: T.length },
							},
							firstNonWhitespaceCharacterIndex:
								FNW === -1 ? T.length : FNW,
							isEmptyOrWhitespace: T.trim().length === 0,
						};
					},

					save: async () => false,

					getWordRangeAtPosition: (Position: any, Pat?: RegExp) => {
						const L = Lines[Position?.line ?? 0] ?? "";

						const R = Pat ?? /\w+/g;

						R.lastIndex = 0;

						const C = Position?.character ?? 0;

						let M: RegExpExecArray | null;

						while ((M = R.exec(L)) !== null) {
							if (M.index <= C && M.index + M[0].length >= C)
								return {
									start: {
										line: Position.line,
										character: M.index,
									},
									end: {
										line: Position.line,
										character: M.index + M[0].length,
									},
								};
						}

						return undefined;
					},

					validateRange: (Rng: any) => Rng,

					validatePosition: (P: any) => P,

					offsetAt: (P: any) => {
						let O = 0;

						for (
							let I = 0;
							I < (P?.line ?? 0) && I < Lines.length;
							I++
						)
							O += (Lines[I]?.length ?? 0) + 1;

						return O + (P?.character ?? 0);
					},

					positionAt: (Off: number) => {
						let R = Off;

						for (let I = 0; I < Lines.length; I++) {
							const L = (Lines[I]?.length ?? 0) + 1;

							if (R < L) return { line: I, character: R };

							R -= L;
						}

						return {
							line: Lines.length - 1,
							character: Lines[Lines.length - 1]?.length ?? 0,
						};
					},
				};
			};
			// Build a live selection reference that Sky can update via sky:editor:selectionChanged
			const LiveSelection: any = {
				start: { line: 0, character: 0 },
				end: { line: 0, character: 0 },
				active: { line: 0, character: 0 },
				anchor: { line: 0, character: 0 },
				isEmpty: true,
				isReversed: false,
				isSingleLine: true,
			};
			const TextEditorStub = HydratedURI
				? {
						document: MakeDoc(DocText),
						get selection() {
							return LiveSelection;
						},
						set selection(S: any) {
							Object.assign(LiveSelection, S);
						},
						selections: [LiveSelection],
						visibleRanges: [],
						viewColumn: Payload?.viewColumn ?? 1,
						options: {
							tabSize: 4,

							insertSpaces: true,

							cursorStyle: 1,

							lineNumbers: 1,
						},
						// `editor.setDecorations(type, ranges)` - send to Mountain for Sky relay
						setDecorations: (
							DecorationType: any,

							RangesOrOptions: any[],
						) => {
							const Key =
								typeof DecorationType === "string"
									? DecorationType
									: (DecorationType?.key ??
										DecorationType?.id ??
										String(DecorationType));
							Context.SendToMountain(
								"window.setTextEditorDecorations",

								{
									decorationTypeKey: Key,
									uri: URIRaw,
									rangesOrOptions: RangesOrOptions,
								},
							).catch(() => {});
						},
						// `editor.edit(editBuilder => {...})` - collect edits and send to Mountain
						edit: (
							Callback: (Builder: any) => void,

							_Options?: any,
						): Promise<boolean> => {
							const Collected: any[] = [];
							const Builder = {
								replace: (Range: any, Value: string) =>
									Collected.push({
										range: Range,
										text: Value,
									}),
								insert: (Position: any, Value: string) =>
									Collected.push({
										range: {
											startLineNumber:
												(Position?.line ?? 0) + 1,
											startColumn:
												(Position?.character ?? 0) + 1,
											endLineNumber:
												(Position?.line ?? 0) + 1,
											endColumn:
												(Position?.character ?? 0) + 1,
										},
										text: Value,
									}),
								delete: (Range: any) =>
									Collected.push({ range: Range, text: "" }),
								setEndOfLine: () => {},
							};
							try {
								Callback(Builder);
							} catch {
								return Promise.resolve(false);
							}
							if (!Collected.length) return Promise.resolve(true);
							return Context.SendToMountain(
								"window.applyTextEdits",

								{ uri: URIRaw, edits: Collected },
							)
								.then(() => true)
								.catch(() => false);
						},
						// `editor.insertSnippet` - convert to plain-text edit for now
						insertSnippet: async (
							Snippet: any,

							Location?: any,
						): Promise<boolean> => {
							const Text =
								typeof Snippet === "string"
									? Snippet
									: typeof Snippet?.value === "string"
										? Snippet.value
										: String(Snippet);
							const Range = Location ?? LiveSelection;
							await Context.SendToMountain(
								"window.applyTextEdits",

								{
									uri: URIRaw,
									edits: [{ range: Range, text: Text }],
								},
							).catch(() => {});
							return true;
						},
						revealRange: (Range: any, RevealType?: number) => {
							// Use sendRequest (Track effect) not SendToMountain (notification)
							// since Mountain routes `window.revealRange` via the request path.
							void Context?.MountainClient?.sendRequest(
								"window.revealRange",

								{
									uri: URIRaw,
									range: Range,
									revealType: RevealType ?? 0,
								},
							).catch(() => {});
						},
						show: (ViewColumn?: number) => {
							// Use sendRequest for showTextDocument round-trip.
							void Context?.MountainClient?.sendRequest(
								"showTextDocument",

								[
									{
										uri: URIRaw,
										viewColumn: ViewColumn ?? 1,
									},

									ViewColumn ?? 1,
								],
							).catch(() => {});
						},
						hide: () => {},
					}
				: undefined;
			if (Context) {
				// Patch live activeTextEditor + keep the LiveSelection mutable
				// so `window.didChangeTextEditorSelection` can update it in-place.
				(Context as any).__activeTextEditor = TextEditorStub;
				(Context as any).__activeTextEditorSelection = LiveSelection;
				// Upsert into visibleTextEditors so extensions iterating all
				// open editors (GitLens, Error Lens, formatters) see current state.
				const Visible: unknown[] = Array.isArray(
					(Context as any).__visibleTextEditors,
				)
					? (Context as any).__visibleTextEditors
					: [];
				const URIKey =
					TextEditorStub?.document?.uri?.toString?.() ?? "";
				const Index = URIKey
					? Visible.findIndex(
							(E: unknown) =>
								(E as any)?.document?.uri?.toString?.() ===
								URIKey,
						)
					: -1;
				if (Index >= 0) {
					Visible[Index] = TextEditorStub;
				} else if (TextEditorStub) {
					Visible.push(TextEditorStub);
				}
				(Context as any).__visibleTextEditors = Visible;
				// Mirror into the Effect-TS WorkspaceService (when built) so
				// its `activeTextEditor` getter and listener registries stay
				// in lockstep with the shim Context.
				try {
					const Bridge = (globalThis as any)
						.__COCOON_WORKSPACE_BRIDGE__;
					if (Bridge && TextEditorStub && URIKey) {
						Bridge.RegisterTextEditor?.(URIKey, TextEditorStub);

						Bridge.AcceptEditorState?.(
							URIKey,

							Visible.map(
								(E: unknown) =>
									(
										E as any
									)?.document?.uri?.toString?.() as string,
							).filter(Boolean),
						);
					}
				} catch {}
			}
			// Only emit when there IS a valid editor. Many extensions use
			// `n?.document.languageId` (missing the second `?.`) which throws
			// "Cannot read properties of undefined (reading 'languageId')" when
			// n is undefined. VS Code fires this with undefined to signal
			// "no active editor", but our extensions can't safely handle that.
			if (TextEditorStub !== undefined) {
				SafeEmit(
					Emitter,

					"window.didChangeActiveTextEditor",

					TextEditorStub,
				);
			}
			break;
		}

		case "window.didChangeTextEditorSelection": {
			// Sky → Mountain → Cocoon: selection changed in Monaco.
			// Payload: { uri, selections: [{startLineNumber, startColumn, endLineNumber, endColumn}] }
			// Update the live `__activeTextEditorSelection` so extensions reading
			// `activeTextEditor.selection` see the current cursor position.
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const Sels: any[] = Array.isArray(Payload?.selections)
				? Payload.selections
				: [];
			const LiveSel = (Context as any)?.__activeTextEditorSelection;
			if (LiveSel && Sels.length > 0) {
				const S = Sels[0];
				// Monaco uses 1-based; vscode.Position is 0-based
				const StartLine = Math.max(
					0,

					(S?.startLineNumber ?? S?.start?.line ?? 1) - 1,
				);
				const StartChar = Math.max(
					0,

					(S?.startColumn ?? S?.start?.character ?? 1) - 1,
				);
				const EndLine = Math.max(
					0,

					(S?.endLineNumber ?? S?.end?.line ?? 1) - 1,
				);
				const EndChar = Math.max(
					0,

					(S?.endColumn ?? S?.end?.character ?? 1) - 1,
				);
				LiveSel.start = { line: StartLine, character: StartChar };
				LiveSel.end = { line: EndLine, character: EndChar };
				LiveSel.active = { line: EndLine, character: EndChar };
				LiveSel.anchor = { line: StartLine, character: StartChar };
				LiveSel.isEmpty =
					StartLine === EndLine && StartChar === EndChar;
				LiveSel.isReversed = false;
				LiveSel.isSingleLine = StartLine === EndLine;
			}
			const StubSels = Sels.map((S: any) => ({
				start: {
					line: Math.max(0, (S?.startLineNumber ?? 1) - 1),
					character: Math.max(0, (S?.startColumn ?? 1) - 1),
				},
				end: {
					line: Math.max(0, (S?.endLineNumber ?? 1) - 1),
					character: Math.max(0, (S?.endColumn ?? 1) - 1),
				},
				active: {
					line: Math.max(0, (S?.endLineNumber ?? 1) - 1),
					character: Math.max(0, (S?.endColumn ?? 1) - 1),
				},
				anchor: {
					line: Math.max(0, (S?.startLineNumber ?? 1) - 1),
					character: Math.max(0, (S?.startColumn ?? 1) - 1),
				},
				isEmpty:
					S?.startLineNumber === S?.endLineNumber &&
					S?.startColumn === S?.endColumn,
				isReversed: false,
				isSingleLine: S?.startLineNumber === S?.endLineNumber,
			}));
			const Editor = (Context as any)?.__activeTextEditor;
			if (Editor && StubSels.length > 0) {
				Object.assign(Editor.selection ?? {}, StubSels[0]);
				(Editor as any).selections = StubSels;
			}
			SafeEmit(Emitter, "window.didChangeTextEditorSelection", {
				textEditor: Editor,
				selections: StubSels,
				kind: undefined,
			});
			break;
		}

		case "$acceptTerminalProcessData": {
			// Mountain fires this whenever a PTY emits stdout/stderr. The
			// payload is `[terminalId, data]`. Emit on Context.Emitter under
			// a terminal-scoped channel so each extension's
			// `onDidWriteTerminalData` listener gets only its own stream.
			const Payload = Array.isArray(Parameters)
				? Parameters
				: [Parameters];
			const TerminalID = Payload[0];
			const Data = Payload[1];
			if (TerminalID !== undefined) {
				Emitter.emit(`terminal:data:${TerminalId}`, Data);
			}
			Emitter.emit("terminalData", { id: TerminalID, data: Data });
			break;
		}
		case "$acceptTerminalProcessExit": {
			// Mountain fires this when a PTY shell process exits. Payload is
			// `[terminalId]`. Mirror the same pattern as data events so per-
			// terminal subscribers dispose cleanly.
			const Payload = Array.isArray(Parameters)
				? Parameters
				: [Parameters];
			const TerminalID = Payload[0];
			if (TerminalID !== undefined) {
				Emitter.emit(`terminal:exit:${TerminalId}`);
			}
			Emitter.emit("terminalExit", { id: TerminalID });
			break;
		}

		// B6: Mountain notifies Cocoon when a terminal is opened from the UI
		// (not via the extension createTerminal() API) so vscode.window.terminals
		// stays accurate.
		case "$acceptTerminalOpened": {
			const OpenPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const OpenID = OpenPayload?.id ?? OpenPayload;
			const OpenName = OpenPayload?.name ?? `Terminal ${OpenId}`;
			if (Context && OpenID !== undefined) {
				if (!Array.isArray((Context as any).__terminals)) {
					(Context as any).__terminals = [];
				}

				const Already = ((Context as any).__terminals as any[]).some(
					(T: any) => T?.handle === OpenID || T?.id === OpenID,
				);
				if (!Already) {
					// Push a minimal terminal stub matching the shape from
					// Window/Namespace.ts createTerminal().
					const Stub: any = {
						name: OpenName,
						handle: OpenID,
						id: OpenID,
						processId: Promise.resolve(
							undefined as number | undefined,
						),
						// shellIntegration is populated when OSC 633 P;cwd= is
						// received from the shell. Initially undefined so
						// extensions can guard with ?. before accessing .cwd.
						shellIntegration: undefined,
						sendText: () => {},
						show: () => {},
						hide: () => {},
						dispose: () => {},
					};

					(Context as any).__terminals.push(Stub);
					(Context as any).__activeTerminal = Stub;
					Emitter.emit("window.didOpenTerminal", Stub);
					Emitter.emit("window.didChangeActiveTerminal", Stub);
				}
			}
			break;
		}

		// B6: Mountain notifies Cocoon when a terminal closes so the stale
		// entry is removed from vscode.window.terminals.
		// `vscode.window.onDidStartTerminalShellExecution` - Sky's OSC 633
		// parser fires `localPty:shellExecutionStart` when it sees the C
		// marker (command output begins). Payload: `{ id, commandLine, cwd }`.
		// VS Code's event shape is
		//   { terminal, shellIntegration, execution: { commandLine, cwd } }
		// where `commandLine` is `{ value, isTrusted }`. Subscribers attach
		// via the `window.didStartTerminalShellExecution` Emitter channel.
		case "$acceptTerminalShellExecutionStart": {
			const StartPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const TermID =
				typeof StartPayload?.id === "number" ? StartPayload.id : -1;
			if (TermID < 0) {
				break;
			}
			const Terminals = ((Context as any).__terminals as any[]) ?? [];
			const Terminal = Terminals.find(
				(T: any) => T?.id === TermID || T?.handle === TermID,
			);
			const CommandLine =
				typeof StartPayload?.commandLine === "string"
					? StartPayload.commandLine
					: "";
			const Cwd =
				typeof StartPayload?.cwd === "string" ? StartPayload.cwd : "";
			try {
				Emitter.emit("window.didStartTerminalShellExecution", {
					terminal: Terminal ?? { id: TermID },
					shellIntegration: Terminal?.shellIntegration ?? {
						cwd: Cwd ? { fsPath: Cwd } : undefined,
					},
					execution: {
						commandLine: { value: CommandLine, isTrusted: true },
						cwd: Cwd ? { fsPath: Cwd } : undefined,
						read: () => {
							/* read() returns an AsyncIterable in stock VS Code;
							 * minimal stub - extensions that need streaming
							 * output should hook `onDidWriteData` instead.
							 */
							return (async function* () {})();
						},
					},
				});
			} catch {
				/* listener threw */
			}
			break;
		}

		// `vscode.window.onDidEndTerminalShellExecution` +
		// `onDidExecuteTerminalCommand` - both fire on OSC 633 ; D.
		// Mountain sends two separate notifications so the Emitter
		// channel routing stays explicit. Payload: `{ id, commandLine,
		// cwd, exitCode }`. End-event shape:
		//   { terminal, shellIntegration, execution, exitCode }
		case "$acceptTerminalShellExecutionEnd": {
			const EndPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const TermID =
				typeof EndPayload?.id === "number" ? EndPayload.id : -1;
			if (TermID < 0) {
				break;
			}
			const Terminals = ((Context as any).__terminals as any[]) ?? [];
			const Terminal = Terminals.find(
				(T: any) => T?.id === TermID || T?.handle === TermID,
			);
			const CommandLine =
				typeof EndPayload?.commandLine === "string"
					? EndPayload.commandLine
					: "";
			const Cwd =
				typeof EndPayload?.cwd === "string" ? EndPayload.cwd : "";
			const ExitCode =
				typeof EndPayload?.exitCode === "number"
					? EndPayload.exitCode
					: -1;
			try {
				Emitter.emit("window.didEndTerminalShellExecution", {
					terminal: Terminal ?? { id: TermID },
					shellIntegration: Terminal?.shellIntegration ?? {
						cwd: Cwd ? { fsPath: Cwd } : undefined,
					},
					execution: {
						commandLine: { value: CommandLine, isTrusted: true },
						cwd: Cwd ? { fsPath: Cwd } : undefined,
					},
					exitCode: ExitCode >= 0 ? ExitCode : undefined,
				});
			} catch {
				/* listener threw */
			}
			break;
		}

		// `vscode.window.onDidExecuteTerminalCommand` - proposed API
		// preserved for compatibility with extensions that hook it on
		// the legacy event surface. Same payload as End above.
		case "$acceptExecutedTerminalCommand": {
			const ExecPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const TermID =
				typeof ExecPayload?.id === "number" ? ExecPayload.id : -1;
			if (TermID < 0) {
				break;
			}
			const CommandLine =
				typeof ExecPayload?.commandLine === "string"
					? ExecPayload.commandLine
					: "";
			const Cwd =
				typeof ExecPayload?.cwd === "string" ? ExecPayload.cwd : "";
			const ExitCode =
				typeof ExecPayload?.exitCode === "number"
					? ExecPayload.exitCode
					: -1;
			try {
				Emitter.emit("window.didExecuteTerminalCommand", {
					commandLine: CommandLine,
					cwd: Cwd,
					exitCode: ExitCode,
				});
			} catch {
				/* listener threw */
			}
			break;
		}

		// `vscode.languages.onDidChangeDiagnostics` - Mountain fires this
		// after every `Diagnostic.Set` / `Diagnostic.Clear` round-trip.
		// Payload: `{ owner, uris: string[] }`. Subscribers attach via
		// `Languages/Namespace.ts:1140` on the `diagnostics.didChange`
		// Emitter channel. The VS Code event shape is `{ uris: Uri[] }` -
		// we pass URI strings; the namespace wrapper coerces.
		case "$acceptDiagnosticsChanged": {
			const DiagPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const Uris = Array.isArray(DiagPayload?.uris)
				? DiagPayload.uris.filter((U: unknown) => typeof U === "string")
				: [];
			try {
				Emitter.emit("diagnostics.didChange", { uris: Uris });
			} catch {
				/* listener threw */
			}
			break;
		}

		// `vscode.window.onDidChangeVisibleTextEditors` - Sky reports the
		// current visible-editor URI set whenever `IEditorService` fires
		// its visibility change. Payload: `{ uris: string[] }`. The
		// matching subscriber lives in `Window/Namespace.ts:1702` via
		// `MakeEventSubscriber(Context, "window.didChangeVisibleTextEditors")`.
		//
		// Built-in extensions (vscode.merge-conflict, vscode.git's diff
		// decorations) iterate the resulting array and call
		// `editor.document.getText()` / `.lineAt()` / `.positionAt()` on each
		// entry inside their `applyDecorations` task. A bare
		// `{ uri, fileName }` document crashes with `TypeError: r.getText is
		// not a function`. Reuse the existing live entry from
		// `__textDocuments` when present (it carries `getText`, `lineAt`, the
		// full `TextDocument` shape) and otherwise fall back to a thin
		// content-cache-backed shim so listeners stay non-crashing.
		case "$acceptVisibleEditorsChanged": {
			const VisPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const Uris: string[] = Array.isArray(VisPayload?.uris)
				? VisPayload.uris.filter((U: unknown) => typeof U === "string")
				: [];
			const Stubs = Uris.map((Uri, Index) => ({
				document: BuildTextDocumentShim(Context, Uri),
				selection: undefined,
				selections: [],
				visibleRanges: [],
				viewColumn: Index + 1,
				options: {},
			}));
			try {
				Emitter.emit("window.didChangeVisibleTextEditors", Stubs);
			} catch {
				/* listener threw */
			}
			break;
		}

		// `vscode.window.tabGroups.onDidChangeTabs` / `onDidChangeTabGroups`
		// - Sky reports a full tab-model snapshot whenever any
		// IEditorGroupsService group mutates. Payload:
		//   { groups: [{ id, isActive, tabs: [{ label, uri }] }] }
		// VS Code surfaces two events for the same underlying change
		// (tab-level + group-level). Cache the prior snapshot per Context
		// so listeners receive proper `{ opened, closed, changed }` diffs.
		case "$acceptTabsChanged": {
			const TabsPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const NewGroups: Array<{
				id: number;
				isActive: boolean;
				tabs: Array<{ label: string; uri: string }>;
			}> = Array.isArray(TabsPayload?.groups) ? TabsPayload.groups : [];

			// Cache the latest snapshot on the Context so
			// `window.tabGroups.all` getters (which read synchronously)
			// reflect the most recent workbench state. Same pattern as
			// `__terminals` / `__activeTerminal` on the Context anchor.
			const AnchorContext = Context as unknown as {
				__tabGroups?: Array<(typeof NewGroups)[number]>;
			};
			const PriorGroups = AnchorContext.__tabGroups ?? [];
			AnchorContext.__tabGroups = NewGroups;

			// Build flat tab lists keyed by URI for cheap diffing.
			const Flatten = (Groups: typeof NewGroups): Map<string, string> => {
				const Map_ = new Map<string, string>();
				for (const G of Groups) {
					for (const T of G.tabs ?? []) {
						if (T.uri) Map_.set(T.uri, T.label);
					}
				}
				return Map_;
			};
			const Prior = Flatten(PriorGroups);
			const Next = Flatten(NewGroups);
			const Opened: Array<{ uri: string; label: string }> = [];
			const Closed: Array<{ uri: string; label: string }> = [];
			for (const [Uri, Label] of Next)
				if (!Prior.has(Uri)) Opened.push({ uri: Uri, label: Label });
			for (const [Uri, Label] of Prior)
				if (!Next.has(Uri)) Closed.push({ uri: Uri, label: Label });

			try {
				Emitter.emit("window.didChangeTabs", {
					opened: Opened,
					closed: Closed,
					changed: [],
				});
				Emitter.emit("window.didChangeTabGroups", {
					opened: [],
					closed: [],
					changed: NewGroups,
				});
			} catch {
				/* listener threw */
			}
			break;
		}

		// `vscode.window.onDidChangeTextEditorVisibleRanges` - Sky reports
		// Monaco scroll changes debounced to ~60ms. Payload: `{ uri,
		// viewColumn, visibleRanges: IRange[] }`. Subscribers attach via
		// `Window/Namespace.ts:1714` (`MakeEventSubscriber(Context,
		// "window.didChangeTextEditorVisibleRanges")`). Build a minimal
		// TextEditor stub so listener callbacks that dereference
		// `.textEditor.document.uri` don't crash.
		case "$acceptVisibleRangesChanged": {
			const VRPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const Uri = typeof VRPayload?.uri === "string" ? VRPayload.uri : "";
			if (!Uri) {
				break;
			}
			const VisibleRanges = Array.isArray(VRPayload?.visibleRanges)
				? VRPayload.visibleRanges
				: [];
			try {
				Emitter.emit("window.didChangeTextEditorVisibleRanges", {
					textEditor: {
						document: BuildTextDocumentShim(Context, Uri),
						viewColumn: VRPayload.viewColumn,
						visibleRanges: VisibleRanges,
					},
					visibleRanges: VisibleRanges,
				});
			} catch {
				/* listener threw */
			}
			break;
		}

		// `vscode.window.onDidChangeTextEditorOptions` - Sky reports
		// Monaco config changes (tab size, insert-spaces, word-wrap).
		// Payload: `{ uri, viewColumn, options: { tabSize, insertSpaces,
		// changedConfiguration } }`. Same TextEditor stub shape as the
		// visible-ranges event above.
		case "$acceptTextEditorOptionsChanged": {
			const OptPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const Uri =
				typeof OptPayload?.uri === "string" ? OptPayload.uri : "";
			if (!Uri) {
				break;
			}
			const Options = OptPayload?.options ?? {};
			try {
				Emitter.emit("window.didChangeTextEditorOptions", {
					textEditor: {
						document: BuildTextDocumentShim(Context, Uri),
						viewColumn: OptPayload.viewColumn,
						options: Options,
					},
					options: Options,
				});
			} catch {
				/* listener threw */
			}
			break;
		}

		// `vscode.window.onDidChangeTextEditorDiffInformation` - Sky
		// subscribes Monaco's `onDidUpdateDiff` on the active diff
		// editor pane and forwards the resolved hunk list. Payload:
		// `{ modifiedUri, originalUri, changes: LineChange[] }`.
		// Subscribers attach via
		// `MakeEventSubscriber(Context, "window.didChangeTextEditorDiffInformation")`.
		// Event shape mirrors VS Code's proposed-API
		// `TextEditorDiffInformationChangeEvent`: `{ textEditor,
		// diffInformation }` where `diffInformation` carries the diff
		// metadata. We build a minimal TextEditor stub keyed on the
		// modified URI so the subscriber's `.textEditor.document.uri`
		// dereferences cleanly.
		case "$acceptTextEditorDiffInformationChanged": {
			const DiffPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const ModifiedURI =
				typeof DiffPayload?.modifiedUri === "string"
					? DiffPayload.modifiedUri
					: "";
			const OriginalURI =
				typeof DiffPayload?.originalUri === "string"
					? DiffPayload.originalUri
					: "";
			const Changes = Array.isArray(DiffPayload?.changes)
				? DiffPayload.changes
				: [];
			if (!ModifiedURI) {
				break;
			}
			try {
				Emitter.emit("window.didChangeTextEditorDiffInformation", {
					textEditor: {
						document: BuildTextDocumentShim(Context, ModifiedURI),
					},
					diffInformation: {
						modified: ModifiedURI,
						original: OriginalURI,
						changes: Changes,
					},
				});
			} catch {
				/* listener threw */
			}
			break;
		}

		// `vscode.window.onDidChangeTextEditorViewColumn` - Sky detects
		// per-group `onDidMoveEditor` (split-view shuffle, drag-and-drop,
		// `View: Move Editor to Group`) and forwards `{ uri, viewColumn }`.
		// Subscribers attach via
		// `MakeEventSubscriber(Context, "window.didChangeTextEditorViewColumn")`.
		// Event shape: `{ textEditor, viewColumn }` matching VS Code.
		case "$acceptTextEditorViewColumnChanged": {
			const VCPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const Uri = typeof VCPayload?.uri === "string" ? VCPayload.uri : "";
			const ViewColumn =
				typeof VCPayload?.viewColumn === "number"
					? VCPayload.viewColumn
					: 1;
			if (!Uri) {
				break;
			}
			try {
				Emitter.emit("window.didChangeTextEditorViewColumn", {
					textEditor: {
						document: BuildTextDocumentShim(Context, Uri),
						viewColumn: ViewColumn,
					},
					viewColumn: ViewColumn,
				});
			} catch {
				/* listener threw */
			}
			break;
		}

		// `vscode.window.onDidChangeActiveColorTheme` - Mountain fires
		// `$acceptActiveColorTheme` after `themes:set` completes. Payload:
		// `{ id, kind }` where kind ∈ {1: Light, 2: Dark, 3: HighContrast,
		// 4: HighContrastLight} matching VS Code's `ColorThemeKind` enum.
		// Subscribers attach via `MakeEventSubscriber(Context,
		// "window.didChangeActiveColorTheme")` in `Window/Namespace.ts:1041`.
		case "$acceptActiveColorTheme": {
			const ThemePayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const ThemeID =
				typeof ThemePayload?.id === "string" ? ThemePayload.id : "";
			const ThemeKind =
				typeof ThemePayload?.kind === "number" ? ThemePayload.kind : 2;
			try {
				Emitter.emit("window.didChangeActiveColorTheme", {
					kind: ThemeKind,
					id: ThemeID,
				});
			} catch {
				/* listener threw */
			}
			break;
		}

		// `vscode.commands.onDidExecuteCommand` - Mountain fires this after
		// every `commands:execute` round-trip. Payload: `{ command, arguments }`.
		// Fan out to the per-extension subscriber loop via the shared Emitter
		// channel `commands.executed`. The matching subscriber lives in
		// `Services/Handler/VscodeAPI/Commands/Namespace.ts::onDidExecuteCommand`
		// (replaces the dead Tauri-listen path that did not work in Node).
		case "$acceptCommandExecuted": {
			const ExecPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const CommandID =
				typeof ExecPayload?.command === "string"
					? ExecPayload.command
					: "";
			if (CommandID) {
				try {
					Emitter.emit("commands.executed", {
						command: CommandID,
						arguments: Array.isArray(ExecPayload?.arguments)
							? ExecPayload.arguments
							: [],
					});
				} catch {
					/* listener threw - keep dispatching */
				}
			}
			break;
		}

		case "$acceptTerminalClosed": {
			const ClosePayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const CloseID = ClosePayload?.id ?? ClosePayload;
			if (Context && CloseID !== undefined) {
				const All = ((Context as any).__terminals as any[]) ?? [];
				const Removed = All.filter(
					(T: any) => T?.handle === CloseID || T?.id === CloseID,
				);
				(Context as any).__terminals = All.filter(
					(T: any) => T?.handle !== CloseID && T?.id !== CloseID,
				);
				if (
					(Context as any).__activeTerminal?.handle === CloseID ||
					(Context as any).__activeTerminal?.id === CloseID
				) {
					(Context as any).__activeTerminal = undefined;

					Emitter.emit("window.didChangeActiveTerminal", undefined);
				}
				for (const Term of Removed) {
					Emitter.emit("window.didCloseTerminal", Term);
				}
			}
			break;
		}

		case "$acceptActiveTerminalChanged": {
			// Mountain fires this when Sky detects the user switched the
			// active terminal tab (ITerminalService.onDidChangeActiveInstance).
			// Payload: { id: number | null }
			const ActivePayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const ActiveID =
				ActivePayload?.id ??
				(typeof ActivePayload === "number" ? ActivePayload : null);
			if (ActiveID === null || ActiveID === undefined) {
				(Context as any).__activeTerminal = undefined;

				Emitter.emit("window.didChangeActiveTerminal", undefined);
			} else {
				const Found = ((Context as any).__terminals ?? []).find(
					(T: any) => T?.handle === ActiveID || T?.id === ActiveID,
				);
				if (Found) {
					(Context as any).__activeTerminal = Found;

					Emitter.emit("window.didChangeActiveTerminal", Found);
				}
			}
			break;
		}

		case "$acceptTerminalShellIntegrationActivated": {
			// Sky fires this once when OSC 633 ; A is first seen - the shell
			// reports that integration scripts are running. Sets a minimal
			// `shellIntegration` stub so `terminal.shellIntegration !== undefined`
			// and `onDidChangeTerminalShellIntegration` fires.
			const ActivatedPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const ActivatedID =
				ActivatedPayload?.id ??
				(typeof ActivatedPayload === "number"
					? ActivatedPayload
					: null);
			if (ActivatedID !== null && ActivatedID !== undefined) {
				const ActivatedTerm = ((Context as any).__terminals ?? []).find(
					(T: any) =>
						T?.handle === ActivatedID || T?.id === ActivatedID,
				);
				if (ActivatedTerm && !ActivatedTerm.shellIntegration) {
					ActivatedTerm.shellIntegration = {
						cwd: undefined,
						executeCommand: () => ({ read: async function* () {} }),
					};

					Emitter.emit("window.didChangeTerminalShellIntegration", {
						terminal: ActivatedTerm,
						shellIntegration: ActivatedTerm.shellIntegration,
					});
				}
			}
			break;
		}

		case "$acceptTerminalStateChanged": {
			// Sky fires OSC 633 ; B (command-input-begins) → Mountain →
			// here. Carries `{ id, interactedWith }`. Updates the cached
			// terminal entry's `state.isInteractedWith` flag and emits the
			// `window.didChangeTerminalState` event matching VS Code's
			// `TerminalState` shape: `{ isInteractedWith, shell? }`.
			const StatePayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const StateTermID = StatePayload?.id ?? null;
			const Interacted = Boolean(StatePayload?.interactedWith);
			if (StateTermID === null || StateTermID === undefined) {
				break;
			}
			const StateTerm = ((Context as any).__terminals ?? []).find(
				(T: any) => T?.handle === StateTermID || T?.id === StateTermID,
			);
			if (StateTerm) {
				const PrevState = StateTerm.state ?? {
					isInteractedWith: false,
				};

				const NextState = {
					...PrevState,

					isInteractedWith: Interacted,
				};

				StateTerm.state = NextState;

				try {
					Emitter.emit("window.didChangeTerminalState", StateTerm);
				} catch {
					/* listener threw */
				}
			} else {
				// Terminal not yet in the cache (race between creation
				// and first OSC sequence). Emit a minimal stub so any
				// subscriber registered against the bare id still sees
				// the state-change signal.
				try {
					Emitter.emit("window.didChangeTerminalState", {
						id: StateTermID,
						state: { isInteractedWith: Interacted },
					});
				} catch {
					/* listener threw */
				}
			}
			break;
		}

		case "$acceptTerminalCwdChange": {
			// Sky Bridge parses OSC 633 P;cwd= sequences and Mountain relays
			// here so extensions can read `.shellIntegration.cwd`.
			// Payload: { id: number | null, cwd: string }
			const CwdPayload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const CwdTermID = CwdPayload?.id ?? null;
			const NewCwd: string = CwdPayload?.cwd ?? "";
			if (NewCwd) {
				// Build a URI-like object so extensions can call .cwd.fsPath
				// without special-casing (VS Code's vscode.Uri shape).
				const CwdURI = {
					scheme: "file",

					authority: "",

					path: NewCwd,

					query: "",

					fragment: "",

					fsPath: NewCwd,

					toString: () => `file://${NewCwd}`,
				};
				const TermEntry = ((Context as any).__terminals ?? []).find(
					(T: any) => T?.handle === CwdTermID || T?.id === CwdTermID,
				);
				if (TermEntry) {
					TermEntry.shellIntegration = {
						...(TermEntry.shellIntegration ?? {}),
						cwd: CwdURI,
						executeCommand: () => ({ read: async function* () {} }),
					};
				}
				Emitter.emit("window.didChangeTerminalShellIntegration", {
					terminal: TermEntry ?? null,
					shellIntegration: { cwd: CwdURI },
				});
			}
			break;
		}

		case "$fileWatcher:event":
			// { handle, kind: "create"|"change"|"delete", path }
			{
				const Event = (
					Array.isArray(Parameters) ? Parameters[0] : Parameters
				) as
					| { handle?: string; kind?: string; path?: string }
					| undefined;
				if (Event?.handle && Event.kind && Event.path) {
					Emitter.emit(`fileWatcher:${Event.handle}`, {
						kind: Event.kind,
						path: Event.path,
					});
				}
			}
			break;
		// Debug session lifecycle. Mountain emits these via
		// `IPCProvider.SendNotificationToSideCar` from `DebugProvider.rs`
		// whenever a debug adapter starts/stops or a DAP custom event
		// arrives. The corresponding `vscode.debug.onDid*` listeners in
		// `DebugNamespace.ts` subscribe to the channels emitted below,
		// so re-emitting under the canonical short name is what makes
		// the extension-facing event fire.
		case "$onDidStartDebugSession": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			if (Context && Payload) {
				(Context as any).__activeDebugSession = Payload;
			}

			// `onDebug` activation family: debug-session start is the
			// available trigger on this side. Fire-and-forget so the
			// listeners below receive the event without waiting on
			// activation; already-active extensions are skipped by the
			// activation handler's dedupe.
			if (Context?.ActivateByEvent) {
				void Context.ActivateByEvent("onDebug").catch(() => {});

				const SessionType =
					typeof Payload?.type === "string" ? Payload.type : "";

				if (SessionType) {
					void Context.ActivateByEvent(
						`onDebugResolve:${SessionType}`,
					).catch(() => {});

					void Context.ActivateByEvent(
						`onDebugAdapterProtocolTracker:${SessionType}`,
					).catch(() => {});
				}
			}

			Emitter.emit("debug.didStartSession", Payload);
			break;
		}
		case "$onDidTerminateDebugSession": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			if (Context) {
				const Current = (Context as any).__activeDebugSession;

				if (Current?.id && Payload?.id && Current.id === Payload.id) {
					(Context as any).__activeDebugSession = undefined;
				}
			}
			Emitter.emit("debug.didTerminateSession", Payload);
			break;
		}
		case "$onDidChangeActiveDebugSession": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			if (Context) {
				(Context as any).__activeDebugSession = Payload ?? undefined;
			}
			Emitter.emit("debug.didChangeActiveSession", Payload);
			break;
		}
		case "$onDidReceiveDebugSessionCustomEvent": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			Emitter.emit("debug.didReceiveCustomEvent", Payload);
			break;
		}
		case "$onDidChangeBreakpoints": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			Emitter.emit("debug.didChangeBreakpoints", Payload);
			break;
		}
		case "$onDidChangeActiveStackItem": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			Emitter.emit("debug.didChangeActiveStackItem", Payload);
			break;
		}
		// Custom-editor document lifecycle. Mountain forwards each
		// workbench-side save / revert / backup request as one of the
		// `$onSave*Document` / `$onRevertCustomDocument` reverse-RPCs.
		// We re-emit on a `customEditor.*` channel so the matching
		// provider in `CustomEditorProviders` can dispatch through the
		// stored provider methods. The actual provider invocation is
		// done by `WindowNamespace`'s `handleCustomDocumentLifecycle`
		// helper which subscribes to these emitter channels.
		// `$resolveCustomEditor` is fired by the workbench when a user
		// opens a file under a registered custom-editor viewType. Mountain
		// forwards the positional payload `[ResourceUriComponents,
		// ViewType, WebviewPanelHandle]` from
		// `Track/Effect/CreateEffectForRequest/Webview.rs`. Without this
		// case, the workbench's "Open With…" dispatch silently drops every
		// custom-editor open - Jupyter notebooks, hex viewer, image
		// preview, etc. all fail to load. Look up the registered provider
		// by viewType, build a minimal `CustomDocument` shape (what the
		// provider's `resolveCustomEditor(document, webviewPanel, token)`
		// expects), and invoke. Errors are caught so a buggy provider
		// never crashes the host.
		case "$resolveCustomEditor": {
			const Args = Array.isArray(Parameters) ? Parameters : [];
			const UriComponents = Args[0] as unknown;
			const ViewType = (Args[1] as string | undefined) ?? "";
			const WebviewPanelHandle = Args[2] as unknown;
			const ProviderEntry =
				WindowNamespaceModule.CustomEditorProvidersByViewType.get(
					ViewType,
				);
			if (!ProviderEntry) {
				try {
					process.stdout.write(
						`[NotificationHandler] $resolveCustomEditor: no provider for viewType="${ViewType}"\n`,
					);
				} catch {}
				break;
			}
			const Provider = ProviderEntry.Provider as Record<string, unknown>;
			const Method = ProviderEntry.Readonly
				? "resolveCustomEditor"
				: typeof Provider["resolveCustomTextEditor"] === "function"
					? "resolveCustomTextEditor"
					: "resolveCustomEditor";
			const Resolve = Provider[Method] as
				((...A: unknown[]) => unknown) | undefined;
			if (typeof Resolve !== "function") {
				try {
					process.stdout.write(
						`[NotificationHandler] $resolveCustomEditor: provider for "${ViewType}" lacks ${Method}()\n`,
					);
				} catch {}
				break;
			}
			// Workbench-side `CustomDocument` shape: extension code reads
			// `document.uri` (a real `Uri`) and treats the rest as opaque
			// state it owns. We synthesise the minimum surface from the
			// wire payload; rich save / backup state flows through the
			// `customEditor.*` reverse-RPCs handled below.
			const Document = {
				uri: HydrateURI(UriComponents) ?? UriComponents,
				dispose: () => {},
			};
			const WebviewPanel = {
				handle: WebviewPanelHandle,
				viewType: ViewType,
				webview: {
					// Providers (Roo, Claude, Continue) post their init
					// message inside resolveCustomEditor - it must reach the
					// real workbench webview, keyed by the handle Mountain
					// sent in Args[2]. Same wire as the WebviewView proxy:
					// `webview.postMessage` → Webview.rs → sky relay.
					postMessage: (Message: unknown): Promise<boolean> => {
						if (WebviewPanelHandle == null || !Context) {
							return Promise.resolve(false);
						}

						return Context.SendToMountain("webview.postMessage", {
							handle: WebviewPanelHandle,
							message: Message,
						})
							.then(() => true)
							.catch(() => false);
					},

					// Setter forwards to the workbench panel; getter returns
					// the last value set through this proxy.
					get html() {
						return (this as { __html?: string }).__html ?? "";
					},

					set html(Value: string) {
						(this as { __html?: string }).__html = Value;

						if (WebviewPanelHandle != null && Context) {
							void Context.SendToMountain("webview.setHtml", {
								handle: WebviewPanelHandle,
								html: Value,
							}).catch(() => {});
						}
					},

					options: {},

					cspSource: "vscode-webview:",
				},
				dispose: () => {},
				onDidDispose: () => ({ dispose: () => {} }),
				onDidChangeViewState: () => ({ dispose: () => {} }),
			};
			try {
				const Result = Resolve.call(Provider, Document, WebviewPanel, {
					isCancellationRequested: false,
				}) as unknown;
				if (
					Result &&
					typeof (Result as PromiseLike<unknown>).then === "function"
				) {
					(Result as PromiseLike<unknown>).then(
						() => {},

						(Error: unknown) => {
							try {
								process.stdout.write(
									`[NotificationHandler] $resolveCustomEditor: provider for "${ViewType}" rejected: ${
										Error instanceof globalThis.Error
											? Error.message
											: String(Error)
									}\n`,
								);
							} catch {}
						},
					);
				}
			} catch (Error) {
				try {
					process.stdout.write(
						`[NotificationHandler] $resolveCustomEditor: provider for "${ViewType}" threw: ${
							Error instanceof globalThis.Error
								? Error.message
								: String(Error)
						}\n`,
					);
				} catch {}
			}
			break;
		}
		case "$onSaveCustomDocument":
		case "$onSaveCustomDocumentAs":
		case "$onRevertCustomDocument":
		case "$onBackupCustomDocument":
		case "$onWillSaveCustomDocument":
		case "$onDidChangeCustomDocument": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			// Map Mountain's `$on…CustomDocument` reverse-RPC names to the
			// channel suffixes that `WindowNamespace.ts:198-206` subscribes
			// to. Save variants drop the `Custom` infix
			// (`$onSaveCustomDocument` → `saveDocument`); revert / backup
			// / willSave / didChange keep `Custom` because the subscriber
			// channel includes it. Keeping this as an explicit table beats
			// the previous `slice` heuristic which produced
			// `customEditor.saveCustomDocument` and silently failed every
			// listener match.
			const ChannelMap: Record<string, string> = {
				$onSaveCustomDocument: "saveDocument",
				$onSaveCustomDocumentAs: "saveDocumentAs",
				$onRevertCustomDocument: "revertCustomDocument",
				$onBackupCustomDocument: "backupCustomDocument",
				$onWillSaveCustomDocument: "willSaveCustomDocument",
				$onDidChangeCustomDocument: "didChangeCustomDocument",
			};
			const Suffix = ChannelMap[Method] ?? Method;
			Emitter.emit(`customEditor.${Suffix}`, Payload);
			break;
		}

		// Tree view selection/visibility/collapse/expand forwarded from Sky → Mountain
		case "$treeView:selectionChanged": {
			const P = Array.isArray(Parameters) ? Parameters[0] : Parameters;
			const ViewID = P?.viewId ?? P?.id ?? "";
			const ViewEmitters: Map<string, unknown> = (Context as any)
				?.__treeViewEmitters;
			if (ViewID && ViewEmitters) {
				const Emitter2 = ViewEmitters.get(ViewID) as any;

				Emitter2?.emit("treeView.selectionChanged", {
					selection: P?.selection ?? [],
				});
			}
			break;
		}
		case "$treeView:visibilityChanged": {
			const P = Array.isArray(Parameters) ? Parameters[0] : Parameters;
			const ViewID = P?.viewId ?? P?.id ?? "";
			const ViewEmitters: Map<string, unknown> = (Context as any)
				?.__treeViewEmitters;
			if (ViewID && ViewEmitters) {
				const Emitter2 = ViewEmitters.get(ViewID) as any;
				Emitter2?.emit("treeView.visibilityChanged", {
					visible: P?.visible ?? false,
				});
			}
			break;
		}
		case "$treeView:collapseElement": {
			const P = Array.isArray(Parameters) ? Parameters[0] : Parameters;
			const ViewID = P?.viewId ?? "";
			const ViewEmitters: Map<string, unknown> = (Context as any)
				?.__treeViewEmitters;
			if (ViewID && ViewEmitters) {
				const Emitter2 = ViewEmitters.get(ViewID) as any;
				Emitter2?.emit("treeView.collapseElement", {
					element: P?.element,
				});
			}
			break;
		}
		case "$treeView:expandElement": {
			const P = Array.isArray(Parameters) ? Parameters[0] : Parameters;
			const ViewID = P?.viewId ?? "";
			const ViewEmitters: Map<string, unknown> = (Context as any)
				?.__treeViewEmitters;
			if (ViewID && ViewEmitters) {
				const Emitter2 = ViewEmitters.get(ViewID) as any;
				Emitter2?.emit("treeView.expandElement", {
					element: P?.element,
				});
			}
			break;
		}

		// File lifecycle events fired by Mountain's VFS handlers after disk
		// mutations. These populate `onDidCreateFiles`, `onDidDeleteFiles`,
		// `onDidRenameFiles` for extensions like GitLens that track workspace
		// file changes outside of the editor's open-document flow.
		case "$acceptDidCreateFiles": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const Files = Array.isArray(Payload?.files) ? Payload.files : [];
			if (Files.length > 0) {
				WorkspaceEventEmitter?.emit("didCreateFiles", { files: Files });
			}
			break;
		}
		case "$acceptDidDeleteFiles": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const Files = Array.isArray(Payload?.files) ? Payload.files : [];
			if (Files.length > 0) {
				WorkspaceEventEmitter?.emit("didDeleteFiles", { files: Files });
			}
			break;
		}
		case "$acceptDidRenameFiles": {
			const Payload = Array.isArray(Parameters)
				? Parameters[0]
				: Parameters;
			const Files = Array.isArray(Payload?.files) ? Payload.files : [];
			if (Files.length > 0) {
				WorkspaceEventEmitter?.emit("didRenameFiles", { files: Files });
			}
			break;
		}

		default:
			// Generic handler for unknown notification types - survive
			// esbuild's production `drop: ["console"]` so unknown routes are
			// still grep-able in shipped builds.
			try {
				process.stdout.write(
					`[NotificationHandler] Generic notification handler for: ${Method}\n`,
				);
			} catch {}
			try {
				Emitter.emit("unknownNotification", {
					method: Method,
					parameters: Parameters,
				});
			} catch (EmitError) {
				// `EventEmitter.emit` rethrows the FIRST listener that
				// throws synchronously, abandoning the rest. Wrapping
				// here keeps the dispatcher itself robust against a
				// buggy "unknownNotification" subscriber. The error is
				// swallowed because the only purpose of this branch is
				// observability for unknown methods - failing the
				// notification dispatch on a logger crash would be
				// strictly worse than continuing.
				try {
					process.stdout.write(
						`[NotificationHandler] unknownNotification subscriber threw for ${Method}: ${
							(EmitError as any)?.message ?? String(EmitError)
						}\n`,
					);
				} catch {}
			}
	}
};

export default HandleSpecificNotification;

/**
 * # Cocoon/Source/Protocol/EditorFlow.ts: full-state editor/selection/active-editor/tab flow.
 *
 * @module Protocol/EditorFlow
 *
 * ## Contract
 *
 * - One `EditorFlowState` is kept per `ReverseState` (initialized by
 *   `CreateState` and stored on `State.EditorFlow`) and tracks:
 *   - `Documents`: document key -> `{ Uri, Version, IsDirty, IsReadonly,
 *     LanguageId, Lines, Phase }`.
 *   - `Editors`: editor id -> `{ Id, Uri, Key, ViewColumn, Selections,
 *     Options, VisibleRanges, DiffInfo, Phase, History }`.
 *   - `EditorByKey`: document key -> editor id.
 *   - `Visible`: editor ids currently announced through `addedEditors`.
 *   - `TabGroups`: normalized tab groups/tabs (`EditorFlowTabGroup`).
 *   - `ActiveEditor`: the active editor id or `null`.
 * - State machine:
 *   - `DocumentOpened`: `$acceptModelAdded` / `addedDocuments` opens a
 *     document (`Documents` entry, line mirror, `Phase = DocumentOpened`).
 *   - `EditorAttached`: `$acceptVisibleEditorsChanged`, `addedEditors`, or a
 *     URI-keyed legacy property event attaches an editor for an open document
 *     and emits it through `addedEditors` before any property event.
 *   - `Active`: `window.didChangeActiveTextEditor` / `newActiveEditor` marks an
 *     attached editor active.
 *   - `PropertiesChanged`: `$acceptVisibleRangesChanged` /
 *     `$acceptTextEditorOptionsChanged` / `window.didChangeTextEditorSelection`
 *     / `$acceptTextEditorViewColumnChanged` /
 *     `$acceptTextEditorDiffInformationChanged` / `$acceptEditorPropertiesChanged`
 *     / `$acceptEditorPositionData` / `$acceptEditorDiffInformation` update an
 *     attached editor.
 *   - `EditorDetached`: removal from the visible set, `removedEditors`, or
 *     document removal detaches the editor before its document is removed.
 * - Invariants:
 *   - An editor id exists in `Editors` (and was announced through
 *     `addedEditors`) before any properties/position/diff event reaches
 *     `ExtHostEditors`.
 *   - `newActiveEditor` is always `null` or an editor present after the
 *     delta's removals and additions.
 *   - Removing a document detaches its editors in the state, includes them in
 *     `removedEditors` in the same delta, and clears a removed active editor
 *     with `newActiveEditor: null`.
 *   - Unknown explicit editor ids, tab groups, tabs, and editors referencing a
 *     document that is not present in the delta raise
 *     `GrpcError(InvalidArgument, "Cocoon:Reverse:<Kind>:<method>:<detail>")`.
 *     Unknown `removedEditors` / `removedDocuments` entries are idempotent
 *     (matching vanilla `$acceptDocumentsAndEditorsDelta`). Legacy URI-keyed
 *     events whose document was never announced are ignored (no editor can be
 *     attached without a document).
 * - Vanilla wire conversion (verified against
 *   `Element/Rest/Target/Microsoft/VSCode/out/vs/workbench/api/common/`):
 *   - `extHostDocumentsAndEditors.js` `addedDocuments` entries:
 *     `{ uri, versionId, lines, EOL, languageId, isDirty, isReadonly,
 *     encoding }`; `addedEditors` entries: `{ id, documentUri, selections,
 *     options, visibleRanges, editorPosition }`; delta keys:
 *     `removedDocuments`, `addedDocuments`, `removedEditors`, `addedEditors`,
 *     `newActiveEditor`.
 *   - `extHostTypeConverters.js` `Selection.to` / `Range.to` subtract 1 from
 *     wire line/column numbers, so `Selections` / `VisibleRanges` DTOs are
 *     1-based; `ViewColumn.to` adds 1 to `editorPosition`, so
 *     `editorPosition` / `viewColumn` tab DTOs are 0-based
 *     `EditorGroupColumn` values. Mountain/Sky `viewColumn` payloads are
 *     1-based and are converted with `-1`.
 *   - `extHostTextEditors.js` `$acceptEditorPropertiesChanged(id, data)`
 *     accepts `{ options, selections: { selections, source }, visibleRanges }`;
 *     `$acceptEditorPositionData({ [id]: position })`;
 *     `$acceptEditorDiffInformation(id, diffInformation)` where each entry is
 *     `{ documentVersion, original, modified, changes }` and each change is
 *     `[originalStartLine, originalEndLineExclusive, modifiedStartLine,
 *     modifiedEndLineExclusive]`.
 *   - `extHostEditorTabs.js` group DTOs are
 *     `{ groupId, isActive, viewColumn, tabs: [{ id, label, input, isActive,
 *     isDirty, isPinned, isPreview }] }`; `input.kind` is
 *     `TabInputKind` (1 = TextInput, 2 = TextDiffInput, ...); tab operations
 *     are `{ kind, groupId, index, oldIndex?, tabDto }` with
 *     `TabModelOperationKind` 0 open, 1 close, 2 update, 3 move.
 *   - `TabInputKind` values (compiled `extHost.protocol.js`): 0 UnknownInput,
 *     1 TextInput, 2 TextDiffInput, 3 TextMergeInput, 4 NotebookInput,
 *     5 NotebookDiffInput, 6 CustomEditorInput, 7 WebviewEditorInput,
 *     8 TerminalEditorInput, 9 InteractiveEditorInput, 10 ChatEditorInput,
 *     11 MultiDiffEditorInput. Sky's per-tab `input` descriptor is forwarded
 *     by Mountain verbatim and mapped to these kinds; an explicit `input`
 *     with an unknown/missing kind becomes `UnknownInput` (it is not guessed
 *     from `uri`), while a tab with no `input` field at all keeps the legacy
 *     inference (`uri` -> `TextInput`, otherwise `UnknownInput`).
 *   - Tab state machine: `TabOpened` (open tab DTO or full model resync) ->
 *     `InputResolved` (`NormalizeTabInput` maps `input.kind` and its
 *     per-kind URI/viewType fields) -> `Notified` (`$acceptEditorTabModel` /
 *     `$acceptTabOperation` carrying the resolved `tabDto.input`).
 *   - URIs are normalized to `{ scheme, authority, path, query, fragment }`.
 * - Routes are notification-only and are registered by `BuildEditorFlowRoutes`
 *   in `Protocol/Reverse.ts`; the primary keys are the vanilla
 *   `ExtHost*$<method>` names and Mountain's legacy names are aliases to the
 *   same handlers.
 * - `ResolveEditorIdForUri(Uri, Position?, TimeoutMs?) -> Promise<string |
 *   undefined>`: resolves the ext-host editor id for a document URI after a
 *   `showTextDocument` request opened it. It first returns an already-mirrored
 *   editor for the URI, otherwise attaches one to a live flow whose document is
 *   mirrored and announces it through `$acceptDocumentsAndEditorsDelta`
 *   (`addedEditors`), waiting up to `TimeoutMs` for the document mirror to
 *   appear. State machine: `OpenRequested` -> `EditorShown` ->
 *   `EditorIdReturned`. `Protocol/Reverse` registers it with `Protocol/Relay`
 *   (`RegisterShowTextDocumentResolver`) so `$tryShowTextDocument` replies with
 *   an id the ext host's `ExtHostDocumentsAndEditors.getEditor(id)` knows.
 *
 * ## Limits
 *
 * - One editor per document: legacy URI-keyed events cannot address two
 *   editors showing the same document.
 * - Legacy Sky tab snapshots (`{ groups: [{ id, isActive, tabs: [{ label,
 *   uri }] }] }`) without per-tab flags fall back to inferring the active tab
 *   from the active editor URI and default the dirty/pin/preview flags to
 *   `false`; current Sky sends `id`, `input`, `isActive`, `isDirty`, `isPinned`,
 *   `isPreview` and group `viewColumn` explicitly.
 * - `$acceptModelChanged` (owned by the model/document family) updates only
 *   the line mirror; document metadata kept here (`IsDirty`, `Version`,
 *   `Lines`) is not refreshed by that route.
 * - `$acceptTabGroupUpdate` / `$acceptTabOperation` require the group (and
 *   tab, for update/close/move) to be present in the mirrored tab model first.
 * - `$acceptTabGroupUpdate` updates only group-level fields (`groupId`,
 *   `isActive`, `viewColumn`) and keeps the mirrored tabs, matching vanilla
 *   `acceptGroupDtoUpdate`; tab membership changes come from
 *   `$acceptTabOperation` or a full `$acceptEditorTabModel` resync.
 * - Tab-level changes use `$acceptTabOperation` (`TAB_OPEN` / `TAB_CLOSE` /
 *   `TAB_UPDATE` / `TAB_MOVE`), group-level changes use
 *   `$acceptTabGroupUpdate` for the changed group only, and a full
 *   `$acceptEditorTabModel` resync is reserved for structural group-set
 *   changes (group added / removed / reordered) or the first snapshot. That
 *   keeps ext-host `onDidChangeTabGroups` precise (`changed` only names the
 *   group that actually changed) instead of marking every group changed.
 * - Both the vanilla `ExtHostEditorTabs$*` names and the bare Mountain names
 *   (`$acceptEditorTabModel`, `$acceptTabGroupUpdate`, `$acceptTabOperation`)
 *   map to the same handlers.
 * - Empty `$acceptTabsChanged` snapshots are recorded but not forwarded
 *   because vanilla `$acceptEditorTabModel` asserts an active group.
 */

import { NormalizeUri } from "./InitData.js";

import { GrpcError, GrpcStatus } from "./Server.js";

import type { ReverseRoute, ReverseState } from "./Reverse.js";

/** Lifecycle phases of one mirrored editor. */
export type EditorLifecyclePhase =
	"EditorAttached" | "Active" | "PropertiesChanged" | "EditorDetached";

/** Lifecycle phases of one mirrored document. */
export type DocumentLifecyclePhase = "DocumentOpened" | "DocumentRemoved";

/** One mirrored document. */
export interface EditorFlowDocument {
	Uri: any;

	Key: string;

	Version: number;

	IsDirty: boolean;

	IsReadonly: boolean;

	LanguageId: string;

	Lines: string[];

	Phase: DocumentLifecyclePhase;
}

/** One mirrored text editor (`id -> {uri, viewColumn, selections, options, visibleRanges, diffInfo}`). */
export interface EditorFlowEditor {
	Id: string;

	Uri: any;

	Key: string;

	/** 0-based `EditorGroupColumn`. */
	ViewColumn: number;

	/** Vanilla 1-based `Selection` DTOs. */
	Selections: any[];

	/** Complete vanilla `TextEditorOptions` DTO. */
	Options: any;

	/** Vanilla 1-based `Range` DTOs. */
	VisibleRanges: any[];

	/** Vanilla `ITextEditorDiffInformation[]` or `undefined`. */
	DiffInfo: any;

	Phase: EditorLifecyclePhase;

	History: string[];
}

/** One mirrored tab. */
export interface EditorFlowTab {
	Id: string;

	Label: string;

	Input: any;

	IsActive: boolean;

	IsDirty: boolean;

	IsPinned: boolean;

	IsPreview: boolean;
}

/** One mirrored tab group. */
export interface EditorFlowTabGroup {
	GroupId: string;

	IsActive: boolean;

	/** 0-based `EditorGroupColumn`. */
	ViewColumn: number;

	Tabs: EditorFlowTab[];
}

/** Complete editor/tab state for one reverse dispatcher. */
export interface EditorFlowState {
	Documents: Map<string, EditorFlowDocument>;

	Editors: Map<string, EditorFlowEditor>;

	EditorByKey: Map<string, string>;

	Visible: Set<string>;

	TabGroups: EditorFlowTabGroup[];

	ActiveEditor: string | null;

	NextEditorId: number;
}

/** Creates an empty editor-flow state. */
export function CreateEditorFlowState(): EditorFlowState {
	return {
		ActiveEditor: null,

		Documents: new Map<string, EditorFlowDocument>(),

		EditorByKey: new Map<string, string>(),

		Editors: new Map<string, EditorFlowEditor>(),

		// Start high so a synthetic id cannot collide with ext-host editor ids
		// that survived a reconnect.
		NextEditorId: 1_000_000 + Math.floor(Math.random() * 1_000_000),

		TabGroups: [],

		Visible: new Set<string>(),
	};
}

/**
 * Live editor-flow states (most recently registered last) and their reverse
 * states, used by `ResolveEditorIdForUri` to map a URI to the ext-host editor
 * id announced through `$acceptDocumentsAndEditorsDelta`.
 */
const LiveEditorFlows = new Map<EditorFlowState, ReverseState>();

/** Records one live flow so URI lookups can reach its editors. */
function TrackLiveFlow(Flow: EditorFlowState, State: ReverseState): void {
	if (!LiveEditorFlows.has(Flow)) LiveEditorFlows.set(Flow, State);
}

/** Returns (creating on first use) the editor-flow state attached to `State`. */
export function EditorFlowStateOf(State: ReverseState): EditorFlowState {
	const Host = State as any;

	if (Host.EditorFlow) {
		const Existing = Host.EditorFlow as EditorFlowState;

		TrackLiveFlow(Existing, State);

		return Existing;
	}

	const Created = CreateEditorFlowState();

	Host.EditorFlow = Created;

	TrackLiveFlow(Created, State);

	return Created;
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

/** Stable map key for one URI component record (matches `Reverse.ts`). */
function KeyOf(Uri: any): string {
	return JSON.stringify([
		Uri?.scheme ?? "",

		Uri?.authority ?? "",

		Uri?.path ?? "",

		Uri?.query ?? "",

		Uri?.fragment ?? "",
	]);
}

/** Human-readable URI label used in explicit error messages. */
function UriLabelOf(Uri: any): string {
	return `${Uri?.scheme ?? ""}://${Uri?.authority ?? ""}${Uri?.path ?? ""}`;
}

/** Normalizes a URI value and rejects a non-URI value. */
function NormalizeRequiredUri(Value: any, Method: string): any {
	const Uri = NormalizeUri(Value);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
}

/** Extracts a required editor id from a string or number value. */
function EditorIdOf(Value: any, Method: string): string {
	if (typeof Value === "string" && Value.length > 0) return Value;

	if (typeof Value === "number" && Number.isFinite(Value)) {
		return String(Value);
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingEditorId:${Method}`,
	);
}

/** Reads a finite positive integer option with a fallback. */
function PositiveIntOr(Value: any, Fallback: number): number {
	return typeof Value === "number" && Number.isFinite(Value) && Value > 0
		? Math.floor(Value)
		: Fallback;
}

/** Normalizes a vanilla 0-based `EditorGroupColumn` value. */
function NormalizeEditorPosition(
	Value: any,

	Method: string,

	Id: string,
): number {
	if (Value === undefined || Value === null) return 0;

	if (typeof Value === "number" && Number.isFinite(Value) && Value >= 0) {
		return Math.floor(Value);
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:InvalidEditorPosition:${Method}:${Id}`,
	);
}

/** Converts Mountain's selection list into vanilla 1-based `Selection` DTOs. */
function SelectionDtosOf(Value: any): any[] {
	const List = Array.isArray(Value) ? Value : Value ? [Value] : [];

	const Out = List.map((Each: any) => {
		if (!Each || typeof Each !== "object") return undefined;

		if (
			typeof Each.selectionStartLineNumber === "number" &&
			typeof Each.selectionStartColumn === "number" &&
			typeof Each.positionLineNumber === "number" &&
			typeof Each.positionColumn === "number"
		) {
			return {
				positionColumn: Each.positionColumn,

				positionLineNumber: Each.positionLineNumber,

				selectionStartColumn: Each.selectionStartColumn,

				selectionStartLineNumber: Each.selectionStartLineNumber,
			};
		}

		if (
			typeof Each.startLineNumber === "number" &&
			typeof Each.startColumn === "number" &&
			typeof Each.endLineNumber === "number" &&
			typeof Each.endColumn === "number"
		) {
			return {
				positionColumn: Each.endColumn,

				positionLineNumber: Each.endLineNumber,

				selectionStartColumn: Each.startColumn,

				selectionStartLineNumber: Each.startLineNumber,
			};
		}

		if (
			Each.anchor &&
			Each.active &&
			typeof Each.anchor.line === "number" &&
			typeof Each.anchor.character === "number" &&
			typeof Each.active.line === "number" &&
			typeof Each.active.character === "number"
		) {
			return {
				positionColumn: Each.active.character + 1,

				positionLineNumber: Each.active.line + 1,

				selectionStartColumn: Each.anchor.character + 1,

				selectionStartLineNumber: Each.anchor.line + 1,
			};
		}

		if (
			Each.start &&
			Each.end &&
			typeof Each.start.line === "number" &&
			typeof Each.start.character === "number" &&
			typeof Each.end.line === "number" &&
			typeof Each.end.character === "number"
		) {
			return {
				positionColumn: Each.end.character + 1,

				positionLineNumber: Each.end.line + 1,

				selectionStartColumn: Each.start.character + 1,

				selectionStartLineNumber: Each.start.line + 1,
			};
		}

		return undefined;
	}).filter(Boolean);

	if (Out.length === 0) {
		return [
			{
				positionColumn: 1,

				positionLineNumber: 1,

				selectionStartColumn: 1,

				selectionStartLineNumber: 1,
			},
		];
	}

	return Out;
}

/** Converts Mountain's visible-range list into vanilla 1-based `Range` DTOs. */
function RangeDtosOf(Value: any): any[] {
	const List = Array.isArray(Value) ? Value : Value ? [Value] : [];

	return List.map((Each: any) => {
		if (!Each || typeof Each !== "object") return undefined;

		if (
			typeof Each.startLineNumber === "number" &&
			typeof Each.startColumn === "number" &&
			typeof Each.endLineNumber === "number" &&
			typeof Each.endColumn === "number"
		) {
			return {
				endColumn: Each.endColumn,

				endLineNumber: Each.endLineNumber,

				startColumn: Each.startColumn,

				startLineNumber: Each.startLineNumber,
			};
		}

		if (
			Each.start &&
			Each.end &&
			typeof Each.start.line === "number" &&
			typeof Each.start.character === "number" &&
			typeof Each.end.line === "number" &&
			typeof Each.end.character === "number"
		) {
			return {
				endColumn: Each.end.character + 1,

				endLineNumber: Each.end.line + 1,

				startColumn: Each.start.character + 1,

				startLineNumber: Each.start.line + 1,
			};
		}

		if (
			Each.start &&
			Each.end &&
			typeof Each.start.lineNumber === "number" &&
			typeof Each.start.column === "number" &&
			typeof Each.end.lineNumber === "number" &&
			typeof Each.end.column === "number"
		) {
			return {
				endColumn: Each.end.column,

				endLineNumber: Each.end.lineNumber,

				startColumn: Each.start.column,

				startLineNumber: Each.start.lineNumber,
			};
		}

		return undefined;
	}).filter(Boolean);
}

/** Builds a complete vanilla `TextEditorOptions` DTO, preserving `Fallback` fields. */
function EditorOptionsDtoOf(Value: any, Fallback?: any): any {
	const Raw =
		Value && typeof Value === "object" && !Array.isArray(Value)
			? Value
			: {};

	const Base =
		Fallback && typeof Fallback === "object" && !Array.isArray(Fallback)
			? Fallback
			: {};

	const TabSize = PositiveIntOr(
		Raw.tabSize ?? Raw.TabSize,

		PositiveIntOr(Base.tabSize, 4),
	);

	const IndentSize = PositiveIntOr(
		Raw.indentSize ?? Raw.originalIndentSize ?? Raw.IndentSize,

		PositiveIntOr(Base.indentSize ?? Base.originalIndentSize, TabSize),
	);

	return {
		cursorStyle:
			typeof Raw.cursorStyle === "number"
				? Raw.cursorStyle
				: typeof Base.cursorStyle === "number"
					? Base.cursorStyle
					: 1,

		indentSize: IndentSize,

		insertSpaces:
			typeof Raw.insertSpaces === "boolean"
				? Raw.insertSpaces
				: typeof Base.insertSpaces === "boolean"
					? Base.insertSpaces
					: true,

		lineNumbers:
			typeof Raw.lineNumbers === "number"
				? Raw.lineNumbers
				: typeof Base.lineNumbers === "number"
					? Base.lineNumbers
					: 1,

		originalIndentSize: IndentSize,

		tabSize: TabSize,
	};
}

/** Converts one Monaco `ILineChange` or vanilla tuple into an exclusive range tuple. */
function DiffLineChangeOf(Change: any, Method: string): number[] {
	if (Array.isArray(Change)) {
		const [OriginalStart, OriginalEnd, ModifiedStart, ModifiedEnd] = Change;

		if (
			typeof OriginalStart === "number" &&
			typeof OriginalEnd === "number" &&
			typeof ModifiedStart === "number" &&
			typeof ModifiedEnd === "number" &&
			Number.isFinite(OriginalStart) &&
			Number.isFinite(OriginalEnd) &&
			Number.isFinite(ModifiedStart) &&
			Number.isFinite(ModifiedEnd)
		) {
			return [OriginalStart, OriginalEnd, ModifiedStart, ModifiedEnd];
		}

		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidDiffChange:${Method}`,
		);
	}

	const OriginalStart =
		typeof Change?.originalStartLineNumber === "number"
			? Change.originalStartLineNumber
			: 0;

	const ModifiedStart =
		typeof Change?.modifiedStartLineNumber === "number"
			? Change.modifiedStartLineNumber
			: 0;

	const OriginalEnd =
		typeof Change?.originalEndLineNumberExclusive === "number"
			? Change.originalEndLineNumberExclusive
			: typeof Change?.originalEndLineNumber === "number" &&
				  Change.originalEndLineNumber > 0 &&
				  Change.originalEndLineNumber >= OriginalStart
				? Change.originalEndLineNumber + 1
				: OriginalStart;

	const ModifiedEnd =
		typeof Change?.modifiedEndLineNumberExclusive === "number"
			? Change.modifiedEndLineNumberExclusive
			: typeof Change?.modifiedEndLineNumber === "number" &&
				  Change.modifiedEndLineNumber > 0 &&
				  Change.modifiedEndLineNumber >= ModifiedStart
				? Change.modifiedEndLineNumber + 1
				: ModifiedStart;

	return [OriginalStart, OriginalEnd, ModifiedStart, ModifiedEnd];
}

/** Normalizes vanilla `ITextEditorDiffInformation[] | undefined`. */
function NormalizeDiffInformation(Value: any, Method: string): any {
	if (Value === undefined || Value === null) return undefined;

	if (!Array.isArray(Value)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidDiffInformation:${Method}`,
		);
	}

	return Value.map((Entry: any) => {
		if (!Entry || typeof Entry !== "object" || Array.isArray(Entry)) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidDiffInformation:${Method}`,
			);
		}

		const Original = NormalizeRequiredUri(
			Entry.original ?? Entry.originalUri,

			Method,
		);

		const Modified = NormalizeRequiredUri(
			Entry.modified ?? Entry.modifiedUri,

			Method,
		);

		const Changes = Array.isArray(Entry.changes)
			? Entry.changes.map((Each: any) => DiffLineChangeOf(Each, Method))
			: [];

		return {
			changes: Changes,

			documentVersion:
				typeof Entry.documentVersion === "number" &&
				Number.isFinite(Entry.documentVersion)
					? Entry.documentVersion
					: 0,

			modified: Modified,

			original: Original,
		};
	});
}

/** Builds the vanilla `addedEditors` DTO for one mirrored editor. */
function EditorDtoOf(Editor: EditorFlowEditor): any {
	return {
		documentUri: Editor.Uri,

		editorPosition: Editor.ViewColumn,

		id: Editor.Id,

		options: Editor.Options,

		selections: Editor.Selections,

		visibleRanges: Editor.VisibleRanges,
	};
}

/** Allowed editor-phase transitions. */
const EditorTransitions: Record<EditorLifecyclePhase, EditorLifecyclePhase[]> =
	{
		Active: ["PropertiesChanged", "Active", "EditorDetached"],

		EditorAttached: ["Active", "PropertiesChanged", "EditorDetached"],

		EditorDetached: [],

		PropertiesChanged: ["Active", "PropertiesChanged", "EditorDetached"],
	};

/** Applies one state-machine transition to an editor. */
function TransitionEditor(
	Editor: EditorFlowEditor,

	To: EditorLifecyclePhase,

	Method: string,
): void {
	const From = Editor.Phase;

	if (From === To) return;

	if (!EditorTransitions[From]?.includes(To)) {
		throw new GrpcError(
			GrpcStatus.Internal,

			`Cocoon:Reverse:InvalidEditorTransition:${Method}:${From}->${To}`,
		);
	}

	Editor.Phase = To;

	Editor.History.push(To);

	if (Editor.History.length > 64) {
		Editor.History.splice(0, Editor.History.length - 64);
	}
}

/** Looks up an editor by explicit id, raising `UnknownEditor` when absent. */
function RequireEditor(
	Flow: EditorFlowState,

	Id: any,

	Method: string,
): EditorFlowEditor {
	const Key = EditorIdOf(Id, Method);

	const Editor = Flow.Editors.get(Key);

	if (!Editor) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownEditor:${Method}:${Key}`,
		);
	}

	return Editor;
}

/** Makes `Id` the active editor (or clears it) and updates editor phases. */
function ActivateEditor(
	Flow: EditorFlowState,

	Id: string | null,

	Method: string,
): void {
	const Previous = Flow.ActiveEditor;

	if (Previous && Previous !== Id) {
		const PrevEditor = Flow.Editors.get(Previous);

		if (PrevEditor && PrevEditor.Phase === "Active") {
			PrevEditor.Phase = "PropertiesChanged";

			PrevEditor.History.push("PropertiesChanged");
		}
	}

	Flow.ActiveEditor = Id;

	if (Id !== null) {
		TransitionEditor(RequireEditor(Flow, Id, Method), "Active", Method);
	}
}

/** Detaches one editor from the state and reports whether it was active. */
function DetachEditor(
	Flow: EditorFlowState,

	Id: string,

	Method: string,
): { ClearedActive: boolean; Detached: boolean } {
	const Editor = Flow.Editors.get(Id);

	if (!Editor) return { ClearedActive: false, Detached: false };

	TransitionEditor(Editor, "EditorDetached", Method);

	Flow.Editors.delete(Id);

	Flow.Visible.delete(Id);

	if (Flow.EditorByKey.get(Editor.Key) === Id) {
		Flow.EditorByKey.delete(Editor.Key);
	}

	const ClearedActive = Flow.ActiveEditor === Id;

	if (ClearedActive) Flow.ActiveEditor = null;

	return { ClearedActive, Detached: true };
}

/**
 * Returns the editor for `Uri`, attaching one when the document is mirrored.
 * Does not call the ext-host proxy; the caller sends `addedEditors` first.
 */
function AttachEditor(
	Flow: EditorFlowState,

	Uri: any,

	Position: number,
): { Added: boolean; Editor: EditorFlowEditor } {
	const Key = KeyOf(Uri);

	const ExistingId = Flow.EditorByKey.get(Key);

	if (ExistingId !== undefined) {
		const Existing = Flow.Editors.get(ExistingId);

		if (Existing) return { Added: false, Editor: Existing };

		Flow.EditorByKey.delete(Key);
	}

	const Id = `land-editor-${Flow.NextEditorId++}`;

	const Editor: EditorFlowEditor = {
		DiffInfo: undefined,

		History: ["DocumentOpened", "EditorAttached"],

		Id,

		Key,

		Options: EditorOptionsDtoOf({}),

		Phase: "EditorAttached",

		Selections: SelectionDtosOf([]),

		Uri,

		ViewColumn: Position,

		VisibleRanges: RangeDtosOf([]),
	};

	Flow.Editors.set(Id, Editor);

	Flow.EditorByKey.set(Key, Id);

	Flow.Visible.add(Id);

	return { Added: true, Editor };
}

/** Normalizes one `$acceptModelAdded` payload into a vanilla `addedDocuments` entry. */
function NormalizeAddedDocument(Raw: any, Method: string): any {
	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDocument:${Method}`,
		);
	}

	const Uri = NormalizeRequiredUri(
		Raw.uri ?? Raw.resource ?? Raw.uriComponents ?? Raw.URI,

		Method,
	);

	const LinesRaw = Array.isArray(Raw.lines)
		? Raw.lines
		: Array.isArray(Raw.Lines)
			? Raw.Lines
			: undefined;

	const Content =
		typeof Raw.content === "string"
			? Raw.content
			: typeof Raw.Content === "string"
				? Raw.Content
				: undefined;

	const Lines = LinesRaw
		? LinesRaw.map((Each: any) => String(Each ?? ""))
		: Content !== undefined
			? Content.split(/\r\n|\r|\n/)
			: [];

	const VersionRaw = Raw.versionId ?? Raw.version ?? Raw.Version;

	const Version =
		typeof VersionRaw === "number" && Number.isFinite(VersionRaw)
			? VersionRaw
			: 1;

	const LanguageId =
		typeof Raw.languageId === "string"
			? Raw.languageId
			: typeof Raw.languageIdentifier === "string"
				? Raw.languageIdentifier
				: typeof Raw.LanguageIdentifier === "string"
					? Raw.LanguageIdentifier
					: "plaintext";

	const EOL =
		typeof Raw.EOL === "string"
			? Raw.EOL
			: typeof Raw.eol === "string"
				? Raw.eol
				: "\n";

	const Encoding =
		typeof Raw.encoding === "string"
			? Raw.encoding
			: typeof Raw.Encoding === "string"
				? Raw.Encoding
				: "utf8";

	return {
		EOL,

		encoding: Encoding,

		isDirty: Raw.isDirty === true || Raw.IsDirty === true,

		isReadonly:
			Raw.isReadonly === true ||
			Raw.isReadOnly === true ||
			Raw.IsReadOnly === true,

		languageId: LanguageId,

		lines: Lines,

		uri: Uri,

		versionId: Version,
	};
}

/** Normalizes one vanilla `addedEditors` entry. */
function NormalizeAddedEditor(
	Raw: any,

	Method: string,

	NextEditors: Map<string, EditorFlowEditor>,

	NextDocuments: Map<string, EditorFlowDocument>,
): EditorFlowEditor {
	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditor:${Method}`,
		);
	}

	const Id = EditorIdOf(Raw.id ?? Raw.editorId, Method);

	if (NextEditors.has(Id)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:DuplicateEditor:${Method}:${Id}`,
		);
	}

	const Uri = NormalizeRequiredUri(
		Raw.documentUri ?? Raw.uri ?? Raw.resource,

		Method,
	);

	const Key = KeyOf(Uri);

	if (!NextDocuments.has(Key)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownDocument:${Method}:${UriLabelOf(Uri)}`,
		);
	}

	const SelectionsRaw =
		Raw.selections &&
		!Array.isArray(Raw.selections) &&
		Array.isArray(Raw.selections.selections)
			? Raw.selections.selections
			: Raw.selections;

	return {
		DiffInfo: undefined,

		History: ["DocumentOpened", "EditorAttached"],

		Id,

		Key,

		Options: EditorOptionsDtoOf(Raw.options),

		Phase: "EditorAttached",

		Selections: SelectionDtosOf(SelectionsRaw),

		Uri,

		ViewColumn: NormalizeEditorPosition(
			Raw.editorPosition ?? Raw.viewColumn ?? Raw.position,

			Method,

			Id,
		),

		VisibleRanges: RangeDtosOf(Raw.visibleRanges),
	};
}

/**
 * Applies a full `$acceptDocumentsAndEditorsDelta` to the state and returns
 * the normalized delta to forward (or `undefined` when nothing changed).
 */
function ApplyDocumentsAndEditorsDelta(
	State: ReverseState,

	Flow: EditorFlowState,

	Raw: any,

	Method: string,
): any | undefined {
	const RemovedDocumentUris: any[] = [];

	const RemovedDocumentKeys = new Set<string>();

	for (const Each of Array.isArray(Raw.removedDocuments)
		? Raw.removedDocuments
		: []) {
		const Candidate =
			Each &&
			typeof Each === "object" &&
			!Array.isArray(Each) &&
			(Each.uri !== undefined || Each.resource !== undefined)
				? (Each.uri ?? Each.resource)
				: Each;

		const Uri = NormalizeRequiredUri(Candidate, Method);

		const Key = KeyOf(Uri);

		if (RemovedDocumentKeys.has(Key)) continue;

		RemovedDocumentKeys.add(Key);

		RemovedDocumentUris.push(Uri);
	}

	const AddedDocuments: any[] = [];

	for (const Each of Array.isArray(Raw.addedDocuments)
		? Raw.addedDocuments
		: []) {
		AddedDocuments.push(NormalizeAddedDocument(Each, Method));
	}

	const RemovedEditorIds: string[] = [];

	const RemovedEditorSet = new Set<string>();

	const QueueRemovedEditor = (Value: any): void => {
		const Id = EditorIdOf(Value, Method);

		if (RemovedEditorSet.has(Id)) return;

		RemovedEditorSet.add(Id);

		RemovedEditorIds.push(Id);
	};

	for (const Each of Array.isArray(Raw.removedEditors)
		? Raw.removedEditors
		: []) {
		QueueRemovedEditor(Each);
	}

	const NextDocuments = new Map(Flow.Documents);

	const NextEditors = new Map(Flow.Editors);

	const NextEditorByKey = new Map(Flow.EditorByKey);

	const NextVisible = new Set(Flow.Visible);

	let NextActive: string | null = Flow.ActiveEditor;

	let ActiveTouched = false;

	const DetachedEditors: EditorFlowEditor[] = [];

	const RemoveEditor = (Id: string): void => {
		const Editor = NextEditors.get(Id);

		if (!Editor) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:UnknownEditor:${Method}:${Id}`,
			);
		}

		DetachedEditors.push(Editor);

		NextEditors.delete(Id);

		NextVisible.delete(Id);

		if (NextEditorByKey.get(Editor.Key) === Id) {
			NextEditorByKey.delete(Editor.Key);
		}

		if (NextActive === Id) {
			NextActive = null;

			ActiveTouched = true;
		}
	};

	// Invariant: removed documents remove their editors first.
	for (const Key of RemovedDocumentKeys) {
		const Owned: string[] = [];

		for (const [Id, Editor] of NextEditors) {
			if (Editor.Key === Key) Owned.push(Id);
		}

		for (const Id of Owned) {
			QueueRemovedEditor(Id);

			RemoveEditor(Id);
		}
	}

	for (const Id of RemovedEditorIds) {
		// Vanilla `$acceptDocumentsAndEditorsDelta` ignores removedEditors ids
		// that are already gone; keep that idempotence for removal only.
		if (!NextEditors.has(Id)) continue;

		RemoveEditor(Id);
	}

	for (const Key of RemovedDocumentKeys) NextDocuments.delete(Key);

	for (const Document of AddedDocuments) {
		const Key = KeyOf(Document.uri);

		if (NextDocuments.has(Key)) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:DuplicateDocument:${Method}:${UriLabelOf(Document.uri)}`,
			);
		}

		NextDocuments.set(Key, {
			IsDirty: Document.isDirty,

			IsReadonly: Document.isReadonly,

			Key,

			LanguageId: Document.languageId,

			Lines: [...Document.lines],

			Phase: "DocumentOpened",

			Uri: Document.uri,

			Version: Document.versionId,
		});
	}

	const AddedEditors: EditorFlowEditor[] = [];

	for (const Each of Array.isArray(Raw.addedEditors)
		? Raw.addedEditors
		: []) {
		const Editor = NormalizeAddedEditor(
			Each,

			Method,

			NextEditors,

			NextDocuments,
		);

		NextEditors.set(Editor.Id, Editor);

		NextEditorByKey.set(Editor.Key, Editor.Id);

		NextVisible.add(Editor.Id);

		AddedEditors.push(Editor);
	}

	let NewActiveIncluded = false;

	if (Object.prototype.hasOwnProperty.call(Raw, "newActiveEditor")) {
		NewActiveIncluded = true;

		const RawActive = Raw.newActiveEditor;

		if (RawActive === null || RawActive === undefined) {
			NextActive = null;
		} else {
			const ActiveId = EditorIdOf(RawActive, Method);

			if (!NextEditors.has(ActiveId)) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:UnknownEditor:${Method}:${ActiveId}`,
				);
			}

			NextActive = ActiveId;
		}
	}

	if (NextActive !== null && !NextEditors.has(NextActive)) {
		NextActive = null;

		ActiveTouched = true;
	}

	for (const Editor of DetachedEditors) {
		TransitionEditor(Editor, "EditorDetached", Method);
	}

	Flow.Documents = NextDocuments;

	Flow.Editors = NextEditors;

	Flow.EditorByKey = NextEditorByKey;

	Flow.Visible = NextVisible;

	if (NextActive !== Flow.ActiveEditor) {
		ActivateEditor(Flow, NextActive, Method);
	} else {
		Flow.ActiveEditor = NextActive;
	}

	for (const Document of AddedDocuments) {
		State.Documents.set(KeyOf(Document.uri), [...Document.lines]);
	}

	for (const Key of RemovedDocumentKeys) State.Documents.delete(Key);

	const Out: any = {};

	if (RemovedDocumentUris.length > 0) {
		Out.removedDocuments = RemovedDocumentUris;
	}

	if (AddedDocuments.length > 0) Out.addedDocuments = AddedDocuments;

	if (RemovedEditorIds.length > 0) Out.removedEditors = RemovedEditorIds;

	if (AddedEditors.length > 0) {
		Out.addedEditors = AddedEditors.map(EditorDtoOf);
	}

	if (NewActiveIncluded || ActiveTouched) {
		Out.newActiveEditor = NextActive ?? null;
	}

	return Object.keys(Out).length > 0 ? Out : undefined;
}

/** Sends one normalized `$acceptDocumentsAndEditorsDelta`. */
async function SendDocumentsDelta(
	State: ReverseState,

	Delta: any,
): Promise<void> {
	const DocumentsAndEditors = ProxyOf(State, "ExtHostDocumentsAndEditors");

	await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta(Delta);
}

/**
 * Resolves the ext-host editor id for `RawUri` after Mountain opened the
 * document. Returns the id of an already-mirrored editor, or attaches one to a
 * live flow whose document is mirrored and announces it through
 * `$acceptDocumentsAndEditorsDelta` (`addedEditors`). Waits up to `TimeoutMs`
 * for the document mirror to appear (the ext host usually has it already
 * because `showTextDocument` receives an open `TextDocument`).
 *
 * State machine: `OpenRequested` -> `EditorShown` -> `EditorIdReturned`.
 */
export async function ResolveEditorIdForUri(
	RawUri: any,

	Position = 0,

	TimeoutMs = 4000,
): Promise<string | undefined> {
	const Uri = NormalizeUri(RawUri);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		return undefined;
	}

	const Key = KeyOf(Uri);

	const Deadline = Date.now() + Math.max(0, TimeoutMs);

	for (;;) {
		const Entries = [...LiveEditorFlows.entries()].reverse();

		for (const [Flow] of Entries) {
			const Id = Flow.EditorByKey.get(Key);

			if (Id !== undefined && Flow.Editors.has(Id)) return Id;
		}

		for (const [Flow, State] of Entries) {
			if (!Flow.Documents.has(Key)) continue;

			const { Added, Editor } = AttachEditor(Flow, Uri, Position);

			if (Added) {
				try {
					await SendDocumentsDelta(State, {
						addedEditors: [EditorDtoOf(Editor)],
					});
				} catch {
					/* ext host unavailable; the caller falls back */
				}
			}

			return Editor.Id;
		}

		if (Date.now() >= Deadline) return undefined;

		await new Promise<void>((Resolve) => {
			setTimeout(() => Resolve(), 25);
		});
	}
}

/** Unwraps Mountain's positional or object editor-event payload. */
function EditorEventRecordOf(Payload: any): any {
	if (Array.isArray(Payload)) {
		return Payload[0] && typeof Payload[0] === "object" ? Payload[0] : {};
	}

	return Payload && typeof Payload === "object" ? Payload : {};
}

/** Extracts the 0-based editor position from a legacy 1-based `viewColumn`. */
function LegacyViewColumnOf(Record: any): number | undefined {
	const Raw =
		Record?.viewColumn ?? Record?.position ?? Record?.editorPosition;

	if (typeof Raw === "number" && Number.isFinite(Raw)) {
		return Raw >= 1 ? Math.floor(Raw) - 1 : 0;
	}

	return undefined;
}

/** Extracts a legacy URI from an event record (`uri`, `resource`, `uriComponents`). */
function LegacyUriOf(Record: any, Method: string): any {
	return NormalizeRequiredUri(
		Record?.uri ?? Record?.resource ?? Record?.uriComponents,

		Method,
	);
}

/** Extracts the visible URI list from a `$acceptVisibleEditorsChanged` payload. */
function VisibleUrisOf(Payload: any): any[] {
	if (Array.isArray(Payload)) return Payload;

	const Record = Payload && typeof Payload === "object" ? Payload : {};

	if (Array.isArray(Record.uris)) return Record.uris;

	if (Array.isArray(Record.Uris)) return Record.Uris;

	return [];
}

/** Extracts a document URI from Mountain's array, object or bare-URI payloads. */
function DocumentUriFromPayload(Payload: any, Method: string): any {
	let Raw: any;

	if (Array.isArray(Payload)) {
		const First = Payload[0];

		Raw =
			First && typeof First === "object" && !Array.isArray(First)
				? (First.uri ?? First.resource ?? First.uriComponents ?? First)
				: First;
	} else if (Payload && typeof Payload === "object") {
		Raw =
			Payload.uri ?? Payload.resource ?? Payload.uriComponents ?? Payload;
	} else {
		Raw = Payload;
	}

	return NormalizeRequiredUri(Raw, Method);
}

/**
 * Attaches (if needed) the editor for a legacy URI-keyed event, sending
 * `addedEditors` before returning. Returns `undefined` when the document was
 * never announced.
 */
async function AttachLegacyEditor(
	State: ReverseState,

	Flow: EditorFlowState,

	Uri: any,

	Position: number,
): Promise<EditorFlowEditor | undefined> {
	if (!Flow.Documents.has(KeyOf(Uri))) return undefined;

	const { Added, Editor } = AttachEditor(Flow, Uri, Position);

	if (Added) {
		await SendDocumentsDelta(State, {
			addedEditors: [EditorDtoOf(Editor)],
		});
	}

	return Editor;
}

/** Applies legacy selection properties and optional position update. */
async function ApplyLegacySelection(
	State: ReverseState,

	Flow: EditorFlowState,

	Editor: EditorFlowEditor,

	Record: any,

	Method: string,
): Promise<void> {
	const Selections = SelectionDtosOf(Record?.selections ?? Record?.selection);

	Editor.Selections = Selections;

	const SourceRaw = Record?.source ?? Record?.kind;

	const SelectionsDto: any = { selections: Selections };

	if (typeof SourceRaw === "string" && SourceRaw.length > 0) {
		SelectionsDto.source = SourceRaw;
	}

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPropertiesChanged(Editor.Id, {
		selections: SelectionsDto,
	});
}

/** Handles `$acceptModelAdded` / `$acceptDocumentsAndEditorsDelta`. */
async function HandleDocumentsAndEditorsDelta(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	let Raw = Payload;

	if (Array.isArray(Raw) && Raw.length === 1) Raw = Raw[0];

	if (
		Raw &&
		typeof Raw === "object" &&
		!Array.isArray(Raw) &&
		Raw.delta &&
		typeof Raw.delta === "object" &&
		!Array.isArray(Raw.delta)
	) {
		Raw = Raw.delta;
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDelta:${Method}`,
		);
	}

	const Flow = EditorFlowStateOf(State);

	const Delta = ApplyDocumentsAndEditorsDelta(State, Flow, Raw, Method);

	if (Delta) await SendDocumentsDelta(State, Delta);
}

/** Handles `$acceptModelRemoved` (removes editors before the document). */
async function HandleModelRemoved(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const Uri = DocumentUriFromPayload(Payload, Method);

	const Flow = EditorFlowStateOf(State);

	const Delta = ApplyDocumentsAndEditorsDelta(
		State,

		Flow,

		{ removedDocuments: [Uri] },

		Method,
	);

	if (Delta) await SendDocumentsDelta(State, Delta);
}

/** Handles `$acceptVisibleEditorsChanged` / visible-editor reconciliation. */
async function HandleVisibleEditorsChanged(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const Flow = EditorFlowStateOf(State);

	const NextIds = new Set<string>();

	const AddedEditors: any[] = [];

	for (const Raw of VisibleUrisOf(Payload)) {
		const Uri = NormalizeUri(Raw);

		if (
			!Uri ||
			typeof Uri !== "object" ||
			typeof Uri.scheme !== "string" ||
			typeof Uri.path !== "string"
		) {
			continue;
		}

		const Key = KeyOf(Uri);

		// Non-text editors (webviews, terminals) have no mirrored document and
		// therefore no ext-host text editor.
		if (!Flow.Documents.has(Key)) continue;

		const { Added, Editor } = AttachEditor(Flow, Uri, 0);

		if (Added) AddedEditors.push(EditorDtoOf(Editor));

		NextIds.add(Editor.Id);
	}

	const RemovedEditors: string[] = [];

	let ClearedActive = false;

	for (const Id of [...Flow.Visible]) {
		if (NextIds.has(Id)) continue;

		const Result = DetachEditor(Flow, Id, Method);

		if (Result.Detached) RemovedEditors.push(Id);

		if (Result.ClearedActive) ClearedActive = true;
	}

	Flow.Visible = NextIds;

	if (
		AddedEditors.length === 0 &&
		RemovedEditors.length === 0 &&
		!ClearedActive
	) {
		return;
	}

	const Delta: any = {};

	if (AddedEditors.length > 0) Delta.addedEditors = AddedEditors;

	if (RemovedEditors.length > 0) Delta.removedEditors = RemovedEditors;

	if (ClearedActive) Delta.newActiveEditor = null;

	await SendDocumentsDelta(State, Delta);
}

/** Handles `$acceptVisibleRangesChanged` and the legacy visible-ranges alias. */
async function HandleVisibleRangesChanged(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const Flow = EditorFlowStateOf(State);

	let Record: any;

	let Id: string | undefined;

	let RangesRaw: any;

	if (
		Array.isArray(Payload) &&
		Payload.length >= 2 &&
		(typeof Payload[0] === "string" || typeof Payload[0] === "number")
	) {
		Id = EditorIdOf(Payload[0], Method);

		RangesRaw = Payload[1];
	} else {
		Record = EditorEventRecordOf(Payload);

		const RawId = Record?.id ?? Record?.editorId;

		if (RawId !== undefined) {
			Id = EditorIdOf(RawId, Method);

			RangesRaw = Record?.visibleRanges ?? Record?.ranges;
		}
	}

	if (Id !== undefined) {
		const Editor = RequireEditor(Flow, Id, Method);

		const Ranges = RangeDtosOf(RangesRaw);

		Editor.VisibleRanges = Ranges;

		TransitionEditor(Editor, "PropertiesChanged", Method);

		const Editors = ProxyOf(State, "ExtHostEditors");

		await Editors.$acceptEditorPropertiesChanged(Id, {
			visibleRanges: Ranges,
		});

		return;
	}

	const Uri = LegacyUriOf(Record, Method);

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const Editor = await AttachLegacyEditor(State, Flow, Uri, Position);

	if (!Editor) return;

	const Ranges = RangeDtosOf(Record?.visibleRanges ?? Record?.ranges);

	Editor.VisibleRanges = Ranges;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPropertiesChanged(Editor.Id, {
		visibleRanges: Ranges,
	});
}

/** Handles `$acceptTextEditorOptionsChanged`. */
async function HandleOptionsChanged(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const Record = EditorEventRecordOf(Payload);

	const Uri = LegacyUriOf(Record, Method);

	const Flow = EditorFlowStateOf(State);

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const Editor = await AttachLegacyEditor(State, Flow, Uri, Position);

	if (!Editor) return;

	const Options = EditorOptionsDtoOf(
		Record?.options ?? Record,

		Editor.Options,
	);

	Editor.Options = Options;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPropertiesChanged(Editor.Id, {
		options: Options,
	});
}

/** Handles `$acceptTextEditorDiffInformationChanged`. */
async function HandleDiffInformationChanged(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const Record = EditorEventRecordOf(Payload);

	const Modified = NormalizeUri(
		Record?.modifiedUri ??
			Record?.modified ??
			Record?.uri ??
			Record?.resource,
	);

	if (
		!Modified ||
		typeof Modified !== "object" ||
		typeof Modified.scheme !== "string" ||
		typeof Modified.path !== "string"
	) {
		return;
	}

	const Flow = EditorFlowStateOf(State);

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const Editor = await AttachLegacyEditor(State, Flow, Modified, Position);

	if (!Editor) return;

	const Original = NormalizeUri(Record?.originalUri ?? Record?.original);

	const Changes = Array.isArray(Record?.changes) ? Record.changes : [];

	const DiffInfo =
		Original &&
		typeof Original === "object" &&
		typeof Original.scheme === "string" &&
		typeof Original.path === "string"
			? [
					{
						changes: Changes.map((Each: any) =>
							DiffLineChangeOf(Each, Method),
						),

						documentVersion:
							typeof Record?.documentVersion === "number" &&
							Number.isFinite(Record.documentVersion)
								? Record.documentVersion
								: 0,

						modified: Modified,

						original: Original,
					},
				]
			: undefined;

	Editor.DiffInfo = DiffInfo;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorDiffInformation(Editor.Id, DiffInfo);
}

/** Handles `$acceptTextEditorViewColumnChanged`. */
async function HandleViewColumnChanged(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const Record = EditorEventRecordOf(Payload);

	const Uri = LegacyUriOf(Record, Method);

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const Flow = EditorFlowStateOf(State);

	const Editor = await AttachLegacyEditor(State, Flow, Uri, Position);

	if (!Editor) return;

	Editor.ViewColumn = Position;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPositionData({ [Editor.Id]: Position });
}

/** Handles `window.didChangeTextEditorSelection`. */
async function HandleSelectionChanged(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const Record = EditorEventRecordOf(Payload);

	const Uri = LegacyUriOf(Record, Method);

	const Flow = EditorFlowStateOf(State);

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const Editor = await AttachLegacyEditor(State, Flow, Uri, Position);

	if (!Editor) return;

	await ApplyLegacySelection(State, Flow, Editor, Record, Method);

	const ViewColumn = LegacyViewColumnOf(Record);

	if (ViewColumn !== undefined) {
		Editor.ViewColumn = ViewColumn;

		const Editors = ProxyOf(State, "ExtHostEditors");

		await Editors.$acceptEditorPositionData({
			[Editor.Id]: ViewColumn,
		});
	}
}

/** Handles `window.didChangeActiveTextEditor`. */
async function HandleActiveEditorChanged(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const Record = EditorEventRecordOf(Payload);

	const Flow = EditorFlowStateOf(State);

	const RawUri = Record?.uri ?? Record?.resource ?? Record?.uriComponents;

	const Normalized = NormalizeUri(RawUri);

	const HasUri =
		Normalized &&
		typeof Normalized === "object" &&
		typeof Normalized.scheme === "string" &&
		typeof Normalized.path === "string";

	if (!HasUri) {
		await SendDocumentsDelta(State, { newActiveEditor: null });

		ActivateEditor(Flow, null, Method);

		return;
	}

	const Key = KeyOf(Normalized);

	if (!Flow.Documents.has(Key)) {
		if (Flow.ActiveEditor !== null) {
			await SendDocumentsDelta(State, { newActiveEditor: null });

			ActivateEditor(Flow, null, Method);
		}

		return;
	}

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const { Added, Editor } = AttachEditor(Flow, Normalized, Position);

	if (Added) {
		await SendDocumentsDelta(State, {
			addedEditors: [EditorDtoOf(Editor)],

			newActiveEditor: Editor.Id,
		});
	} else if (Flow.ActiveEditor !== Editor.Id) {
		await SendDocumentsDelta(State, { newActiveEditor: Editor.Id });
	}

	if (Flow.ActiveEditor !== Editor.Id) {
		ActivateEditor(Flow, Editor.Id, Method);
	}

	if (Record?.selections !== undefined || Record?.selection !== undefined) {
		await ApplyLegacySelection(State, Flow, Editor, Record, Method);
	}

	const ViewColumn = LegacyViewColumnOf(Record);

	if (ViewColumn !== undefined && Editor.ViewColumn !== ViewColumn) {
		Editor.ViewColumn = ViewColumn;

		const Editors = ProxyOf(State, "ExtHostEditors");

		await Editors.$acceptEditorPositionData({
			[Editor.Id]: ViewColumn,
		});
	}
}

/** Parses `$acceptEditorPropertiesChanged` arguments. */
function ParsePropertiesPayload(
	Payload: any,

	Method: string,
): { Id: string; Props: any } {
	let Raw = Payload;

	if (Array.isArray(Raw)) {
		if (
			Raw.length === 1 &&
			Raw[0] &&
			typeof Raw[0] === "object" &&
			!Array.isArray(Raw[0])
		) {
			Raw = Raw[0];
		} else {
			return {
				Id: EditorIdOf(Raw[0], Method),

				Props:
					Raw[1] &&
					typeof Raw[1] === "object" &&
					!Array.isArray(Raw[1])
						? Raw[1]
						: {},
			};
		}
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditorId:${Method}`,
		);
	}

	const Id = EditorIdOf(Raw.id ?? Raw.editorId ?? Raw.editorID, Method);

	const Props = Raw.props ?? Raw.properties ?? Raw.data ?? Raw;

	return {
		Id,

		Props:
			Props && typeof Props === "object" && !Array.isArray(Props)
				? Props
				: {},
	};
}

/** Handles vanilla `ExtHostEditors$acceptEditorPropertiesChanged`. */
async function HandleEditorPropertiesChanged(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const { Id, Props } = ParsePropertiesPayload(Payload, Method);

	const Flow = EditorFlowStateOf(State);

	const Editor = RequireEditor(Flow, Id, Method);

	const Out: any = {};

	if (Props.options !== undefined) {
		Editor.Options = EditorOptionsDtoOf(Props.options, Editor.Options);

		Out.options = Editor.Options;
	}

	if (Props.selections !== undefined) {
		const RawSelections = Props.selections;

		const List = Array.isArray(RawSelections)
			? RawSelections
			: (RawSelections?.selections ?? []);

		const Selections = SelectionDtosOf(List);

		Editor.Selections = Selections;

		const SourceRaw = RawSelections?.source ?? Props.source;

		Out.selections =
			typeof SourceRaw === "string" && SourceRaw.length > 0
				? { selections: Selections, source: SourceRaw }
				: { selections: Selections };
	}

	if (Props.visibleRanges !== undefined) {
		Editor.VisibleRanges = RangeDtosOf(Props.visibleRanges);

		Out.visibleRanges = Editor.VisibleRanges;
	}

	if (Object.keys(Out).length === 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:EmptyEditorProperties:${Method}:${Id}`,
		);
	}

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPropertiesChanged(Id, Out);
}

/** Parses `$acceptEditorPositionData` into `[id, position]` entries. */
function ParsePositionEntries(
	Payload: any,

	Method: string,
): Array<[string, any]> {
	let Raw = Payload;

	if (Array.isArray(Raw)) {
		if (Raw.length === 1) return ParsePositionEntries(Raw[0], Method);

		if (
			Raw.length === 2 &&
			(typeof Raw[0] === "string" || typeof Raw[0] === "number")
		) {
			return [[EditorIdOf(Raw[0], Method), Raw[1]]];
		}

		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditorPosition:${Method}`,
		);
	}

	if (!Raw || typeof Raw !== "object") {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditorPosition:${Method}`,
		);
	}

	if (Raw.data && typeof Raw.data === "object" && !Array.isArray(Raw.data)) {
		return ParsePositionEntries(Raw.data, Method);
	}

	const DirectId = Raw.id ?? Raw.editorId ?? Raw.editorID;

	if (DirectId !== undefined) {
		return [
			[
				EditorIdOf(DirectId, Method),

				Raw.position ??
					Raw.viewColumn ??
					Raw.editorPosition ??
					Raw.value,
			],
		];
	}

	const Entries: Array<[string, any]> = [];

	for (const Key of Object.keys(Raw)) {
		const Value = Raw[Key];

		if (typeof Value === "number") Entries.push([Key, Value]);
	}

	if (Entries.length === 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditorPosition:${Method}`,
		);
	}

	return Entries;
}

/** Handles vanilla `ExtHostEditors$acceptEditorPositionData`. */
async function HandleEditorPositionData(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const Entries = ParsePositionEntries(Payload, Method);

	const Flow = EditorFlowStateOf(State);

	const Out: Record<string, number> = {};

	for (const [Id, PositionRaw] of Entries) {
		const Editor = RequireEditor(Flow, Id, Method);

		const Position = NormalizeEditorPosition(PositionRaw, Method, Id);

		Editor.ViewColumn = Position;

		TransitionEditor(Editor, "PropertiesChanged", Method);

		Out[Id] = Position;
	}

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPositionData(Out);
}

/** Parses `$acceptEditorDiffInformation` arguments. */
function ParseDiffPayload(
	Payload: any,

	Method: string,
): { Id: string; Diff: any } {
	let Raw = Payload;

	if (Array.isArray(Raw)) {
		if (
			Raw.length === 1 &&
			Raw[0] &&
			typeof Raw[0] === "object" &&
			!Array.isArray(Raw[0])
		) {
			Raw = Raw[0];
		} else {
			return {
				Diff: Raw.length >= 2 ? Raw[1] : undefined,

				Id: EditorIdOf(Raw[0], Method),
			};
		}
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditorId:${Method}`,
		);
	}

	const Id = EditorIdOf(Raw.id ?? Raw.editorId ?? Raw.editorID, Method);

	const HasDiff =
		Object.prototype.hasOwnProperty.call(Raw, "diffInformation") ||
		Object.prototype.hasOwnProperty.call(Raw, "diffInfo") ||
		Object.prototype.hasOwnProperty.call(Raw, "diff");

	const Diff = HasDiff
		? (Raw.diffInformation ?? Raw.diffInfo ?? Raw.diff)
		: Raw.data;

	return { Diff, Id };
}

/** Handles vanilla `ExtHostEditors$acceptEditorDiffInformation`. */
async function HandleEditorDiffInformation(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const { Id, Diff } = ParseDiffPayload(Payload, Method);

	const Flow = EditorFlowStateOf(State);

	const Editor = RequireEditor(Flow, Id, Method);

	const DiffInfo = NormalizeDiffInformation(Diff, Method);

	Editor.DiffInfo = DiffInfo;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorDiffInformation(Id, DiffInfo);
}

/** Vanilla `TabInputKind` values. */
const TabInputKind = {
	ChatEditor: 10,

	CustomEditor: 6,

	InteractiveEditor: 9,

	MultiDiffEditor: 11,

	NotebookDiff: 5,

	NotebookInput: 4,

	TerminalEditor: 8,

	TextDiff: 2,

	TextInput: 1,

	TextMerge: 3,

	Unknown: 0,

	WebviewEditor: 7,
} as const;

/** Vanilla `TabModelOperationKind` values. */
const TabOperationKind = {
	Close: 1,

	Move: 3,

	Open: 0,

	Update: 2,
} as const;

/** Normalizes one vanilla tab input DTO. */
function NormalizeTabInput(
	Input: any,

	FallbackUri: any,

	Method: string,
): any {
	if (
		Input &&
		typeof Input === "object" &&
		!Array.isArray(Input) &&
		typeof Input.kind === "number"
	) {
		switch (Input.kind) {
			case TabInputKind.TextInput:
				return {
					kind: TabInputKind.TextInput,

					uri: NormalizeRequiredUri(Input.uri ?? FallbackUri, Method),
				};

			case TabInputKind.TextDiff:
				return {
					kind: TabInputKind.TextDiff,

					modified: NormalizeRequiredUri(Input.modified, Method),

					original: NormalizeRequiredUri(Input.original, Method),
				};

			case TabInputKind.TextMerge:
				return {
					base: NormalizeRequiredUri(Input.base, Method),

					input1: NormalizeRequiredUri(Input.input1, Method),

					input2: NormalizeRequiredUri(Input.input2, Method),

					kind: TabInputKind.TextMerge,

					result: NormalizeRequiredUri(Input.result, Method),
				};

			case TabInputKind.NotebookInput:
				return {
					kind: TabInputKind.NotebookInput,

					notebookType: String(Input.notebookType ?? ""),

					uri: NormalizeRequiredUri(Input.uri ?? FallbackUri, Method),
				};

			case TabInputKind.NotebookDiff:
				return {
					kind: TabInputKind.NotebookDiff,

					modified: NormalizeRequiredUri(Input.modified, Method),

					notebookType: String(Input.notebookType ?? ""),

					original: NormalizeRequiredUri(Input.original, Method),
				};

			case TabInputKind.CustomEditor:
				return {
					kind: TabInputKind.CustomEditor,

					uri: NormalizeRequiredUri(Input.uri ?? FallbackUri, Method),

					viewType: String(Input.viewType ?? ""),
				};

			case TabInputKind.WebviewEditor:
				return {
					kind: TabInputKind.WebviewEditor,

					viewType: String(Input.viewType ?? ""),
				};

			case TabInputKind.TerminalEditor:
				return { kind: TabInputKind.TerminalEditor };

			case TabInputKind.InteractiveEditor:
				return {
					inputBoxUri: NormalizeRequiredUri(
						Input.inputBoxUri,

						Method,
					),

					kind: TabInputKind.InteractiveEditor,

					uri: NormalizeRequiredUri(Input.uri ?? FallbackUri, Method),
				};

			case TabInputKind.ChatEditor:
				return { kind: TabInputKind.ChatEditor };

			case TabInputKind.MultiDiffEditor:
				return {
					diffEditors: (Array.isArray(Input.diffEditors)
						? Input.diffEditors
						: []
					).map((Each: any) => ({
						kind: TabInputKind.TextDiff,

						modified: NormalizeRequiredUri(Each?.modified, Method),

						original: NormalizeRequiredUri(Each?.original, Method),
					})),

					kind: TabInputKind.MultiDiffEditor,
				};

			default:
				return { kind: TabInputKind.Unknown };
		}
	}

	if (FallbackUri) return { kind: TabInputKind.TextInput, uri: FallbackUri };

	return { kind: TabInputKind.Unknown };
}

/** Normalizes one tab DTO (accepts Sky's `{ label, uri }` and vanilla DTOs). */
function NormalizeTabDto(
	Tab: any,

	Group: EditorFlowTabGroup,

	Index: number,

	Flow: EditorFlowState,

	Method: string,

	UsedIds: Set<string>,
): EditorFlowTab {
	const Raw =
		Tab && typeof Tab === "object" && !Array.isArray(Tab) ? Tab : {};

	const Uri = NormalizeUri(Raw.uri ?? Raw.resource);

	const HasUri =
		Uri &&
		typeof Uri === "object" &&
		typeof Uri.scheme === "string" &&
		typeof Uri.path === "string";

	const RawInput = Raw.input !== undefined ? Raw.input : Raw.Input;

	const Input =
		RawInput !== undefined
			? NormalizeTabInput(RawInput, HasUri ? Uri : undefined, Method)
			: HasUri
				? { kind: TabInputKind.TextInput, uri: Uri }
				: { kind: TabInputKind.Unknown };

	const Label =
		typeof Raw.label === "string"
			? Raw.label
			: typeof Raw.Label === "string"
				? Raw.Label
				: "";

	const RawId = Raw.id !== undefined ? Raw.id : Raw.Id;

	let Id =
		typeof RawId === "string" && RawId.length > 0
			? RawId
			: typeof RawId === "number" && Number.isFinite(RawId)
				? String(RawId)
				: "";

	if (!Id) {
		Id = `${Group.GroupId}~${HasUri ? KeyOf(Uri) : Label || String(Index)}`;
	}

	if (UsedIds.has(Id)) Id = `${Id}~${Index}`;

	UsedIds.add(Id);

	const RawIsActive =
		typeof Raw.isActive === "boolean"
			? Raw.isActive
			: typeof Raw.IsActive === "boolean"
				? Raw.IsActive
				: undefined;

	let IsActive = RawIsActive === true;

	if (RawIsActive === undefined && Group.IsActive && HasUri) {
		const ActiveId = Flow.ActiveEditor;

		if (ActiveId) {
			const Active = Flow.Editors.get(ActiveId);

			if (Active && Active.Key === KeyOf(Uri)) IsActive = true;
		}
	}

	return {
		Id,

		Input,

		IsActive,

		IsDirty: Raw.isDirty === true || Raw.IsDirty === true,

		IsPinned: Raw.isPinned === true || Raw.IsPinned === true,

		IsPreview: Raw.isPreview === true || Raw.IsPreview === true,

		Label,
	};
}

/** Normalizes one tab group DTO (accepts Sky's `{ id, tabs }` and vanilla DTOs). */
function NormalizeTabGroup(
	Group: any,

	Index: number,

	Flow: EditorFlowState,

	Method: string,

	ExistingGroup?: EditorFlowTabGroup,
): EditorFlowTabGroup {
	const Raw =
		Group && typeof Group === "object" && !Array.isArray(Group)
			? Group
			: {};

	const GroupId = String(
		Raw.groupId ?? Raw.id ?? ExistingGroup?.GroupId ?? Index,
	);

	const Vanilla =
		Raw.groupId !== undefined ||
		(Array.isArray(Raw.tabs) &&
			Raw.tabs.some(
				(Tab: any) =>
					Tab && typeof Tab === "object" && Tab.input !== undefined,
			));

	let ViewColumn = ExistingGroup?.ViewColumn ?? Index;

	if (typeof Raw.viewColumn === "number" && Number.isFinite(Raw.viewColumn)) {
		ViewColumn = Vanilla
			? Math.max(0, Math.floor(Raw.viewColumn))
			: Raw.viewColumn >= 1
				? Math.floor(Raw.viewColumn) - 1
				: Index;
	}

	const Shell: EditorFlowTabGroup = {
		GroupId,

		IsActive: Raw.isActive === true,

		Tabs: [],

		ViewColumn,
	};

	const UsedIds = new Set<string>();

	const RawTabs: any[] = Array.isArray(Raw.tabs)
		? Raw.tabs
		: ExistingGroup
			? ExistingGroup.Tabs
			: [];

	Shell.Tabs = RawTabs.map((Tab: any, TabIndex: number) =>
		NormalizeTabDto(Tab, Shell, TabIndex, Flow, Method, UsedIds),
	);

	return Shell;
}

/** Normalizes a full tab-model snapshot. */
function NormalizeTabGroups(
	Payload: any,

	Flow: EditorFlowState,

	Method: string,
): EditorFlowTabGroup[] {
	let RawList: any[];

	if (Array.isArray(Payload)) {
		if (
			Payload.length === 1 &&
			Payload[0] &&
			typeof Payload[0] === "object" &&
			Array.isArray(Payload[0].groups)
		) {
			RawList = Payload[0].groups;
		} else {
			RawList = Payload;
		}
	} else if (
		Payload &&
		typeof Payload === "object" &&
		Array.isArray(Payload.groups)
	) {
		RawList = Payload.groups;
	} else if (
		Payload &&
		typeof Payload === "object" &&
		(Array.isArray(Payload.tabs) ||
			Payload.groupId !== undefined ||
			Payload.id !== undefined)
	) {
		RawList = [Payload];
	} else {
		RawList = [];
	}

	const Groups = RawList.map((Group: any, Index: number) =>
		NormalizeTabGroup(Group, Index, Flow, Method),
	);

	let ActiveSeen = false;

	for (const Group of Groups) {
		if (!Group.IsActive) continue;

		if (ActiveSeen) Group.IsActive = false;
		else ActiveSeen = true;
	}

	if (Groups.length > 0 && !ActiveSeen) {
		const First = Groups[0];

		if (First) First.IsActive = true;
	}

	for (const Group of Groups) {
		let TabActiveSeen = false;

		for (const Tab of Group.Tabs) {
			if (!Tab.IsActive) continue;

			if (TabActiveSeen) Tab.IsActive = false;
			else TabActiveSeen = true;
		}
	}

	return Groups;
}

/** Converts one internal tab to the vanilla `ITabDto` wire shape. */
function TabDtoOf(Tab: EditorFlowTab): any {
	return {
		id: Tab.Id,

		input: Tab.Input,

		isActive: Tab.IsActive,

		isDirty: Tab.IsDirty,

		isPinned: Tab.IsPinned,

		isPreview: Tab.IsPreview,

		label: Tab.Label,
	};
}

/** Converts one internal tab group to the vanilla `IEditorTabGroupDto` wire shape. */
function TabGroupDtoOf(Group: EditorFlowTabGroup): any {
	return {
		groupId: Group.GroupId,

		isActive: Group.IsActive,

		tabs: Group.Tabs.map(TabDtoOf),

		viewColumn: Group.ViewColumn,
	};
}

/** Handles `$acceptTabsChanged` / `$acceptEditorTabModel`. */
async function HandleEditorTabModel(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	const Flow = EditorFlowStateOf(State);

	const Groups = NormalizeTabGroups(Payload, Flow, Method);

	Flow.TabGroups = Groups;

	if (Groups.length === 0) return;

	const EditorTabs = ProxyOf(State, "ExtHostEditorTabs");

	await EditorTabs.$acceptEditorTabModel(Groups.map(TabGroupDtoOf));
}

/** Handles `$acceptTabGroupUpdate`. */
async function HandleTabGroupUpdate(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	let Raw = Payload;

	if (Array.isArray(Raw) && Raw.length === 1) Raw = Raw[0];

	if (
		Raw &&
		typeof Raw === "object" &&
		!Array.isArray(Raw) &&
		Raw.groupDto &&
		typeof Raw.groupDto === "object"
	) {
		Raw = Raw.groupDto;
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTabGroupId:${Method}`,
		);
	}

	const GroupIdRaw = Raw.groupId ?? Raw.id;

	if (
		GroupIdRaw === undefined ||
		GroupIdRaw === null ||
		String(GroupIdRaw).length === 0
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTabGroupId:${Method}`,
		);
	}

	const GroupId = String(GroupIdRaw);

	const Flow = EditorFlowStateOf(State);

	const Index = Flow.TabGroups.findIndex(
		(Group) => Group.GroupId === GroupId,
	);

	if (Index < 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownTabGroup:${Method}:${GroupId}`,
		);
	}

	const Existing = Flow.TabGroups[Index];

	const Normalized = NormalizeTabGroup(Raw, Index, Flow, Method, Existing);

	Normalized.GroupId = GroupId;

	// Vanilla `$acceptTabGroupUpdate` only replaces the group-level DTO
	// (`acceptGroupDtoUpdate`); tab membership is owned by tab operations and
	// full-model resyncs, so keep the mirrored tabs unchanged here.
	if (Existing) Normalized.Tabs = Existing.Tabs;

	if (Normalized.IsActive) {
		for (const Group of Flow.TabGroups) {
			if (Group.GroupId !== GroupId) Group.IsActive = false;
		}
	} else if (
		!Flow.TabGroups.some(
			(Group) => Group.GroupId !== GroupId && Group.IsActive,
		)
	) {
		// Vanilla `$acceptTabGroupUpdate` only changes `_activeGroupId` when
		// the update carries `isActive: true`; a `false` update for the active
		// group therefore leaves it as the active group.
		Normalized.IsActive = true;
	}

	Flow.TabGroups[Index] = Normalized;

	const EditorTabs = ProxyOf(State, "ExtHostEditorTabs");

	await EditorTabs.$acceptTabGroupUpdate(TabGroupDtoOf(Normalized));
}

/** Normalizes a tab-operation kind (number or string). */
function NormalizeTabOperationKind(Value: any, Method: string): number {
	if (
		typeof Value === "number" &&
		Number.isFinite(Value) &&
		Value >= 0 &&
		Value <= 3
	) {
		return Math.floor(Value);
	}

	if (typeof Value === "string") {
		const Text = Value.toUpperCase();

		if (Text === "TAB_OPEN" || Text === "OPEN")
			return TabOperationKind.Open;

		if (Text === "TAB_CLOSE" || Text === "CLOSE") {
			return TabOperationKind.Close;
		}

		if (Text === "TAB_UPDATE" || Text === "UPDATE") {
			return TabOperationKind.Update;
		}

		if (Text === "TAB_MOVE" || Text === "MOVE")
			return TabOperationKind.Move;
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:InvalidTabOperation:${Method}:kind`,
	);
}

/** Merges a partial tab DTO with the existing mirrored tab. */
function MergeTabRaw(TabRaw: any, Base: EditorFlowTab): any {
	const Raw =
		TabRaw && typeof TabRaw === "object" && !Array.isArray(TabRaw)
			? TabRaw
			: {};

	return {
		...Raw,

		id: Raw.id ?? Base.Id,

		input: Raw.input ?? Base.Input,

		isActive:
			typeof Raw.isActive === "boolean" ? Raw.isActive : Base.IsActive,

		isDirty: typeof Raw.isDirty === "boolean" ? Raw.isDirty : Base.IsDirty,

		isPinned:
			typeof Raw.isPinned === "boolean" ? Raw.isPinned : Base.IsPinned,

		isPreview:
			typeof Raw.isPreview === "boolean" ? Raw.isPreview : Base.IsPreview,

		label: Raw.label ?? Base.Label,
	};
}

/** Handles `$acceptTabOperation`. */
async function HandleTabOperation(
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> {
	let Raw = Payload;

	if (Array.isArray(Raw) && Raw.length === 1) Raw = Raw[0];

	if (
		Raw &&
		typeof Raw === "object" &&
		!Array.isArray(Raw) &&
		Raw.operation &&
		typeof Raw.operation === "object"
	) {
		Raw = Raw.operation;
	}

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidTabOperation:${Method}:payload`,
		);
	}

	const Kind = NormalizeTabOperationKind(Raw.kind, Method);

	const GroupIdRaw = Raw.groupId ?? Raw.group;

	if (
		GroupIdRaw === undefined ||
		GroupIdRaw === null ||
		String(GroupIdRaw).length === 0
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingTabGroupId:${Method}`,
		);
	}

	const GroupId = String(GroupIdRaw);

	const Flow = EditorFlowStateOf(State);

	const GroupIndex = Flow.TabGroups.findIndex(
		(Group) => Group.GroupId === GroupId,
	);

	if (GroupIndex < 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownTabGroup:${Method}:${GroupId}`,
		);
	}

	const Group = Flow.TabGroups[GroupIndex];

	if (!Group) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownTabGroup:${Method}:${GroupId}`,
		);
	}

	const IndexRaw = Raw.index;

	if (
		typeof IndexRaw !== "number" ||
		!Number.isFinite(IndexRaw) ||
		IndexRaw < 0
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
		);
	}

	const Index = Math.floor(IndexRaw);

	let TabRaw: any = Raw.tabDto ?? Raw.tab;

	let ExistingTab: EditorFlowTab | undefined;

	if (Kind === TabOperationKind.Close) {
		if (Index >= Group.Tabs.length) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		ExistingTab = Group.Tabs[Index];

		if (!ExistingTab) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		TabRaw = TabRaw ?? ExistingTab;
	} else if (Kind === TabOperationKind.Update) {
		const TabIdRaw = TabRaw?.id;

		if (TabIdRaw !== undefined) {
			ExistingTab = Group.Tabs.find((Tab) => Tab.Id === String(TabIdRaw));
		}

		if (!ExistingTab && Index < Group.Tabs.length) {
			ExistingTab = Group.Tabs[Index];
		}

		if (!ExistingTab) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:UnknownTab:${Method}:${String(TabIdRaw ?? Index)}`,
			);
		}

		TabRaw = MergeTabRaw(TabRaw, ExistingTab);
	} else if (Kind === TabOperationKind.Move) {
		const OldIndexRaw = Raw.oldIndex;

		if (
			typeof OldIndexRaw !== "number" ||
			!Number.isFinite(OldIndexRaw) ||
			OldIndexRaw < 0 ||
			OldIndexRaw >= Group.Tabs.length
		) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:oldIndex`,
			);
		}

		if (Index > Group.Tabs.length) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		ExistingTab = Group.Tabs[Math.floor(OldIndexRaw)];

		if (!ExistingTab) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:oldIndex`,
			);
		}

		TabRaw = TabRaw ?? ExistingTab;
	} else {
		if (Index > Group.Tabs.length) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:index`,
			);
		}

		if (!TabRaw || typeof TabRaw !== "object") {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingTab:${Method}`,
			);
		}
	}

	const UsedIds = new Set<string>();

	for (const Tab of Group.Tabs) {
		if (
			Kind === TabOperationKind.Update &&
			ExistingTab &&
			Tab.Id === ExistingTab.Id
		) {
			continue;
		}

		UsedIds.add(Tab.Id);
	}

	let OperationTab: EditorFlowTab;

	if (Kind === TabOperationKind.Move || Kind === TabOperationKind.Close) {
		OperationTab = ExistingTab as EditorFlowTab;
	} else {
		OperationTab = NormalizeTabDto(
			Kind === TabOperationKind.Update && ExistingTab
				? MergeTabRaw(TabRaw, ExistingTab)
				: TabRaw,

			Group,

			Index,

			Flow,

			Method,

			UsedIds,
		);

		if (Kind === TabOperationKind.Update && ExistingTab) {
			OperationTab.Id = ExistingTab.Id;
		}
	}

	if (Kind === TabOperationKind.Open) {
		Group.Tabs.splice(Index, 0, OperationTab);

		if (OperationTab.IsActive) {
			for (const Tab of Group.Tabs) {
				if (Tab !== OperationTab) Tab.IsActive = false;
			}
		}
	} else if (Kind === TabOperationKind.Close) {
		const Removed = Group.Tabs.splice(Index, 1)[0];

		if (Removed && Removed.IsActive) {
			for (const Tab of Group.Tabs) Tab.IsActive = false;
		}
	} else if (Kind === TabOperationKind.Move) {
		const OldIndex = Math.floor(Raw.oldIndex);

		const [Moved] = Group.Tabs.splice(OldIndex, 1);

		if (!Moved) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:InvalidTabOperation:${Method}:oldIndex`,
			);
		}

		Group.Tabs.splice(Index, 0, Moved);
	} else {
		const Position = Group.Tabs.findIndex(
			(Tab) => Tab.Id === OperationTab.Id,
		);

		if (Position < 0) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:UnknownTab:${Method}:${OperationTab.Id}`,
			);
		}

		Group.Tabs[Position] = OperationTab;

		if (OperationTab.IsActive) {
			for (const Tab of Group.Tabs) {
				if (Tab !== OperationTab) Tab.IsActive = false;
			}
		}
	}

	const Operation: any = {
		groupId: GroupId,

		index: Index,

		kind: Kind,

		tabDto: TabDtoOf(OperationTab),
	};

	if (Kind === TabOperationKind.Move) {
		Operation.oldIndex = Math.floor(Raw.oldIndex);
	}

	const EditorTabs = ProxyOf(State, "ExtHostEditorTabs");

	await EditorTabs.$acceptTabOperation(Operation);
}

/** Builds the notification routes for the full-state editor/tab flow. */
export function BuildEditorFlowRoutes(): Record<string, ReverseRoute> {
	const Notification = (
		Shape: string,

		Proxy: string,

		Run: (Payload: any, State: ReverseState) => Promise<unknown> | unknown,
	): ReverseRoute => ({
		Kind: "Notification",

		Proxy,

		Run,

		Shape,
	});

	return {
		$acceptEditorTabModel: Notification(
			"ExtHostEditorTabs",

			"$acceptEditorTabModel",

			(Payload: any, State: ReverseState) =>
				HandleEditorTabModel(Payload, State, "$acceptEditorTabModel"),
		),

		$acceptEditorVisibleRangesChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleVisibleRangesChanged(
					Payload,

					State,

					"$acceptEditorVisibleRangesChanged",
				),
		),

		// -----------------------------------------------------------------
		// Mountain legacy aliases.
		// -----------------------------------------------------------------
		$acceptModelAdded: Notification(
			"ExtHostDocumentsAndEditors",

			"$acceptDocumentsAndEditorsDelta",

			(Payload: any, State: ReverseState) => {
				const Raw = Array.isArray(Payload) ? Payload[0] : Payload;

				return HandleDocumentsAndEditorsDelta(
					{ addedDocuments: [Raw] },

					State,

					"$acceptModelAdded",
				);
			},
		),

		$acceptModelRemoved: Notification(
			"ExtHostDocumentsAndEditors",

			"$acceptDocumentsAndEditorsDelta",

			(Payload: any, State: ReverseState) =>
				HandleModelRemoved(Payload, State, "$acceptModelRemoved"),
		),

		$acceptTabGroupUpdate: Notification(
			"ExtHostEditorTabs",

			"$acceptTabGroupUpdate",

			(Payload: any, State: ReverseState) =>
				HandleTabGroupUpdate(
					Payload,

					State,

					"$acceptTabGroupUpdate",
				),
		),

		$acceptTabOperation: Notification(
			"ExtHostEditorTabs",

			"$acceptTabOperation",

			(Payload: any, State: ReverseState) =>
				HandleTabOperation(Payload, State, "$acceptTabOperation"),
		),

		$acceptTabsChanged: Notification(
			"ExtHostEditorTabs",

			"$acceptEditorTabModel",

			(Payload: any, State: ReverseState) =>
				HandleEditorTabModel(Payload, State, "$acceptTabsChanged"),
		),

		$acceptTextEditorDiffInformationChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorDiffInformation",

			(Payload: any, State: ReverseState) =>
				HandleDiffInformationChanged(
					Payload,

					State,

					"$acceptTextEditorDiffInformationChanged",
				),
		),

		$acceptTextEditorOptionsChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleOptionsChanged(
					Payload,

					State,

					"$acceptTextEditorOptionsChanged",
				),
		),

		$acceptTextEditorViewColumnChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPositionData",

			(Payload: any, State: ReverseState) =>
				HandleViewColumnChanged(
					Payload,

					State,

					"$acceptTextEditorViewColumnChanged",
				),
		),

		$acceptVisibleEditorsChanged: Notification(
			"ExtHostDocumentsAndEditors",

			"$acceptDocumentsAndEditorsDelta",

			(Payload: any, State: ReverseState) =>
				HandleVisibleEditorsChanged(
					Payload,

					State,

					"$acceptVisibleEditorsChanged",
				),
		),

		$acceptVisibleRangesChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleVisibleRangesChanged(
					Payload,

					State,

					"$acceptVisibleRangesChanged",
				),
		),

		// -----------------------------------------------------------------
		// Vanilla workbench names (`ExtHost<Proxy>$<method>`).
		// -----------------------------------------------------------------
		ExtHostDocumentsAndEditors$acceptDocumentsAndEditorsDelta: Notification(
			"ExtHostDocumentsAndEditors",

			"$acceptDocumentsAndEditorsDelta",

			(Payload: any, State: ReverseState) =>
				HandleDocumentsAndEditorsDelta(
					Payload,

					State,

					"ExtHostDocumentsAndEditors$acceptDocumentsAndEditorsDelta",
				),
		),

		ExtHostEditorTabs$acceptEditorTabModel: Notification(
			"ExtHostEditorTabs",

			"$acceptEditorTabModel",

			(Payload: any, State: ReverseState) =>
				HandleEditorTabModel(
					Payload,

					State,

					"ExtHostEditorTabs$acceptEditorTabModel",
				),
		),

		ExtHostEditorTabs$acceptTabGroupUpdate: Notification(
			"ExtHostEditorTabs",

			"$acceptTabGroupUpdate",

			(Payload: any, State: ReverseState) =>
				HandleTabGroupUpdate(
					Payload,

					State,

					"ExtHostEditorTabs$acceptTabGroupUpdate",
				),
		),

		ExtHostEditorTabs$acceptTabOperation: Notification(
			"ExtHostEditorTabs",

			"$acceptTabOperation",

			(Payload: any, State: ReverseState) =>
				HandleTabOperation(
					Payload,

					State,

					"ExtHostEditorTabs$acceptTabOperation",
				),
		),

		ExtHostEditors$acceptEditorDiffInformation: Notification(
			"ExtHostEditors",

			"$acceptEditorDiffInformation",

			(Payload: any, State: ReverseState) =>
				HandleEditorDiffInformation(
					Payload,

					State,

					"ExtHostEditors$acceptEditorDiffInformation",
				),
		),

		ExtHostEditors$acceptEditorPositionData: Notification(
			"ExtHostEditors",

			"$acceptEditorPositionData",

			(Payload: any, State: ReverseState) =>
				HandleEditorPositionData(
					Payload,

					State,

					"ExtHostEditors$acceptEditorPositionData",
				),
		),

		ExtHostEditors$acceptEditorPropertiesChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleEditorPropertiesChanged(
					Payload,

					State,

					"ExtHostEditors$acceptEditorPropertiesChanged",
				),
		),

		ExtHostEditors$acceptEditorVisibleRangesChanged: Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleVisibleRangesChanged(
					Payload,

					State,

					"ExtHostEditors$acceptEditorVisibleRangesChanged",
				),
		),

		"window.didChangeActiveTextEditor": Notification(
			"ExtHostDocumentsAndEditors",

			"$acceptDocumentsAndEditorsDelta",

			(Payload: any, State: ReverseState) =>
				HandleActiveEditorChanged(
					Payload,

					State,

					"window.didChangeActiveTextEditor",
				),
		),

		"window.didChangeTextEditorSelection": Notification(
			"ExtHostEditors",

			"$acceptEditorPropertiesChanged",

			(Payload: any, State: ReverseState) =>
				HandleSelectionChanged(
					Payload,

					State,

					"window.didChangeTextEditorSelection",
				),
		),
	};
}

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
 *     LanguageID, Lines, Phase }`.
 *   - `Editors`: editor id -> `{ ID, Uri, Key, ViewColumn, Selections,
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
 *     `gRPCError(InvalidArgument, "Cocoon:Reverse:<Kind>:<method>:<detail>")`.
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
 * - `ResolveEditorIDForURI(Uri, Position?, TimeoutMs?) -> Promise<string |
 *   undefined>`: resolves the ext-host editor id for a document URI after a
 *   `showTextDocument` request opened it. It first returns an already-mirrored
 *   editor for the URI, otherwise attaches one to a live flow whose document is
 *   mirrored and announces it through `$acceptDocumentsAndEditorsDelta`
 *   (`addedEditors`), waiting up to `TimeoutMs` for the document mirror to
 *   appear. State machine: `OpenRequested` -> `EditorShown` ->
 *   `EditorIDReturned`. `Protocol/Reverse` registers it with `Protocol/Relay`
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
 * - Empty `$acceptTabsChanged` snapshots are recorded; they are forwarded to
 *   `$acceptEditorTabModel` only when the ext host accepts an empty model. The
 *   first empty snapshot while no group is mirrored probes support (stock
 *   vanilla asserts an active group and is remembered as unsupported, so later
 *   empty snapshots stay recorded-only instead of wiping ext-host tab state
 *   without firing `onDidChangeTabGroups`).
 *
 * The implementation lives in `Protocol/EditorFlow/`; this module is the
 * compatibility barrel re-exporting the public interfaces, types and functions.
 */

export type { default as EditorLifecyclePhase } from "./EditorFlow/Contract/Type/EditorLifecyclePhase.js";

export type { default as DocumentLifecyclePhase } from "./EditorFlow/Contract/Type/DocumentLifecyclePhase.js";

export type { default as EditorFlowDocument } from "./EditorFlow/Contract/Interface/EditorFlowDocument.js";

export type { default as EditorFlowEditor } from "./EditorFlow/Contract/Interface/EditorFlowEditor.js";

export type { default as EditorFlowTab } from "./EditorFlow/Contract/Interface/EditorFlowTab.js";

export type { default as EditorFlowTabGroup } from "./EditorFlow/Contract/Interface/EditorFlowTabGroup.js";

export type { default as EditorFlowState } from "./EditorFlow/Contract/Interface/EditorFlowState.js";

export { default as CreateEditorFlowState } from "./EditorFlow/State/Function/CreateEditorFlowState.js";

export { default as EditorFlowStateOf } from "./EditorFlow/State/Function/EditorFlowStateOf.js";

export { default as ResolveEditorIDForURI } from "./EditorFlow/Editor/Function/ResolveEditorIDForURI.js";

export { default as BuildEditorFlowRoutes } from "./EditorFlow/Editor/Route/BuildEditorFlowRoutes.js";

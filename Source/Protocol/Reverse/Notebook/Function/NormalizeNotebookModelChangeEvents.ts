/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Function/NormalizeNotebookModelChangeEvents.ts: NormalizeNotebookModelChangeEvents.
 *
 * @module Protocol/Reverse/Notebook/Function/NormalizeNotebookModelChangeEvents
 */

import NormalizeNotebookChangeEvents from "./NormalizeNotebookChangeEvents.js";
import NormalizeNotebookItem from "./NormalizeNotebookItem.js";

// ===== End notebook document-change buffer revival and editor-properties forwarding =====

// ===== Extension-initiated tab/group close reaches the workbench (append-only) =====
//
// Contract (no new route keys; appended to correct the stale limit):
// - The ext-host `vscode.window.tabGroups.close(tab | tabGroup)` path is
//   unchanged in Cocoon: `extHostEditorTabs.js` calls
//   `MainThreadEditorTabsShape.$closeTab(tabIds, preserveFocus)` /
//   `$closeGroup(groupIds, preserveFocus)`, `Relay.RelayMethod` strips the
//   `$` to `closeTab`/`closeGroup`, and `RelayParameters` keeps the
//   positional `[ids, preserveFocus]` array.
// - Mountain's `MainThreadEditors` keeps only snippet/argument helper leaves:
//   the generated MainThread ownership gate refused every editor/tab/inset
//   wire method (`MountainForward=false`; the stock renderer owns the wire
//   method), so the refused `closeTab`/`closeGroup` arms are gone and
//   Mountain emits neither `sky://editor/tab-close` nor
//   `sky://editor/tab-group-close`. Sky's `InstallEditorOperations` still
//   registers both close channels as shared inbound listeners (both wires stay
//   in the Common/Wind `SkyEvent` tables) and resolves requests against
//   `__CEL_SERVICES__.EditorGroups` (`group.closeEditors` /
//   `group.closeAllEditors`, then `removeGroup` for emptied groups) when any
//   emitter uses them.
// - The authoritative `sky:editor:tabsChanged` snapshot diff (Mountain
//   `DispatchMatch`, driven by Sky's `AttachTabEvents`) is Mountain's only
//   mirror writer: it drives `$acceptTabOperation` / `$acceptTabGroupUpdate` /
//   `$acceptTabsChanged` exactly as in the window/tab routes, and no ext-host
//   `closeTab`/`closeGroup`/`moveTab` mirror writer remains. A workbench veto
//   or missing Sky service shows up as a re-open on the next snapshot.
// - The bullet above saying Sky's snapshot carries no non-text
//   `TabInputKind` (and that Cocoon infers `TextInput` from `uri`) is also
//   stale: Sky now sends a per-tab `input` descriptor (`AnyInputDto`), Mountain
//   preserves it on `TabSnapshot` and forwards it in every `tabDto`, and
//   Cocoon's `EditorFlow` maps it to the matching `TabInputKind` (text/unknown
//   inference remains only for legacy snapshots without `input`). The legacy
//   `TabGroupsOf` helper still forces kind 1/0, but the
//   `$acceptTabsChanged`/`$acceptTabOperation` routes go through `EditorFlow`.
//
// ## Limits
//
// - Ext-host `tabGroups.close()` is owned by the stock renderer
//   `MainThreadEditorTabs` on the native route; Mountain's `MainThreadEditors`
//   keeps no `closeTab` mirror writer, so a workbench veto or missing Sky
//   service shows up as a re-open on the next `sky:editor:tabsChanged`
//   snapshot.

// ===== End extension-initiated tab/group close reaches the workbench =====

// ===== Notebook ModelChange cell-output buffer revival (append-only) =====
//
// ## Contract
//
// - `ExtHostNotebookDocuments$acceptModelChanged` is overridden again here
//   (append-only `Object.assign`, later assignment wins over the
//   route) so raw events of kind 1 (`ModelChange`) whose inserted cells carry
//   `outputs[].items[]` also have every item's `valueBytes` revived into a
//   real Rest `VSBuffer` before the ext host's
//   `extHostTypeConverters.NotebookCellOutputItem.to` reads
//   `item.valueBytes.buffer`. Kinds 8/9 still go through
//   `NormalizeNotebookChangeEvents`; the event value is wrapped in
//   `SerializableObjectWithBuffers` exactly like the document-change route, and the trailing
//   `newMetadata` argument is passed through unchanged.
// - Sky's `InstallNotebooks` non-native fallback forwards workbench model
//   edits as `[uri, { value: { rawEvents, versionId } }, dirty, metadata?]`
//   through `cocoon:notify` for kinds 1, 2, 5, 7, 8, 9, 10 and 12 (kind 11
//   mapped to the `newMetadata` argument; kinds 6, 13 and 100 skipped),
//   matching stock `MainThreadNotebookDocuments`. The
//   `sky://notebook/document-changed` and
//   `sky://notebook/editor-properties-changed` channels were dead and removed;
//   Cocoon's kind 8/9 normalization and kind 1 output-buffer revival stay
//   required for the forwarded raw events.
// - The unprefixed `$acceptModelChanged` and `ExtHostDocuments$acceptModelChanged`
//   keys stay owned by the text-document routes; only the prefixed notebook
//   name is overridden.
//
// ## Limits
//
// - Only kind 1 cell outputs and kind 8/9 output items are revived; every
//   other raw event passes through unchanged.
// - When the Rest `VSBuffer`/`SerializableObjectWithBuffers` classes cannot be
//   loaded, output items keep plain `valueBytes` records and the event uses a
//   plain `{ value }` envelope (same degradation as the earlier notebook routes).

/**
 * Revives kind 1 `ModelChange` cell-output items in addition to the
 * kind 8/9 normalization.
 */

export default async (RawEvents: any): Promise<any[]> => {
	const Base = await NormalizeNotebookChangeEvents(RawEvents);

	if (!Array.isArray(Base)) return [];

	const Out: any[] = [];

	for (const Event of Base) {
		if (
			!Event ||
			typeof Event !== "object" ||
			Event.kind !== 1 ||
			!Array.isArray(Event.changes)
		) {
			Out.push(Event);

			continue;
		}

		const Changes: any[] = [];

		for (const Change of Event.changes) {
			if (!Array.isArray(Change)) {
				Changes.push(Change);

				continue;
			}

			const Cells = Array.isArray(Change[2]) ? Change[2] : [];

			const NormalizedCells: any[] = [];

			for (const Cell of Cells) {
				if (
					!Cell ||
					typeof Cell !== "object" ||
					!Array.isArray(Cell.outputs)
				) {
					NormalizedCells.push(Cell);

					continue;
				}

				const Outputs: any[] = [];

				for (const Output of Cell.outputs) {
					if (
						!Output ||
						typeof Output !== "object" ||
						!Array.isArray(Output.items)
					) {
						Outputs.push(Output);

						continue;
					}

					const Items: any[] = [];

					for (const Item of Output.items) {
						Items.push(await NormalizeNotebookItem(Item));
					}

					Outputs.push({ ...Output, items: Items });
				}

				NormalizedCells.push({ ...Cell, outputs: Outputs });
			}

			Changes.push([Change[0], Change[1], NormalizedCells]);
		}

		Out.push({ ...Event, changes: Changes });
	}

	return Out;
};

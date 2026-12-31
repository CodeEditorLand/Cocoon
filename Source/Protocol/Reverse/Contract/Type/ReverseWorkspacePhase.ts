/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Type/ReverseWorkspacePhase.ts: ReverseWorkspacePhase.
 *
 * @module Protocol/Reverse/Contract/Type/ReverseWorkspacePhase
 */

// =========================================================================
// Workspace exit: workbench
// `mainThreadWorkspace.$acceptWorkspaceData(workspaceData, mode)` snapshot and
// Mountain's `$deltaWorkSpaceFolders` alias share one accept/state machine.
//
// ## Contract
//
// - `$acceptWorkspaceData` (notification) ->
//   `ExtHostWorkspace.$acceptWorkspaceData(workspace, mode)`, the reverse of
//   the vanilla workbench `mainThreadWorkspace.$acceptWorkspaceData` call
//   (`$acceptWorkspaceData(workspace: IWorkspaceData | null, mode:
//   WorkbenchMode): void`). Payloads accept the positional
//   `[workspaceData, mode]` RPC argument array, `{ workspaceData, mode }`,
//   `{ workspace, mode }`, `{ data, mode }`, `{ arguments | args: ... }`
//   wrappers, a bare `IWorkspaceData`, or `null`. `mode` is forwarded as the
//   numeric `WorkbenchMode` (1 Editor, 2 Agents) and defaults to the last
//   accepted mode (initially 1) when absent.
// - `$deltaWorkSpaceFolders` remains the Mountain delta route/alias and shares
//   the same accept path: a payload carrying a `workspace` field uses that
//   full `IWorkspaceData` (`null` clears the workspace); otherwise its
//   `{ added, removed }` lists are applied to the cached workspace seeded once
//   from `LAND_INIT_DATA_FILE`.
// - Folder and configuration URIs are normalized to URI component records
//   (`NormalizeWorkspaceURIValue`) for both routes: component/URI objects from
//   the workbench snapshot, URI strings, and raw POSIX/Windows filesystem path
//   strings (Mountain's `WorkspaceWire` configuration shape) all become
//   `scheme`/`authority`/`path`/`query`/`fragment` records. Invalid
//   configuration values become `null`, invalid folder entries are dropped, a
//   missing folder `index` defaults to its array position, and
//   `id`/`name`/`isUntitled`/`transient` defaults are explicit.
// - Per-dispatcher `ReverseWorkspaceMirror` state machine: `Unloaded` ->
//   `WorkspaceLoaded` (first accepted workspace; seeded from init data when
//   `LAND_INIT_DATA_FILE` is readable so Drive's initial `$initializeWorkspace`
//   is not repeated) -> `FolderAdded` / `FolderRemoved` (delta route) ->
//   `WorkspaceDataAccepted` (full snapshot). An accept acknowledged as a
//   duplicate still advances the phase to the route's target state.
// - Duplicate suppression: the canonical
//   `(folders[{ uri, name, index }], configuration, mode)` signature (plus
//   `isUntitled` when a configuration is present, because it changes
//   `workspaceFile` for untitled workspaces) is remembered. When the Mountain
//   delta and the workbench snapshot describe the same folder set,
//   configuration and mode, only the first reaches the ext host; the second is
//   acknowledged without a second `$acceptWorkspaceData`, so
//   `workspaceFolders` / `onDidChangeWorkspaceFolders` fire once.
// - A failed ext-host accept restores the previous mirror, `State.Workspace`
//   and `State.WorkspaceSeeded`, then rethrows through the normal
//   `Cocoon:Reverse:Failed:<method>:<detail>` wrap.
//
// ## Limits
//
// - The duplicate key deliberately ignores `id`, `name` and `transient`, and
//   ignores `isUntitled` for configuration-less (folder-only) workspaces:
//   Mountain's `WorkspaceWire` and the workbench's `getWorkspaceData` compute
//   different ids/names and a different `isUntitled` for the same folder
//   workspace. When both senders disagree on those metadata fields, the first
//   accepted snapshot wins and the second is not forwarded.
// - Folder names are part of the key; if the two senders label the same folder
//   URI differently, both snapshots are accepted (a second
//   `onDidChangeWorkspace` with empty added/removed).
// - A workbench snapshot for an untitled workspace whose configuration is
//   present and whose `isUntitled` differs from an earlier Mountain delta is
//   treated as a distinct accept (the flag changes `workspaceFile`), so that
//   pair can produce one extra empty-folder event at startup.
// - The mirror is per dispatcher: a new `CreateReverse` re-seeds from
//   `LAND_INIT_DATA_FILE` and forgets prior signatures.
// - Dedup against the init-data snapshot assumes `Drive` initialized the ext
//   host from the same `LAND_INIT_DATA_FILE` workspace with mode 1. A reverse
//   workspace call that arrives before `Drive` runs still reaches the ext host
//   and can be overwritten when `Drive` sends `$initializeWorkspace`; ordering
//   belongs to `Drive` and the Mountain sender.
// =========================================================================

/** Lifecycle phases of the per-dispatcher workspace mirror. */

type TypeReverseWorkspacePhase =
	| "Unloaded"
	| "WorkspaceLoaded"
	| "FolderAdded"
	| "FolderRemoved"
	| "WorkspaceDataAccepted";

export type { TypeReverseWorkspacePhase as default };

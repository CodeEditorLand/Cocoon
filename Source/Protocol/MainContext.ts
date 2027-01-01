/**
 * # Cocoon/Source/Protocol/MainContext.ts: explicit MainContext handler boundary.
 *
 * @module Protocol/MainContext
 *
 * ## Contract
 *
 * - `SurfaceOf(Name) -> string`: exact `ExtHostRPC/<Shape>` surface ID for
 *   a `MainContext` identifier.
 * - `Generated`: summary of the derived `MainContext` inventory
 *   (`Protocol/MainContext/Inventory.ts`): derived `Shapes`, `Methods`,
 *   `Relay`, `Upstream` counts and `Digest`. The generated
 *   `Source/Protocol/Generated/MainThreadProtocol.ts` `MainThreadMethodRows`
 *   is the sole method/ownership/wire inventory and `MainThreadShapeRows` is
 *   the sole shape metadata inventory (including method-less shapes and
 *   inherited protocol methods); `Inventory.ts` derives method rows, per-shape
 *   methods, counts, lookups and the canonical digest from that module alone. Every declared
 *   method is `Relay`; `Upstream` is reserved and no longer emitted.
 * - `NativeHandlers`: the Cocoon-owned bootstrap replies, keyed by exact
 *   `<Surface>/$method`; an explicit authored override on top of the generated
 *   table (`Native` kind), not a classification table.
 *   `MainThreadCommandsShape/$getCommands` forwards through the active Relay
 *   hook to Mountain's `getCommands` route so
 *   `vscode.commands.getCommands()` reflects the real command registry; it
 *   answers `[]` only when no Relay hook is registered or Mountain reports the
 *   route unmapped.
 *   `MainThreadLanguageModelToolsShape/$getTools` forwards through the same
 *   Relay hook to Mountain's `getTools` route so the ext host's
 *   `ExtHostLanguageModelTools._allTools` map is populated from the registered
 *   tool registry (`$getTools` in `extHostLanguageModelTools.js` reads
 *   `tool.id`, `displayName`, `modelDescription`, `inputSchema`, `tags`,
 *   `fullReferenceName`, `userDescription`, `toolReferenceName`,
 *   `legacyToolReferenceFullNames` and `source`). Every forwarded record is
 *   normalized to that DTO shape; it answers `[]` only when no Relay hook is
 *   registered or Mountain reports the route unmapped.
 *   `MainThreadWindowShape/$getInitialState` forwards through the same Relay
 *   hook to Mountain's `getInitialState` route (`WindowUI.rs`), which answers
 *   the real main-window state recorded from Tauri `WindowEvent::Focused`
 *   events (`{ isActive, isFocused }`); the reply is normalized to those two
 *   booleans. It answers the compiled `ExtHostWindow.InitialState`
 *   `{ isActive: true, isFocused: true }` only when no Relay hook is
 *   registered, Mountain reports the route unmapped or the reply is not an
 *   object.
 * - `SetExtensionSnapshot(Extensions)` seeds the normalized extension
 *   descriptions `Drive` received in `InitData.extensions`; `$getExtension`
 *   answers from that snapshot (`ExtensionDescriptionOf`), returning the
 *   description or `null` when the id is not installed.
 * - `Classify(Name, Method) -> Classification`: `Kind: "Native"` for a
 *   `NativeHandlers` key; else the derived method row kind (`"Relay"` or
 *   `"Upstream"`) with the derived `Evidence` and a non-empty reason
 *   (`Cocoon:MainContext:Relay:<surface>/$<method>` /
 *   `Cocoon:MainContext:Upstream:<surface>/$<method>`); an unknown method is an
 *   explicit `"Discard"` with `Cocoon:MainContext:Unknown:<surface>/$<method>`.
 * - `RegisterMainContext(RPC, MainContext, Ledger?, Relay?, Telemetry?,
 *   Classifier?) -> Ledger`: registers one proxy handler per identifier; every
 *   method call resolves through `Classify` (or the optional `Classifier`
 *   override, defaulting to the generated `Classify`); `Native` calls its handler; `Relay` resolves the generated
 *   ownership route once and its single reply disposition (`ResolveReplyDisposition`
 *   over the generated `SurfaceDescriptor` rows and the generated route/preset
 *   `Family=NoRendererSink` policy rows), answers stock-owned rows that the
 *   stock renderer can answer without invoking the hook, refuses a stock-owned
 *   `AwaitRenderer`/`RefuseNoRenderer` row with a typed `NoRendererSink` error
 *   when no renderer relay sink is attached or the route has no renderer sink
 *   (recording `Cocoon:ReplyRouting:NoRendererSink:<surface>/$<method>` and the
 *   typed route policy row), and passes the route to the optional
 *   `Relay` hook for Mountain-owned work (a rejection records
 *   `Cocoon:MainContext:Relay:Failed:<surface>/$<method>:<detail>` and
 *   propagates, except a Mountain "method not found"/Unimplemented rejection
 *   (`-32601`, `Unimplemented` or `Method ... not found`), which records
 *   `Cocoon:MainContext:Relay:Passthrough:<surface>/$<method>:<detail>` and
 *   resolves `undefined`) or records its no-transport reason and answers
 *   `undefined`;
 *   `Upstream`/`Discard` record their reason and answer `undefined` (never a
 *   silent default without a reason). `Main.ts` wires `CreateRelay()` from
 *   `Protocol/Relay.ts` as the hook.
 * - A `Relay` result is returned unchanged. For
 *   `ExtHostRPC/MainThreadTreeViewsShape/$resolveDropFileData`, `Protocol/Relay`
 *   already revives the JSON reply into a vanilla `VSBuffer`, so the ext-host
 *   `RPCProtocol` serializes it as `ReplyOKVSBuffer` and the ext host receives
 *   a real `Uint8Array` on `.buffer`.
 * - `Ledger`: per-kind call counts (`Native`, `Relay`, `Upstream`, `Discard`),
 *   per-surface rows and recorded reasons; `Snapshot(Ledger)` returns plain JSON
 *   for the debug server and gates.
 * - `MUST` keep method names identical to the upstream `extHost.protocol`
 *   MainThread shapes; the `Test/MainContext.test.ts` gate proves the derived
 *   identifiers and `$` methods against the generated `MainThreadProtocol.ts`
 *   tables and the generated digest (counts are derived, never hand-pinned).

 * ## Limits
 *
 * - Does not implement real `MainThread*Shape` behaviour: only six bootstrap
 *   replies are native; `Relay` methods forward when a `Relay` hook is
 *   supplied, and methods Mountain's `ProcessMountainRequest` routes do not
 *   map degrade through the `Passthrough` reason to `undefined`.
 * - `$getInitialState` answers the compiled `ExtHostWindow.InitialState`
 *   `{ isActive: true, isFocused: true }` only when no Relay hook is
 *   registered, Mountain reports the `getInitialState` route unmapped or its
 *   reply is not an object; with a Relay hook it answers Mountain's recorded
 *   `WindowStateDTO` focus/active values. `$getExtension` answers `null` for
 *   an unknown id or before `Drive` seeds the extension snapshot.
 * - `$getTools` and `$getCommands` still classify as `Native` (the ext-host
 *   activation bootstrap path), but their data comes from Mountain through the
 *   Relay hook; without a Relay hook they degrade to `[]` rather than throwing.
 *
 * The implementation lives in `Protocol/MainContext/`; this module is the
 * compatibility barrel re-exporting the types, interfaces, values and
 * functions.
 */

export type { default as Kind } from "./MainContext/Type/Kind.js";

export { default as ShapeOf } from "./MainContext/Function/ShapeOf.js";

export { default as SurfaceOf } from "./MainContext/Function/SurfaceOf.js";

export type { default as Classification } from "./MainContext/Interface/Classification.js";

export type { default as Handler } from "./MainContext/Type/Handler.js";

export type { default as RelayHook } from "./MainContext/Type/RelayHook.js";

export type { default as Classifier } from "./MainContext/Type/Classifier.js";

export type { default as TelemetryHook } from "./MainContext/Type/TelemetryHook.js";

export { default as ReasonRules } from "./MainContext/Value/ReasonRules.js";

export { default as Generated } from "./MainContext/Value/Generated.js";

export { default as NativeHandlers } from "./MainContext/Value/NativeHandlers.js";

export { default as SetExtensionSnapshot } from "./MainContext/Function/SetExtensionSnapshot.js";

export { default as ExtensionDescriptionOf } from "./MainContext/Function/ExtensionDescriptionOf.js";

export { default as Classify } from "./MainContext/Function/Classify.js";

export type { default as Ledger } from "./MainContext/Interface/Ledger.js";

export { default as NewLedger } from "./MainContext/Function/NewLedger.js";

export { default as Snapshot } from "./MainContext/Function/Snapshot.js";

export { default as RegisterMainContext } from "./MainContext/Function/RegisterMainContext.js";

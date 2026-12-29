/**
 * # Cocoon/Source/Protocol/Drive.ts: ExtHostContext drive-call boundary.
 *
 * @module Protocol/Drive
 *
 * ## Contract
 *
 * - `DriveCalls`: the five declared `ExtHost*Shape` calls `Drive` makes on the
 *   hosted extension host (`$initializeWorkspace`, `$initializeConfiguration`,
 *   `$acceptConfigurationChanged`, `$startExtensionHost`, `$activateByEvent`),
 *   keyed by exact `ExtHostRPC/<Shape>` surface name and `$method`;
 *   `Test/MainContext.test.ts` proves each exists in the generated
 *   `ReverseProtocolShapes` rows.
 * - `DeltaCalls`: the one declared snapshot-delta call (`$deltaExtensions`) used
 *   by `ApplyExtensionDelta`; tiled alongside `DriveCalls`.
 * - `ConfigurationData(InitData?) -> object`: vanilla configuration data shape
 *   (`defaults`/`policy`/`application`/`userLocal`/`userRemote`/`workspace`/
 *   `folders`/`configurationScopes`). When `InitData.landConfiguration` is
 *   present it is normalized through `NormalizeConfigurationData` and returned
 *   with real scope contents; otherwise every scope is empty.
 * - `Drive(RPC, ExtHostContext, InitData, Delay?, Clock?, Signal?) ->
 *   Promise<void>`: waits `Delay` ms (default `LAND_DRIVE_DELAY_MS` or
 *   `LatencyBudgets.DriveDefaultMs` = 0), gets the
 *   `ExtHostWorkspace`, `ExtHostConfiguration` and `ExtHostExtensionService`
 *   proxies, initializes the workspace from `InitData.workspace` (`null` when
 *   absent) and the configuration from `ConfigurationData(InitData)`, sends
 *   the initial `$acceptConfigurationChanged(Data, { keys: [], overrides: [] })`
 *   so the vanilla configuration contract is exercised with Mountain's
 *   merged settings, starts the extension host with an empty extension delta
 *   (`addActivationEvents: {}`, `myToAdd: []`, `myToRemove: []`, `toAdd: []`,
 *   `toRemove: []`, `versionId: InitData.extensions.versionId ?? 1`), and
 *   activates `LAND_ACTIVATE_EVENT` (default `*`) with kind `0` when
 *   non-empty. The delta is empty because the vanilla
 *   `ExtHostExtensionService` constructor already seeds its global and local
 *   registries from `InitData.extensions.allExtensions` and `myExtensions`;
 *   upstream sends only changes relative to that snapshot, so re-sending the
 *   full list would register every extension twice. Cocoon's bootstrap makes
 *   `_startExtensionHost` idempotent for the session so the workbench's own
 *   upstream `$startExtensionHost` call (which also arrives in a mounted
 *   workbench) awaits the same start promise instead of rejecting.
 *   Before any wait or RPC call it seeds `Protocol/MainContext` with
 *   `SetExtensionSnapshot(InitData.extensions)` so `$getExtension` answers
 *   from the real normalized extension descriptions during activation.
 *   An aborted `Signal` makes `Sleep` settle `"Cancelled"` and returns before
 *   any RPC call; a `Clock` without timers settles `"Unavailable"` and the
 *   calls proceed in order.
 * - `ExtensionDelta(Previous, Next) -> object`: vanilla
 *   `IExtensionDescriptionDelta` (`toAdd`/`toRemove`/`addActivationEvents`/
 *   `myToAdd`/`myToRemove`, incrementing `versionId`) keyed by extension id.
 * - `ApplyExtensionDelta(RPC, ExtHostContext, Previous, Next) -> Promise<void>`:
 *   calls `$deltaExtensions` with `ExtensionDelta`.
 * - `ConfigurationInspect(Key, Data?) -> object`: vanilla configuration
 *   inspect shape `{ value, defaultValue, userValue, workspaceValue,
 *   workspaceFolderValue, memoryValue }` resolved from `ConfigurationData`
 *   (nested `contents` path walked by dots, falling back to a flat
 *   `contents[Key]`; precedence memory > workspaceFolder > workspace > user >
 *   default).
 * - `ApplyConfigurationChange(RPC, ExtHostContext, Data?, Change?) -> Promise<void>`:
 *   sends `$acceptConfigurationChanged` for runtime configuration updates
 *   (defaults to `ConfigurationData()` + `EmptyConfigurationChange`).
 * - `Drive` applies `LAND_EXTENSION_DELTA_FILE` (JSON snapshot) after
 *   activation through `ApplyExtensionDelta` when the file exists.
 * - `MUST` call only methods declared in `DriveCalls`/`DeltaCalls`; no other
 *   proxy method.
 *
 * ## Limits
 *
 * - Forwards the workspace folders from `InitData.workspace` and the
 *   configuration from `InitData.landConfiguration` when Mountain supplies
 *   them; without an init file the scopes stay empty. Runtime updates arrive
 *   through the `configuration.changed` / `$deltaWorkSpaceFolders` reverse
 *   routes (`Protocol/Reverse`), which call the same ext-host methods with the
 *   same data shape.
 * - Activation kind is fixed at `0`; `autoStart` stays `false` in `InitData`.
 * - Readiness is the `Initialized` handshake, not a timed settle wait:
 *   `RunPort` creates `RPCProtocol` and calls `StartHost` only after
 *   `Initialized`; `StartHost` calls `MarkExtHostReady` and then `Drive`. The
 *   vanilla extension host sends `Initialized` before constructing
 *   `ExtensionHostMain`/`RPCProtocol`, then registers
 *   `ExtHostWorkspace`/`ExtHostConfiguration`/`ExtHostExtensionService`
 *   synchronously in the following microtask, and upstream sends
 *   `$initializeConfiguration` immediately at that point with no delay.
 *   `Drive`'s call order remains the ordering contract: snapshot before any
 *   call, `$initializeWorkspace` before `$startExtensionHost` (the ext host's
 *   `initialize()` waits on `waitForInitializeCall()` before opening
 *   `_readyToStartExtensionHost`), `$initializeConfiguration` before
 *   `$acceptConfigurationChanged`, and `$startExtensionHost` before
 *   `$activateByEvent`/`$deltaExtensions`. `LAND_DRIVE_DELAY_MS` / the
 *   explicit `Delay` argument remains an override waited on the injected
 *   `Clock`; `LatencyBudgets.DriveDefaultMs` is the single default owner.
 *
 * The implementation lives in `Protocol/Drive/`; this module is the
 * compatibility barrel re-exporting the values and functions.
 */

export { default as DriveCalls } from "./Drive/Value/DriveCalls.js";

export { default as DeltaCalls } from "./Drive/Value/DeltaCalls.js";

export { default as ConfigurationData } from "./Drive/Function/ConfigurationData.js";

export { default as ConfigurationInspect } from "./Drive/Function/ConfigurationInspect.js";

export { default as EmptyConfigurationChange } from "./Drive/Value/EmptyConfigurationChange.js";

export { default as ExtensionDelta } from "./Drive/Function/ExtensionDelta.js";

export { default as ApplyConfigurationChange } from "./Drive/Function/ApplyConfigurationChange.js";

export { default as ApplyExtensionDelta } from "./Drive/Function/ApplyExtensionDelta.js";

export { default as Drive } from "./Drive/Function/Drive.js";

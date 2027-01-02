/**
 * # Cocoon/Source/Configuration/Route.ts: route record and Vine policy mirror.
 *
 * @module Configuration/Route
 *
 * ## Contract
 *
 * - `RouteRecord`/`RelayPolicy`/`RelayTransport`/`RelayTLS`: the same route
 *   record and policy shape as Vine `Configuration/Source/Route.rs`.
 * - `RouteFromEnv(Env?)`: reads `LandRoute` (else `LandProfile` mapped through
 *   `ProfilePresets`, else `Sidecar`), `LandShell`, `LandWorkbench`,
 *   `LandExtensionHost`, `LandTransport` and `LandCompile` (Sidecar defaults:
 *   `Sidecar`, `Tauri`, `Static`, `CocoonNode`, `TauriIPC`,
 *   `Static,ExtensionHost`), mirroring Vine `Route::From_Env`; `Env` defaults
 *   to the process environment. When `Env` is omitted (or is the process environment) and the
 *   bundle baked `__LAND_COCOON_ROUTE__`, the precompiled record is returned
 *   without reading the environment; `PolicyFromEnv` likewise returns the
 *   baked `__LAND_COCOON_POLICY__`.
 * - `RoutePolicies`: every row of the canonical
 *   `Common::Domain::Route::Routes` table (52 numbered/variant rows: R1-R50
 *   plus the two R24 variants, and 35 named rows: 23 presets and 12 aliases,
 *   including `GroveWASM`; 87 policy rows) projected as canonical
 *   `Container<RouteRowKind>` rows (`RoutePolicyRows`: `NoticeID` + `Body`
 *   { `Name`, `Policy` } + typed `Rule`/`Origin` slots). The flat route-name
 *   codec map `RoutePolicies` keeps every wire key verbatim and indexes those
 *   rows; consumers read `Row.Body.Policy` (`DisabledPolicy`,
 *   `LoopbackPolicy`, `BridgePolicy`, `RemotePolicy`). Vine
 *   `Route::Table::Routes` derives from the same Common owner and this
 *   projection is rendered by `Common::Domain::Route::Project::RoutePolicies`
 *   (Maintain Codegen Route). None is deleted.
 * - `ProfilePresets`/`Overlays`/`PresetOfProfile`/`ProfilePolicy`/
 *   `OverlayPolicy`: generated `Container<RouteRowKind>` flat maps from
 *   `Common::Domain::Route::Project::ProfilePresets` (47 profiles keyed by
 *   `Body.Profile` with `Body.Preset`) and `::CocoonOverlays` (18
 *   `.env.Land.*` overlays keyed by `Body.Name` with optional `Body.Preset`;
 *   tier-only overlays omit it), read through `ProfilePresets[Profile]?.Body`
 *   and `Overlays[Overlay]?.Body`.
 * - `MountainPresets`/`PresetRecord`/`ServerBranch`/`EmbeddedBranch`/
 *   `SpawnsCocoon`/`UsesShims`/`UsesLocalhost`/`OpensWindow`/
 *   `UsesChannelServer`: the generated 23 canonical Mountain presets flat map
 *   from `Common::Domain::Route::Project::MountainPresets` (keyed by
 *   `Body.Name`; body carries `Compile`, `ExtensionHost`, `Name`, `Shell`,
 *   `Transport`, `Workbench`) and the route branches.
 * - `PolicyOf(Record)`: named row first, else dimension inference
 *   (`Workbench=Server` or `ExtensionHost=None|WebWorker|GroveWASM` ->
 *   `Disabled`; `Workbench=RemoteWeb` -> `Remote`; `Transport=Bridge` ->
 *   `Bridge`; else `Loopback`). `Disabled` is the Vine gRPC relay policy
 *   ("Vine gRPC is not in the route path"), not host availability: a
 *   `GroveWASM` route launches Mountain's Grove sidecar (`Spawns_Grove`,
 *   `ExtensionHostGrove`) rather than Cocoon's Node relay, so no relay is in
 *   the path. Mountain `Extension_Host_Available` owns GroveWASM availability
 *   and the canonical route descriptor keeps the policy `Disabled` pending
 *   the runtime Grove launch probe.
 * - `PolicyFromEnv(Env?)`/`PolicyByName(Name)`.
 * - `AllowsPeer(Policy, Host)`: loopback always; non-loopback only for a
 *   `Remote` policy with `TLS: "Required"` and `!LoopbackOnly`.
 * - `TLSEnabled()`: `MOUNTAIN_ENABLE_TLS` (`1`/`true`/`yes`/`on`).
 *
 * ## Limits
 *
 * - Reads the route record from the environment only; it does not resolve
 *   profiles/overlays (Maintain `Build::Variant` owns those).
 * - Lives under `Source/Configuration/` so both the ESBuild configs (compiled
 *   to `Configuration/`) and `Source/Protocol/Relay.ts` share one owner.
 * - `RoutePolicies.ts`, `ProfilePresets.ts`, `Overlays.ts` and
 *   `MountainPresets.ts` are generated from `Common::Domain::Route` by
 *   `Maintain Codegen Route`; update the canonical owner and regenerate
 *   (`cargo run -q -p Maintain -- Codegen Route`) instead of hand-editing them.
 *
 * The implementation lives in `Configuration/Route/`; this module is the
 * compatibility barrel re-exporting the types, interfaces, values and
 * functions.
 */

export { default as TLSEnv } from "./Route/Value/TLSEnv.js";

export type { default as RelayTransport } from "./Route/Type/RelayTransport.js";

export type { default as RelayTLS } from "./Route/Type/RelayTLS.js";

export type { default as RouteRecord } from "./Route/Interface/RouteRecord.js";

export type { default as RelayPolicy } from "./Route/Interface/RelayPolicy.js";

export { default as DisabledPolicy } from "./Route/Value/DisabledPolicy.js";

export { default as LoopbackPolicy } from "./Route/Value/LoopbackPolicy.js";

export { default as BridgePolicy } from "./Route/Value/BridgePolicy.js";

export { default as RemotePolicy } from "./Route/Value/RemotePolicy.js";

export { default as RoutePolicies } from "./Route/Value/RoutePolicies.js";

export { default as ProfilePresets } from "./Route/Value/ProfilePresets.js";

export { default as Overlays } from "./Route/Value/Overlays.js";

export { default as MountainPresets } from "./Route/Value/MountainPresets.js";

export { default as EnvProfile } from "./Route/Value/EnvProfile.js";

export { default as PresetOfProfile } from "./Route/Function/PresetOfProfile.js";

export { default as ProfilePolicy } from "./Route/Function/ProfilePolicy.js";

export { default as OverlayPolicy } from "./Route/Function/OverlayPolicy.js";

export { default as RouteFromEnv } from "./Route/Function/RouteFromEnv.js";

export { default as PolicyOf } from "./Route/Function/PolicyOf.js";

export { default as PolicyFromEnv } from "./Route/Function/PolicyFromEnv.js";

export { default as PolicyByName } from "./Route/Function/PolicyByName.js";

export { default as IsLoopback } from "./Route/Function/IsLoopback.js";

export { default as AllowsPeer } from "./Route/Function/AllowsPeer.js";

export { default as TLSEnabled } from "./Route/Function/TLSEnabled.js";

export { default as PresetRecord } from "./Route/Function/PresetRecord.js";

export { default as ServerBranch } from "./Route/Function/ServerBranch.js";

export { default as EmbeddedBranch } from "./Route/Function/EmbeddedBranch.js";

export { default as SpawnsCocoon } from "./Route/Function/SpawnsCocoon.js";

export { default as UsesShims } from "./Route/Function/UsesShims.js";

export { default as UsesLocalhost } from "./Route/Function/UsesLocalhost.js";

export { default as OpensWindow } from "./Route/Function/OpensWindow.js";

export { default as UsesChannelServer } from "./Route/Function/UsesChannelServer.js";

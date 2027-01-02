/**
 * # Cocoon/Source/Configuration/Variants.ts: Cocoon build, hosting and transport variant table.
 *
 * @module Configuration/Variants
 *
 * ## Contract
 *
 * - `Variants`: every Cocoon build configuration derived from the closed
 *   content/build variant names and the shared `BundleTarget` (`Main`, `Child`,
 *   `Bridge`, `Hooks`, `Bundle`, `Source`), each with `Kind` (`"Content"` or
 *   `"Build"`), `Entry`, `Config`, `Output` and `Notes`; no configuration is
 *   deleted and no row is hand-maintained.
 * - `HostingVariants`: hosting variants derived from the generated FeatureCore
 *   profile rows (`ProfileNames`/`ProfileKind`/`ProfileFeatures`) and the
 *   derived `TransportVariants` (`ServerChild`, `CocoonChild`, `CocoonInProcess`,
 *   `WebWorker`, `WASM`, `None`), with the `ExtensionHost` route values they
 *   serve, shared FeatureCore `Features`, accepted `Transports`, `Supported`
 *   and evidence-derived `Reason`; `GroveWASM` profiles derive the explicit
 *   `WASM` disabled decision.
 * - `TransportVariants`: transport variants derived from the generated
 *   FeatureCore profile transport/extension-host dimensions and `BridgePolicy`
 *   (`Pipe`, `InheritedSocket`, `MessagePort`, `Bridge`, `Stdio`) with derived
 *   `Reason` and `Supported`.
 * - `ContentVariant(Env?) -> ContentVariant`: `LAND_COCOON_VARIANT` when it
 *   names `Main`/`Child`/`Bridge`/`Hooks`; else `Child` when
 *   `LAND_EXTHOST_CHILD=1`; else `Bridge` when the route policy is `Bridge` or
 *   the route record transport is `Bridge` (`LandTransport=Bridge` /
 *   `Route=R24`); else `Main`.
 * - `BuildMode(Env?) -> BuildMode`: `LAND_COCOON_BUILD` when it names
 *   `Bundle`/`Source`; else `Bundle` for `NODE_ENV=production` or `Bundle=true`;
 *   else `Source` (unminified dev files).
 * - `SelectVariant(Env?) -> { Content, Build }`: resolved rows from `Variants`.
 * - `BundleTarget(Env?) -> { Entry, Outbase, Outdir }`: the bundle entry and
 *   output paths for the selected content variant (`Main`/`Child` under
 *   `Target/Bootstrap/Implementation/Cocoon`, `Bridge` under `Target/Bridge`,
 *   `Hooks` under `Target/Hooks`).
 * - `HostingFor(Record?, Env?) -> HostingRow`: hosting row for the route record
 *   (`LAND_EXTHOST_CHILD=1` selects `CocoonChild`; `R9`/`R32`/`InProcess` and
 *   `CocoonNode` select `CocoonInProcess`; `ServerNode` selects `ServerChild`;
 *   `WebWorker` -> `WebWorker`; `GroveWASM` -> `WASM` (retained
 *   `Supported: false`: Mountain's Grove sidecar hosts GroveWASM routes, not
 *   Cocoon); `None` -> `None`).
 * - `TransportFor(Record?, Env?) -> TransportRow`: transport row from
 *   `LAND_EXTHOST_TRANSPORT` when named, else from the route transport
 *   (`TauriIPC`/`TauriEvents` -> `Pipe`, `Bridge` -> `Bridge`, `ServerWS` ->
 *   `InheritedSocket`, `TauriChannel` -> `Pipe`, `WsDirect`/`WebSocketDirect`
 *   -> `Stdio`).
 *
 * ## Limits
 *
 * - Selects and describes variants only; it does not spawn processes or
 *   write bundle options itself (`Configuration/BundlePlan.ts` writes the
 *   plan files `Rest Bundle` reads).
 * - `WASM` (Grove) is the only retained hosting row with `Supported: false`:
 *   `GroveWASM` routes launch Mountain's Grove sidecar
 *   (`GroveManagement::LaunchAndManageGroveSideCar`, `ExtensionHostGrove`
 *   feature), which hosts the Grove WASM extension host; Cocoon itself does
 *   not host it and refuses explicitly (`Cocoon:Hosting:WASM:Unsupported`).
 *   That is a hosting split by route, not GroveWASM unavailability (Mountain
 *   `Extension_Host_Available` is true). `WebWorker`, `InheritedSocket`,
 *   `MessagePort` and `Stdio` are implemented and `Supported: true`.
 *   `WebWorker` hosts the upstream browser `extensionHostWorker.js` original
 *   when the Rest output carries it (flavor `ExtensionHostWorker`), else the
 *   Node `extensionHostProcess.js` entry.
 *
 * The implementation lives in `Configuration/Variants/`; this module is the
 * compatibility barrel re-exporting the types, interfaces, values and
 * functions.
 */

export type { default as ContentVariantName } from "./Variants/Type/ContentVariantName.js";

export type { default as BuildModeName } from "./Variants/Type/BuildModeName.js";

export type { default as VariantName } from "./Variants/Type/VariantName.js";

export type { default as VariantRow } from "./Variants/Interface/VariantRow.js";

export { default as Variants } from "./Variants/Value/Variants.js";

export type { default as HostingRow } from "./Variants/Interface/HostingRow.js";

export { default as HostingVariants } from "./Variants/Value/HostingVariants.js";

export type { default as TransportRow } from "./Variants/Interface/TransportRow.js";

export { default as TransportVariants } from "./Variants/Value/TransportVariants.js";

export { default as ContentVariant } from "./Variants/Function/ContentVariant.js";

export { default as BuildMode } from "./Variants/Function/BuildMode.js";

export { default as SelectVariant } from "./Variants/Function/SelectVariant.js";

export { default as BundleTarget } from "./Variants/Function/BundleTarget.js";

export { default as HostingFor } from "./Variants/Function/HostingFor.js";

export { default as TransportFor } from "./Variants/Function/TransportFor.js";

export { default as Compiled } from "./Variants/Function/Compiled.js";

export { default as VariantEnvironment } from "./Variants/Function/VariantEnvironment.js";

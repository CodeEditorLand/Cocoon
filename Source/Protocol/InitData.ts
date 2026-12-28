/**
 * # Cocoon/Source/Protocol/InitData.ts: InitData synthesis boundary.
 *
 * @module Protocol/InitData
 *
 * ## Contract
 *
 * - `URI(Value) -> object`: `file` URI component record (`authority`, `fragment`,
 *   `path`, `query`, `scheme`).
 * - `ReadJSON(File) -> any`: parses a JSON file or returns `undefined`.
 * - `ResolveProduct(Out) -> object`: first readable `product.json` from `Out`,
 *   `Out/..` or `Out/../..`, else `{}`.
 * - `ResolveExtensionsRoot(Out) -> string`: `Out/extensions` when present, else
 *   `Out/../extensions`.
 * - `ScanExtensions(Out) -> {all, activationEvents, my}`: consumes the typed
 *   normalized extension rows from `LAND_NORMALIZED_EXTENSIONS_FILE` or the
 *   nearest `extensions.manifest.json` cache (Rest writes one normalized row
 *   tagged `Land.ExtensionManifest/1` per extension from
 *   `Hosted::ExtensionManifest`), projects them into the init-data extension
 *   shape and never parses raw `package.json` or re-derives activation
 *   events. A candidate whose rows carry no normalized schema is skipped so
 *   the next candidate can be tried. `LAND_EXTENSION_DIRS` only filters
 *   which recorded paths are admitted when no explicit boundary file is set.
 * - `NormalizeURI(Value) -> object`: converts a URI string or component record
 *   into a VS Code URI component record (`scheme`, `authority`, `path`,
 *   `query`, `fragment`) that `URI.revive` accepts.
 * - `NormalizeExtension(Extension) -> object`: normalizes one extension
 *   description: PascalCase aliases become camelCase, `identifier` becomes
 *   `{ _lower, value }`, `extensionLocation` becomes a URI component record,
 *   and `activationEvents` comes from the normalized
 *   `contributionRows.activationEvents` row (defaulting to `[]`), with no local
 *   terminal-profile special case.
 * - `NormalizeLanguage(Value) -> string`: normalizes a locale identifier to the
 *   VS Code language-pack spelling used by `environment.appLanguage`
 *   (`de_DE.UTF-8` -> `de`, `zh_CN.UTF-8` -> `zh-cn`, English variants ->
 *   `en`, `C`/`POSIX`/empty -> `en`), mirroring Mountain's
 *   `EnvironmentProvider::NormalizeLanguage`.
 * - `ResolveLanguage(Configured?) -> string`: an explicit configured `locale`
 *   wins, then `VSCODE_NLS_CONFIG` (`resolvedLanguage`/`userLocale`/`locale`),
 *   `VSLANG`, `LC_ALL`, `LANG`, default `en`; mirrors Mountain's
 *   `EnvironmentProvider::ResolveLanguage` so both sides resolve the same
 *   input to the same value.
 * - `NormalizeURIScheme(Value, Fallback?) -> string`: lowercases and validates
 *   one RFC 3986 scheme, returning `Fallback` (`fiddee`) when invalid.
 * - `ResolveURIScheme(Product?) -> string`: runtime `ProductURLProtocol` env,
 *   else `Product.urlProtocol`, else `fiddee`, lowercased and validated;
 *   mirrors Mountain's `EnvironmentProvider::ResolveURIScheme`.
 * - `InitDataPhase` / `CreateInitDataLifecycle() -> InitDataLifecycle`:
 *   forward-only state machine `InitDataBuilt -> LanguageResolved ->
 *   URISchemeResolved -> Delivered`; `BuildInitData` advances it as it resolves
 *   the environment fields and returns the payload to the bootstrap transport
 *   boundary (`Bootstrap/Cocoon/Port` owns the actual send).
 * - `NormalizeInitData(Data, Product?) -> object`: makes an init-data payload from
 *   Mountain compatible with the vanilla extension host: an `extensions`
 *   array becomes `{ allExtensions, myExtensions, activationEvents,
 *   versionId }`, extension identifiers gain `_lower`, extension locations
 *   and environment/workspace/log URI strings become component records,
 *   workspace folder URIs and the configuration URI are normalized, and
 *   `autoStart` is forced off so the explicit start call (Drive for standalone
 *   hosts, the workbench's own upstream call when mounted) owns startup;
 *   Cocoon's bootstrap makes the start idempotent for the session.
 *   `environment.appLanguage` is normalized through `ResolveLanguage` and
 *   `environment.appUriScheme` through `NormalizeURIScheme` (missing/invalid
 *   values fall back to the resolved product scheme); a payload without an
 *   `environment` block is left without one. A present `landConfiguration`
 *   field is normalized through `NormalizeConfigurationData`; an absent field
 *   is not added. `Product` supplies the `urlProtocol` fallback for a missing
 *   `environment.appUriScheme`.
 * - `NormalizeConfigurationData(Data) -> object`: normalizes a vanilla
 *   `IConfigurationInitData` payload: every scope (`defaults`, `policy`,
 *   `application`, `userLocal`, `userRemote`, `workspace`) becomes
 *   `{ contents, keys, overrides }` with explicit defaults, `folders` keeps
 *   only `[uri, model]` pairs with URI components, and
 *   `configurationScopes` defaults to `[]`.
 * - `ReadInitDataFile(Product?) -> any`: reads, parses and normalizes
 *   `LAND_INIT_DATA_FILE` when that variable is set and the file exists;
 *   otherwise `undefined`; `Product` is forwarded to `NormalizeInitData` for the
 *   URI scheme fallback.
 * - `BuildInitData(Out, Lifecycle?) -> object`: returns `LAND_INIT_DATA_FILE`
 *   through `NormalizeInitData` when that file exists; otherwise synthesizes
 *   the init-data payload from
 *   `ResolveProduct`, `ScanExtensions`, `LAND_STORAGE_HOME` (default
 *   `os.tmpdir()/land-exthost-storage`), `LAND_LOGS_DIR` (default
 *   `os.tmpdir()/land-exthost-logs`), creating `globalStorage`,
 *   `workspaceStorage` and the logs directory. `environment.appLanguage` uses
 *   `ResolveLanguage()` and `environment.appUriScheme` uses
 *   `ResolveURIScheme(Product)`; both branches advance the supplied (or a
 *   fresh) lifecycle to `Delivered`.
 * - `VerifyCommit(InitData, Out) -> void`: reads `ResolveProduct(Out)`; when
 *   both `InitData.commit` and `product.commit` are non-empty and differ,
 *   throws `Cocoon:InitData:VersionMismatch:<init>:<product>` (mirrors vanilla
 *   `ExtensionHostExitCode.VersionMismatch` check); absent commits are a no-op.
 * - `VerifyPackaging(Out) -> void`: reads the Rest tree `package.json`
 *   (`Out/package.json` else `Out/../package.json`); when present requires
 *   `type: "module"` (`Cocoon:Packaging:Esm:<file>:type=<value>`) and, when
 *   `main` is set, an `out/` entry (`Cocoon:Packaging:Main:<file>:<main>`);
 *   absent package.json is a no-op.
 * - `MUST` keep every default explicit in the returned payload: `autoStart:
 *   false`, `uiKind: 1`, `workspace: null`, `remote.isRemote: false`,
 *   `version` from product/`ProductVersion`/`1.118.0`, `commit` from
 *   product/`ProductCommit`/`dev`, `quality` from product/`ProductQuality`/
 *   `stable`, `appName` from `nameLong`/`nameShort`/`Land`,
 *   `environment.appLanguage` from `ResolveLanguage()` and
 *   `environment.appUriScheme` from `ResolveURIScheme(Product)`.
 *
 * ## Limits
 *
 * - Does not validate a `LAND_INIT_DATA_FILE` payload beyond JSON parsing and
 *   normalizing the fields `NormalizeInitData`/`NormalizeConfigurationData`
 *   know about.
 * - Telemetry identifiers are fixed dev seeds (`land-dev-device`,
 *   `land-machine`, `land-sqm`) plus a random session UUID.
 * - `ScanExtensions` does not read extension `main` files or raw manifests; it
 *   only projects normalized rows.
 * - `ResolveLanguage` reads the host environment and does not inspect installed
 *   language packs; `ResolveURIScheme` prefers the runtime
 *   `ProductURLProtocol` override over `product.json`.
 *
 * The implementation lives in `Protocol/InitData/`; this module is the
 * compatibility barrel re-exporting the types, interfaces and functions.
 */

export type { default as InitDataPhase } from "./InitData/Type/InitDataPhase.js";

export type { default as InitDataLifecycle } from "./InitData/Interface/InitDataLifecycle.js";

export { default as NormalizeLanguage } from "./InitData/Function/Language/NormalizeLanguage.js";

export { default as ResolveLanguage } from "./InitData/Function/Language/ResolveLanguage.js";

export { default as NormalizeURIScheme } from "./InitData/Function/URI/NormalizeURIScheme.js";

export { default as ResolveURIScheme } from "./InitData/Function/URI/ResolveURIScheme.js";

export { default as CreateInitDataLifecycle } from "./InitData/Function/Lifecycle/CreateInitDataLifecycle.js";

export { default as URI } from "./InitData/Function/URI/URI.js";

export { default as ReadJSON } from "./InitData/Function/Product/ReadJSON.js";

export { NormalizeURIComponents as NormalizeURI } from "@codeeditorland/common/Target/Function/NormalizeURIKey.js";

export { default as NormalizeExtension } from "./InitData/Function/Normalize/NormalizeExtension.js";

export { default as NormalizeInitData } from "./InitData/Function/Normalize/NormalizeInitData.js";

export { default as NormalizeConfigurationData } from "./InitData/Function/Normalize/NormalizeConfigurationData.js";

export { default as ReadInitDataFile } from "./InitData/Function/Product/ReadInitDataFile.js";

export { default as ResolveProduct } from "./InitData/Function/Product/ResolveProduct.js";

export { default as VerifyCommit } from "./InitData/Function/Verify/VerifyCommit.js";

export { default as VerifyPackaging } from "./InitData/Function/Verify/VerifyPackaging.js";

export { default as ResolveExtensionsRoot } from "./InitData/Function/Product/ResolveExtensionsRoot.js";

export { default as ScanExtensions } from "./InitData/Function/Product/ScanExtensions.js";

export { default as BuildInitData } from "./InitData/Function/Product/BuildInitData.js";

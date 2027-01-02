/**
 * # Cocoon/Source/Protocol/Tiles.ts: Cocoon tile rows and InitData defaults.
 *
 * @module Protocol/Tiles
 *
 * ## Contract
 *
 * - `Kind`: `"Native" | "Relay" | "Discard" | "Upstream"` (product intent; the
 *   derived `Protocol/MainContext/Inventory.ts` projection of the sole
 *   generated `MainThreadProtocol.ts` method inventory is the authority for
 *   the classification, every declared method is `Relay` by default and
 *   `Upstream` is reserved, and `NativeHandlers` is Cocoon's authored `Native`
 *   override).
 * - `Tile`: `{ ID, Surface, Method, Kind, Evidence }`; `ID` is
 *   `Cocoon/<Surface>/$<Method>`, `Surface` is an `ExtHostRPC/<Shape>`
 *   surface, `Method` is a `$` method, and `Evidence` is a non-empty witness.
 * - `CocoonTiles`: the 5 `DriveCalls` rows + 1 `DeltaCalls` row (`Relay` into
 *   the hosted extension host) plus the 6 `NativeHandlers` rows (`Native`
 *   bootstrap replies) = 12 rows; no duplicates.
 * - Registry API (borrowed from the Mountain tile convention): `Known(Surface,
 *   Method) -> boolean`, `Handle(Surface, Method) -> Tile | undefined`,
 *   `Evidence_Of(Tile) -> string`, `Evidence_Errors() -> string[]` (rows with
 *   empty evidence) and `Path_Errors() -> string[]` (malformed/duplicate IDs);
 *   both error lists are empty for a valid table.
 * - `ReasonRules`: the non-native `Classify` reason prefixes (`Relay`,
 *   `RelayFailed`, `RelayPassthrough`, `Upstream`, `Discard`, `Unknown`)
 *   recorded in the `MainContext` ledger (covered by
 *   `Test/MainContext.test.ts`, not enumerated here).
 * - `InitDataDefaults`: explicit `InitData` defaults with a reason each
 *   (`autoStart`, `uiKind`, `workspace`, `remote.isRemote`, `logLevel`,
 *   `version`, `commit`, `quality`, `appName`, telemetry seeds); the Cocoon
 *   projection of `Common::Domain::InitData::Defaults`.
 * - `MUST` keep `ID` unique and every `Surface`/`Method` a declared protocol
 *   method; `Test/Tiles.test.ts` proves it.
 *
 * ## Limits
 *
 * - Does not enumerate the generated `Relay` method rows (`Upstream` is
 *   reserved); they are derived from `MainThreadProtocol.ts` by
 *   `Protocol/MainContext/Inventory.ts` and gated by `Test/MainContext.test.ts`.
 * - `InitDataDefaults` is the one defaults table: `Protocol/InitData`'s
 *   `BuildInitData` reads every explicit default from it and `Test/Tiles.test.ts`
 *   proves each default reaches the synthesized payload.
 *
 * The implementation lives in `Protocol/Tiles/`; this module is the
 * compatibility barrel re-exporting the type, interface, values and functions.
 */

export type { default as Kind } from "./Tiles/Type/Kind.js";

export type { default as Tile } from "./Tiles/Interface/Tile.js";

export { default as CocoonTiles } from "./Tiles/Value/CocoonTiles.js";

export { default as Known } from "./Tiles/Function/Known.js";

export { default as Handle } from "./Tiles/Function/Handle.js";

export { default as Evidence_Of } from "./Tiles/Function/Evidence_Of.js";

export { default as Evidence_Errors } from "./Tiles/Function/Evidence_Errors.js";

export { default as Path_Errors } from "./Tiles/Function/Path_Errors.js";

export { default as InitDataDefaults } from "./Tiles/Value/InitDataDefaults.js";

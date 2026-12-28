/**
 * # Cocoon/Source/Bridge/MainContext.ts: Bridge variant MainContext forwarding boundary.
 *
 * @module Bridge/MainContext
 *
 * ## Contract
 *
 * - `RegisterBridge(RPC, MainContext, Ledger?, Relay?, Telemetry?, Classifier?) -> Ledger`: registers one
 *   `MainContext` handler per identifier through `RegisterMainContext` with the
 *   derived `Protocol/MainContext/Inventory.ts` classification (projected from
 *   the sole `MainThreadProtocol.ts` method inventory) and the `Relay` hook
 *   forwarding `Relay` methods to Mountain (`CreateRelay()` from
 *   `Protocol/Relay.ts` when no hook is supplied). Unmapped Mountain methods
 *   (`-32601`/Unimplemented) record
 *   `Cocoon:MainContext:Relay:Passthrough:<surface>/$<method>:<detail>` and
 *   resolve `undefined`.
 * - `MUST` be the handler wiring for the `Bridge` variant (R24 NodeBridge) and
 *   for `Main.ts`; it owns no classification or transport logic itself.
 *
 * ## Limits
 *
 * - Delegates entirely to `Protocol/MainContext` and `Protocol/Relay`; it does
 *   not implement the bidirectional `OpenChannelFromMountain` stream.
 *
 * The implementation lives in `Bridge/MainContext/Function/RegisterBridge.ts`;
 * this module is the compatibility barrel and bundle entry re-exporting it.
 */

export { default as RegisterBridge } from "./MainContext/Function/RegisterBridge.js";

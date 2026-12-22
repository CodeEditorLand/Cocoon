/**
 * # Cocoon/Source/Bridge/MainContext.ts: Bridge variant MainContext forwarding boundary.
 *
 * @module Bridge/MainContext
 *
 * ## Contract
 *
 * - `RegisterBridge(RPC, MainContext, Ledger?, Relay?, Telemetry?, Classifier?) -> Ledger`: registers one
 *   `MainContext` handler per identifier through `RegisterMainContext` with the
 *   generated `Configuration/Generated/MainContext.ts` classification and the
 *   `Relay` hook forwarding `Relay` methods to Mountain (`CreateRelay()` from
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
 */

import {
	NewLedger,
	RegisterMainContext,
	type Classifier,
	type Ledger,
	type RelayHook,
	type TelemetryHook,
} from "../Protocol/MainContext.js";

import { CreateRelay } from "../Protocol/Relay.js";

/** Registers `MainContext` handlers forwarding `Relay` calls to Mountain. */
export function RegisterBridge(
	RPC: any,

	MainContext: any,

	Ledger: Ledger = NewLedger(),

	Relay: RelayHook = CreateRelay(),

	Telemetry?: TelemetryHook,

	Classifier?: Classifier,
): Ledger {

	return RegisterMainContext(
		RPC,

		MainContext,

		Ledger,

		Relay,

		Telemetry,

		Classifier,
	);
}

/**
 * # Cocoon/Source/Bridge/MainContext/Function/RegisterBridge.ts: registers MainContext handlers forwarding Relay calls.
 *
 * @module Bridge/MainContext/Function/RegisterBridge
 */

import NewLedger from "../../../Protocol/MainContext/Function/NewLedger.js";

import RegisterMainContext from "../../../Protocol/MainContext/Function/RegisterMainContext.js";

import type Classifier from "../../../Protocol/MainContext/Type/Classifier.js";

import type Ledger from "../../../Protocol/MainContext/Interface/Ledger.js";

import type RelayHook from "../../../Protocol/MainContext/Type/RelayHook.js";

import type TelemetryHook from "../../../Protocol/MainContext/Type/TelemetryHook.js";

import { CreateRelay } from "../../../Protocol/Relay.js";

/** Registers `MainContext` handlers forwarding `Relay` calls to Mountain. */
export default (
	RPC: any,

	MainContext: any,

	Ledger: Ledger = NewLedger(),

	Relay: RelayHook = CreateRelay(),

	Telemetry?: TelemetryHook,

	Classifier?: Classifier,

	ObserveAwait?: (
		Surface: string,

		Method: string,

		Pending: Promise<unknown>,
	) => Promise<unknown>,
): Ledger => {

	return RegisterMainContext(
		RPC,

		MainContext,

		Ledger,

		Relay,

		Telemetry,

		Classifier,

		ObserveAwait,
	);
};

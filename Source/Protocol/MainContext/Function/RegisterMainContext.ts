/**
 * # Cocoon/Source/Protocol/MainContext/Function/RegisterMainContext.ts: registers one RPC handler per identifier.
 *
 * @module Protocol/MainContext/Function/RegisterMainContext
 */

import type Classifier from "../Type/Classifier.js";

import type Ledger from "../Interface/Ledger.js";

import type RelayHook from "../Type/RelayHook.js";

import type TelemetryHook from "../Type/TelemetryHook.js";

import NativeHandlers from "../Value/NativeHandlers.js";

import ReasonRules from "../Value/ReasonRules.js";

import State from "../Value/State.js";

import Classify from "./Classify.js";

import FailureMessage from "./FailureMessage.js";

import IsUnmapped from "./IsUnmapped.js";

import NewLedger from "./NewLedger.js";

import SurfaceOf from "./SurfaceOf.js";

/**
 * Registers one RPC handler per `MainContext` identifier.
 *
 * Every method resolves through `Classify`; non-native kinds record their
 * reason in the ledger. Surfaces named in `DeferToRenderer` are registered as
 * pending actors instead: Cocoon acknowledges the ext-host call and leaves the
 * reply to the renderer's own main-thread service. Returns the ledger for
 * inspection.
 */
export default (
	RPC: any,

	MainContext: any,

	Ledger: Ledger = NewLedger(),

	Relay?: RelayHook,

	Telemetry?: TelemetryHook,

	Classifier: Classifier = Classify,

	DeferToRenderer: ReadonlySet<string> = new Set(),
): Ledger => {
	State.ActiveRelay = Relay;

	for (const [Name, Identifier] of Object.entries(MainContext)) {
		if (DeferToRenderer.has(SurfaceOf(Name))) {
			RPC.set(
				Identifier,

				new Proxy(
					{},

					{
						get(_Target, Property) {
							if (
								Property === "then" ||
								typeof Property !== "string"
							) {
								return undefined;
							}

							return () => new Promise(() => {});
						},
					},
				),
			);

			continue;
		}

		RPC.set(
			Identifier,

			new Proxy(
				{},

				{
					get(_Target, Property) {
						if (
							Property === "then" ||
							typeof Property !== "string"
						) {
							return undefined;
						}

						return (...Arguments: any[]) => {
							const Row = Classifier(Name, Property);

							const Count = (Ledger.Surfaces[Row.Surface] ??= {
								Discard: 0,

								Native: 0,

								Relay: 0,

								Upstream: 0,
							});

							const Key = `${Row.Surface}/${Property}`;

							if (
								Telemetry &&
								Row.Surface ===
									"ExtHostRPC/MainThreadTelemetryShape" &&
								(Property === "$publicLog" ||
									Property === "$publicLog2")
							) {
								try {
									Telemetry(Row.Surface, Property, Arguments);
								} catch {
									/* swallow-policy: justified best-effort telemetry */
								}
							}

							if (Row.Kind === "Native") {
								Count.Native += 1;

								Ledger.Native += 1;

								return NativeHandlers[Key]!(...Arguments);
							}

							if (Row.Kind === "Relay" && Relay) {
								Count.Relay += 1;

								Ledger.Relay += 1;

								const Record = (Failure: any) => {
									if (IsUnmapped(Failure)) {
										Ledger.Reasons[Key] =
											`${ReasonRules.RelayPassthrough}${Key}:${FailureMessage(Failure)}`;

										return undefined;
									}

									Ledger.Reasons[Key] =
										`${ReasonRules.RelayFailed}${Key}:${FailureMessage(Failure)}`;

									throw Failure;
								};

								try {
									const Result = Relay(
										Row.Surface,

										Property,

										Arguments,
									);

									if (
										Result &&
										typeof Result.then === "function"
									) {
										return Result.catch(Record);
									}

									// The RPC protocol always awaits a Promise from a
									// proxy method; normalize a synchronous hook
									// value so callers cannot observe a bare value.
									return Promise.resolve(Result);
								} catch (Failure: any) {
									// A synchronous hook throw follows the same
									// contract as a rejected hook: unmapped
									// failures record passthrough and resolve
									// `undefined`, other failures reject. Never
									// return `undefined` synchronously (that made
									// `await expect(call()).resolves` fail) and
									// never throw synchronously out of a proxy.
									return Promise.resolve().then(() =>
										Record(Failure),
									);
								}
							}

							if (Row.Kind === "Relay") {
								Count.Relay += 1;

								Ledger.Relay += 1;
							} else if (Row.Kind === "Upstream") {
								Count.Upstream += 1;

								Ledger.Upstream += 1;
							} else {
								Count.Discard += 1;

								Ledger.Discard += 1;
							}

							Ledger.Reasons[Key] = Row.Reason;

							return Promise.resolve(undefined);
						};
					},
				},
			),
		);
	}

	return Ledger;
};

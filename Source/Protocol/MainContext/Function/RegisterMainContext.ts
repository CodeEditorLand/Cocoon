/**
 * # Cocoon/Source/Protocol/MainContext/Function/RegisterMainContext.ts: registers one RPC handler per identifier.
 *
 * @module Protocol/MainContext/Function/RegisterMainContext
 */

import { ErrorCode } from "@codeeditorland/common/Target/Function/ErrorTaxonomy/Constants.js";

import AwaitRendererReply from "../../Reply/Function/AwaitRendererReply.js";

import CreateReplyError from "../../Reply/Function/CreateReplyError.js";

import CreateNoRendererError from "../../Reply/Function/CreateNoRendererError.js";

import CurrentExtHostRequest from "../../Reply/Function/CurrentExtHostRequest.js";

import IsRendererRelayAvailable from "../../Reply/Function/IsRendererRelayAvailable.js";

import RegisterExtHostShape from "../../Reply/Function/RegisterExtHostShape.js";

import ResolveReplyRoute from "../../Reply/Function/ResolveSurfaceReplyRoute.js";

import ResolveReplyDisposition from "../../Reply/Function/ResolveReplyDisposition.js";

import ResolveCommandRoutePolicy from "../../../Command/Function/ResolveCommandRoutePolicy.js";

import ReplyState from "../../Reply/Value/ReplyState.js";

import type Ledger from "../Interface/Ledger.js";

import type Classifier from "../Type/Classifier.js";

import type RelayHook from "../Type/RelayHook.js";

import type TelemetryHook from "../Type/TelemetryHook.js";

import NativeHandlers from "../Value/NativeHandlers.js";

import ReasonRules from "../Value/ReasonRules.js";

import State from "../Value/State.js";

import Classify from "./Classify.js";

import FailureMessage from "./FailureMessage.js";

import IsUnmapped from "./IsUnmapped.js";

import NewLedger from "./NewLedger.js";

/**
 * Registers one RPC handler per `MainContext` identifier.
 *
 * Every method resolves through `Classify`; non-native kinds record their
 * reason in the ledger. Methods whose generated reply route is
 * `StockReply: "AwaitRenderer"` register one pending renderer-reply wait
 * through the shared reply-routing owner when a renderer relay sink is
 * attached: Cocoon acknowledges the ext-host call, leaves the reply to the
 * renderer's own main-thread service, and settles once from the renderer
 * reply, timeout, cancellation or session change. An awaited row without an
 * ext-host request context rejects with a typed `MissingRequestContext` error
 * instead of hanging. No per-surface deferral override exists; the generated
 * `StockReply` field is the only decision. Returns the ledger for inspection.
 * Stock-owned rows that the stock renderer can answer
 * (`ResolveReplyDisposition` -> `Answer`) resolve immediately at this source
 * handler without invoking the optional `Relay` hook; Mountain-owned rows
 * (`ForwardMountain`) invoke the hook with the already-resolved generated
 * ownership route. An `AwaitRenderer` row without a renderer relay sink is
 * refused with a typed `NoRendererSink` error instead of being forwarded to
 * Mountain, which unconditionally refuses `MountainForward=false` MainThread
 * rows; generated `ReplyPolicy="RefuseNoRenderer"` rows and routes marked by a
 * generated route/preset no-sink policy row (`Family=NoRendererSink`) follow
 * the same typed refusal path through `ResolveCommandRoutePolicy`.
 */
export default (
	RPC: any,

	MainContext: any,

	Ledger: Ledger = NewLedger(),

	Relay?: RelayHook,

	Telemetry?: TelemetryHook,

	Classifier: Classifier = Classify,

	ObserveAwait?: (
		Surface: string,

		Method: string,

		Pending: Promise<unknown>,
	) => Promise<unknown>,
): Ledger => {
	State.ActiveRelay = Relay;

	RegisterExtHostShape(MainContext);

	for (const [Name, Identifier] of Object.entries(MainContext)) {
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
								Deferred: 0,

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

							const Route = ResolveReplyRoute(
								Row.Surface,

								Property,
							);

							const Context = CurrentExtHostRequest();

							const Disposition = ResolveReplyDisposition(Route);

							const AwaitRenderer =
								Route.Body.StockReply === "AwaitRenderer" &&
								Disposition === "Answer" &&
								IsRendererRelayAvailable();

							if (AwaitRenderer && Context) {
								Count.Deferred += 1;

								Ledger.Deferred += 1;

								Ledger.Reasons[Key] =
									Row.Reason || Route.Body.Reason;

								const Pending = AwaitRendererReply(
									Context,

									Row.Surface,

									Property,

									Route,

									Arguments,
								);

								return ObserveAwait
									? ObserveAwait(
											Row.Surface,

											Property,

											Pending,
										)
									: Pending;
							}

							if (Row.Kind === "Native") {
								Count.Native += 1;

								Ledger.Native += 1;

								return NativeHandlers[Key]!(...Arguments);
							}

							if (AwaitRenderer && !Context) {
								return Promise.reject(
									CreateReplyError(
										ErrorCode.Unavailable,

										`Cocoon:ReplyRouting:MissingRequestContext:${Row.Surface}/${Property}`,

										{
											Method: Property,

											Surface: Row.Surface,
										},

										"Unavailable",
									),
								);
							}

							if (Row.Kind === "Relay") {
								Count.Relay += 1;

								Ledger.Relay += 1;

								// Ownership-aware routing at the source: the
								// generated contract gives stock-owned calls to
								// the stock renderer through the raw relay, so
								// they never enter the Mountain Relay transport
								// (or its translation/Sky fallback) at all.
								if (Disposition === "RefuseNoRenderer") {
									const Policy = ResolveCommandRoutePolicy(
										Row.Surface,

										Property,

										Route,
									);

									ReplyState.Ownership.NoRendererRefusals +=
										1;

									Ledger.Reasons[Key] =
										Policy.Body.Reason;

									return Promise.reject(
										CreateNoRendererError(
											Row.Surface,

											Property,

											Policy.Body,
										),
									);
								}

								if (Disposition === "Answer") {
									if (!Relay) Ledger.Reasons[Key] = Row.Reason;

									return Promise.resolve(undefined);
								}

								if (Relay) {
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

											Route,
										);

										if (
											Result &&
											typeof Result.then === "function"
										) {
											return Result.catch(Record);
										}

										// The RPC protocol always awaits a
										// Promise from a proxy method; normalize
										// a synchronous hook value so callers
										// cannot observe a bare value.
										return Promise.resolve(Result);
									} catch (Failure: any) {
										// A synchronous hook throw follows the
										// same contract as a rejected hook:
										// unmapped failures record passthrough
										// and resolve `undefined`, other
										// failures reject. Never return
										// `undefined` synchronously (that made
										// `await expect(call()).resolves` fail)
										// and never throw synchronously out of a
										// proxy.
										return Promise.resolve().then(() =>
											Record(Failure),
										);
									}
								}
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

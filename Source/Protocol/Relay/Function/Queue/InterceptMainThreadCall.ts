/**
 * # Cocoon/Source/Protocol/Relay/Function/Queue/InterceptMainThreadCall.ts: records provider registrations/testing events and answers quick-input calls locally.
 *
 * @module Protocol/Relay/Function/Queue/InterceptMainThreadCall
 */

import type LocalCallResult from "../../Interface/LocalCallResult.js";

import State from "../../Value/State.js";

import PushEvent from "../Capture/PushEvent.js";

import BareMethod from "../Method/BareMethod.js";

import NormalizeShape from "../Method/NormalizeShape.js";

import CreatePendingPromise from "./CreatePendingPromise.js";

import ResolveQuickInputInput from "./ResolveQuickInputInput.js";

import ResolveQuickInputShow from "./ResolveQuickInputShow.js";

/**
 * Record provider registrations/testing events and answer quick-input calls
 * locally. Returns `undefined` when the call should be forwarded to Mountain.
 */
export default (
	Surface: string,

	Method: string,

	Arguments: any[],
): LocalCallResult | undefined => {

	const Shape = NormalizeShape(Surface);

	const Name = BareMethod(Method);

	const Args = Array.isArray(Arguments) ? Arguments : [];

	if (Shape === "MainThreadDecorations") {
		if (Name === "registerDecorationProvider") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) {
				State.DecorationProviders.set(Handle, String(Args[1] ?? ""));
			}
		} else if (Name === "unregisterDecorationProvider") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) {
				State.DecorationProviders.delete(Handle);
			}
		}

		return undefined;
	}

	if (Shape === "MainThreadUrls") {
		if (Name === "registerUriHandler") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) {
				const Extension = Args[1];

				State.URIHandlers.set(Handle, {
					DisplayName: String(Args[2] ?? ""),

					ExtensionID: String(
						Extension?.value ?? Extension?.Value ?? Extension ?? "",
					),
				});
			}
		} else if (Name === "unregisterUriHandler") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) State.URIHandlers.delete(Handle);
		}

		return undefined;
	}

	if (Shape === "MainThreadTask") {
		if (Name === "registerTaskProvider") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) {
				State.TaskProviders.set(Handle, String(Args[1] ?? ""));
			}
		} else if (Name === "unregisterTaskProvider") {
			const Handle = Number(Args[0]);

			if (Number.isFinite(Handle)) State.TaskProviders.delete(Handle);
		}

		return undefined;
	}

	if (Shape === "MainThreadTesting") {
		if (Name === "registerTestController") {
			PushEvent(State.TestEvents, State.TestEventWaiters, {
				capabilities: typeof Args[2] === "number" ? Args[2] : 0,

				controllerID: String(Args[0] ?? ""),

				kind: "controller",

				label: String(Args[1] ?? ""),
			});
		} else if (Name === "updateController") {
			PushEvent(State.TestEvents, State.TestEventWaiters, {
				controllerID: String(Args[0] ?? ""),

				kind: "controller-updated",

				patch: Args[1] && typeof Args[1] === "object" ? Args[1] : {},
			});
		} else if (Name === "unregisterTestController") {
			PushEvent(State.TestEvents, State.TestEventWaiters, {
				controllerID: String(Args[0] ?? ""),

				kind: "unregister-controller",
			});
		} else if (Name === "publishDiff") {
			PushEvent(State.TestEvents, State.TestEventWaiters, {
				controllerID: String(Args[0] ?? ""),

				diff: Array.isArray(Args[1]) ? Args[1] : [],

				kind: "diff",
			});
		} else if (Name === "publishTestRunProfile") {
			PushEvent(State.TestEvents, State.TestEventWaiters, {
				kind: "profile",

				profile: Args[0] ?? {},
			});
		} else if (Name === "removeTestProfile") {
			PushEvent(State.TestEvents, State.TestEventWaiters, {
				controllerID: String(Args[0] ?? ""),

				kind: "remove-profile",

				profileID: Args[1],
			});
		} else if (Name === "updateTestRunConfig") {
			PushEvent(State.TestEvents, State.TestEventWaiters, {
				controllerID: String(Args[0] ?? ""),

				kind: "update-profile",

				profileID: Args[1],

				update: Args[2] ?? {},
			});
		}

		return undefined;
	}

	if (Shape === "MainThreadQuickOpen") {
		switch (Name) {
			case "show": {
				const Instance = Number(Args[0]);

				if (!Number.isFinite(Instance)) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error("Relay:QuickInput:InvalidInstance:show"),
						),
					};
				}

				if (!Args[1] || typeof Args[1] !== "object") {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error("Relay:QuickInput:MissingOptions:show"),
						),
					};
				}

				const Promise_ = CreatePendingPromise(
					State.QuickInputShowPending,

					Instance,
				);

				// Honor the ext-host cancellation token: a cancelled `$show`
				// resolves as dismissed instead of waiting for the 120 s timeout.
				const ShowToken = Args[2];

				if (
					ShowToken &&
					typeof ShowToken.onCancellationRequested === "function"
				) {
					try {
						ShowToken.onCancellationRequested(() => {
							ResolveQuickInputShow(Instance, undefined);
						});
					} catch {}
				}

				PushEvent(State.QuickInputEvents, State.QuickInputWaiters, {
					instance: Instance,

					kind: "show",

					options: Args[1] ?? {},
				});

				return { Handled: true, Value: Promise_ };
			}

			case "setItems": {
				const Instance = Number(Args[0]);

				if (!Number.isFinite(Instance)) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error(
								"Relay:QuickInput:InvalidInstance:setItems",
							),
						),
					};
				}

				if (!Array.isArray(Args[1])) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error("Relay:QuickInput:InvalidItems:setItems"),
						),
					};
				}

				PushEvent(State.QuickInputEvents, State.QuickInputWaiters, {
					instance: Instance,

					items: Args[1],

					kind: "items",
				});

				return { Handled: true, Value: Promise.resolve(undefined) };
			}

			case "setError": {
				const Instance = Number(Args[0]);

				if (!Number.isFinite(Instance)) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error(
								"Relay:QuickInput:InvalidInstance:setError",
							),
						),
					};
				}

				if (Args[1] === undefined || Args[1] === null) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error("Relay:QuickInput:MissingError:setError"),
						),
					};
				}

				PushEvent(State.QuickInputEvents, State.QuickInputWaiters, {
					error:
						Args[1] instanceof Error
							? Args[1].message
							: String(Args[1]),

					instance: Instance,

					kind: "error",
				});

				return { Handled: true, Value: Promise.resolve(undefined) };
			}

			case "input": {
				State.QuickInputInputID += 1;

				const RequestID = State.QuickInputInputID;

				const Promise_ = CreatePendingPromise(
					State.QuickInputInputPending,

					RequestID,
				);

				// Honor the ext-host cancellation token for `$input` as well.
				const InputToken = Args[2];

				if (
					InputToken &&
					typeof InputToken.onCancellationRequested === "function"
				) {
					try {
						InputToken.onCancellationRequested(() => {
							ResolveQuickInputInput(RequestID, undefined);
						});
					} catch {}
				}

				PushEvent(State.QuickInputEvents, State.QuickInputWaiters, {
					kind: "input",

					options: Args[0] ?? {},

					requestID: RequestID,

					validateInput: Boolean(Args[1]),
				});

				return { Handled: true, Value: Promise_ };
			}

			case "createOrUpdate": {
				if (!Args[0] || typeof Args[0] !== "object") {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error(
								"Relay:QuickInput:MissingParams:createOrUpdate",
							),
						),
					};
				}

				PushEvent(State.QuickInputEvents, State.QuickInputWaiters, {
					kind: "createOrUpdate",

					params: Args[0],
				});

				return { Handled: true, Value: Promise.resolve(undefined) };
			}

			case "dispose": {
				const SessionID = Number(Args[0]);

				if (!Number.isFinite(SessionID)) {
					return {
						Handled: true,

						Value: Promise.reject(
							new Error(
								"Relay:QuickInput:InvalidInstance:dispose",
							),
						),
					};
				}

				PushEvent(State.QuickInputEvents, State.QuickInputWaiters, {
					kind: "dispose",

					sessionID: SessionID,
				});

				return { Handled: true, Value: Promise.resolve(undefined) };
			}

			default:
				return undefined;
		}
	}

	return undefined;
};

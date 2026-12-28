/**
 * # Cocoon/Source/Protocol/Relay/Value/State.ts: mutable Relay state.
 *
 * @module Protocol/Relay/Value/State
 */

import type ShowTextDocumentResolver from "../Type/ShowTextDocumentResolver.js";

/**
 * Mutable module state shared by the Relay leaves.
 *
 * The vanilla extension host talks to its "main thread" through
 * `MainThread*Shape` proxies. In Land those calls reach this Relay hook, and
 * some of them are the only source of workbench state that Mountain does not
 * forward to Sky (provider registrations, quick-input sessions and test
 * controller/diff events). Recording them here lets the reverse routes in
 * `Protocol/Reverse` hand them to the Sky bridge without touching Mountain.
 *
 * Session-scoped: `ResetRelayState` clears every capture and resets `Counter`
 * and `ShowTextDocumentResolver` when a new extension-host protocol session
 * starts or the host closes, so nothing from a dead session is reused.
 */
const State: {

	ShowTextDocumentResolver: ShowTextDocumentResolver | undefined;

	Counter: number;

	DecorationProviders: Map<number, string>;

	URIHandlers: Map<number, { ExtensionID: string; DisplayName: string }>;

	TaskProviders: Map<number, string>;

	QuickInputEvents: any[];

	QuickInputWaiters: Array<() => void>;

	QuickInputShowPending: Map<number, (Value: any) => void>;

	QuickInputInputPending: Map<number, (Value: any) => void>;

	QuickInputInputID: number;

	TestEvents: any[];

	TestEventWaiters: Array<() => void>;

	VSBufferClassPromise: Promise<any> | undefined;
} = {

	Counter: 0,

	DecorationProviders: new Map(),

	QuickInputEvents: [],

	QuickInputInputID: 0,

	QuickInputInputPending: new Map(),

	QuickInputShowPending: new Map(),

	QuickInputWaiters: [],

	ShowTextDocumentResolver: undefined,

	TaskProviders: new Map(),

	TestEventWaiters: [],

	TestEvents: [],

	URIHandlers: new Map(),

	VSBufferClassPromise: undefined,
};

export default State;

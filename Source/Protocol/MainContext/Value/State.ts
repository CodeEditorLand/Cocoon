/**
 * # Cocoon/Source/Protocol/MainContext/Value/State.ts: mutable MainContext boundary state.
 *
 * @module Protocol/MainContext/Value/State
 */

import type RelayHook from "../Type/RelayHook.js";

/** Mutable module state shared by the MainContext leaves. */
const State: {

	ActiveRelay: RelayHook | undefined;

	ExtensionDescriptions: any[] | undefined;
} = {

	ActiveRelay: undefined,

	ExtensionDescriptions: undefined,
};

export default State;

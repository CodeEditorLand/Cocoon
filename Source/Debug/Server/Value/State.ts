/**
 * # Cocoon/Source/Debug/Server/Value/State.ts: mutable Debug server state.
 *
 * @module Cocoon/Debug/Server/Value/State
 */

import type * as HTTP from "node:http";

import type CommandHooks from "../Interface/CommandHooks.js";

/** Mutable module state shared by the Debug server leaves. */
const State: {

	ServerInstance: HTTP.Server | null;

	ReadyPromise: Promise<number> | null;

	ResolveReady: ((Port: number) => void) | null;

	RejectReady: ((Error: Error) => void) | null;

	Hooks: CommandHooks;
} = {

	Hooks: {},

	ReadyPromise: null,

	RejectReady: null,

	ResolveReady: null,

	ServerInstance: null,
};

export default State;

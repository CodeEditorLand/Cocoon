/**
 * # Cocoon/Source/Debug/Server/Function/RegisterHooks.ts: merges Debug server hooks.
 *
 * @module Cocoon/Debug/Server/Function/RegisterHooks
 */

import type CommandHooks from "../Interface/CommandHooks.js";

import State from "../Value/State.js";

/** Late-binding registration. Call after the command service is constructed. */
export default (Next: CommandHooks): void => {

	State.Hooks = { ...State.Hooks, ...Next };
};

/**
 * # Cocoon/Source/Hooks/Debug/Function/Register.ts: registers debug hooks when enabled.
 *
 * @module Hooks/Debug/Function/Register
 */

import RegisterHooks from "../../../Debug/Server/Function/RegisterHooks.js";

import type CommandHooks from "../../../Debug/Server/Interface/CommandHooks.js";

import HooksEnabled from "../../Enabled/Function/HooksEnabled.js";

/** Registers debug hooks when the optional Debug hook is enabled. */
export default (Hooks: CommandHooks): void => {

	if (!HooksEnabled("Debug")) return;

	RegisterHooks(Hooks);
};

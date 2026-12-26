/**
 * # Cocoon/Source/Hooks/DevLog/Function/Log.ts: emits one dev-log line when the hook is enabled.
 *
 * @module Hooks/DevLog/Function/Log
 */

import CocoonDevLog from "../../../Services/Dev/Log/Function/CocoonDevLog.js";

import Enabled from "./Enabled.js";

/** Emits one dev-log line when the optional DevLog hook is enabled. */
export default (Tag: string, Message: string, Detail?: unknown): void => {

	if (!Enabled()) return;

	CocoonDevLog(Tag, Message, Detail);
};

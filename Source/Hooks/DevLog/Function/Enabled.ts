/**
 * # Cocoon/Source/Hooks/DevLog/Function/Enabled.ts: whether the optional DevLog hook is enabled.
 *
 * @module Hooks/DevLog/Function/Enabled
 */

import HooksEnabled from "../../Enabled/Function/HooksEnabled.js";

/** Whether the optional DevLog hook is enabled. */
export default (): boolean => HooksEnabled("DevLog");

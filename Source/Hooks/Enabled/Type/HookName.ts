/**
 * # Cocoon/Source/Hooks/Enabled/Type/HookName.ts: optional hook name.
 *
 * @module Hooks/Enabled/Type/HookName
 */

import HookNames from "../Value/HookNames.js";

/** Optional hook name. */
type TypeHookName = (typeof HookNames)[number];

export type { TypeHookName as default };

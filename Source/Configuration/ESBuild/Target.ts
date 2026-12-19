/**
 * # Cocoon/Source/Configuration/ESBuild/Target.ts: barrel for the ESBuild configs and environment flags.
 *
 * @module Target
 *
 * ## Contract
 *
 * - `Environment` (namespace): the `On`, `Clean`, `Bundle`, `Compile` flags from `Constant/Environment/Constant.ts`.
 * - `BaseConfig`, `TargetConfig`, `CompileConfig`: default exports of `Config/Base/Config.ts`, `Config/Target/Config.ts`, `Config/Compile/Config.ts`.
 * - `default`: `TargetConfig`; `sep`, `posix` re-exported from `node:path`.
 *
 * ## Limits
 *
 * - Nothing at this level: re-export only; each `Config/*` module owns its options and invariants.
 */

import * as Environment from "./Constant/Environment/Constant.js";

export { Environment };

export { default as BaseConfig } from "./Config/Base/Config.js";

export { default as TargetConfig } from "./Config/Target/Config.js";

export { default as CompileConfig } from "./Config/Compile/Config.js";

export { sep, posix } from "node:path";

export { default } from "./Config/Target/Config.js";

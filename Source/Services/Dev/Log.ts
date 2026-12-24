/**
 * # Cocoon/Source/Services/Dev/Log.ts: tag-filtered diagnostic logger gated by `Trace`.
 *
 * @module Services/DevLog
 *
 * ## Contract
 *
 * - `CocoonDevLog(Tag: string, Message: string, Detail?: unknown) -> void`: writes `[DEV:<TAG>] <Message>[ <Detail>]` to `process.stdout` when the tag is enabled.
 * - `Trace` is read once at module load as a comma-separated, lowercased tag set; `all` or `short` enable every tag.
 * - `Detail` MUST render as `Error.message` for errors and `String(Detail)` otherwise; omitted when `undefined`.
 * - Refuses to emit when `Trace` is empty or the tag is not in the set (mechanism: `IsEnabled` early return).
 *
 * ## Limits
 *
 * - Does not write to stderr, buffer, add timestamps, or re-read `Trace` after module load.
 * - Does not guarantee output for unconditional breadcrumbs; callers that must always print use `process.stdout` directly.
 * - Accepts one `Detail` value only; no structured context or level.
 *
 * The implementation lives in `Services/Dev/Log/Function/CocoonDevLog.ts`; this
 * module is the compatibility barrel re-exporting the default and named form.
 */

export { default as CocoonDevLog } from "./Log/Function/CocoonDevLog.js";

export { default } from "./Log/Function/CocoonDevLog.js";

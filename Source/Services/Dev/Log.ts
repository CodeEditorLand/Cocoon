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
 */

const Raw = process.env["Trace"] ?? "";

const ParsedTags = Raw.split(",")
	.map((Segment) => Segment.trim().toLowerCase())
	.filter((Segment) => Segment.length > 0);

const TagSet = new Set(ParsedTags);

const IsShort = TagSet.has("short");

const HasAll = TagSet.has("all");

const IsEnabled = (Tag: string): boolean => {
	if (TagSet.size === 0) return false;

	if (HasAll || IsShort) return true;

	return TagSet.has(Tag.toLowerCase());
};

/**
 * Emit a tagged diagnostic line to stdout. Silent when the tag isn't
 * enabled via `Trace`. Line format matches Mountain's
 * `[DEV:<TAG>]` prefix so grep patterns work across both sources.
 */
export const CocoonDevLog = (
	Tag: string,

	Message: string,

	Detail?: unknown,
): void => {
	if (!IsEnabled(Tag)) return;

	const TagUpper = Tag.toUpperCase();

	// Sixteen call sites pass the caught error as a third argument. The
	// signature only had two, so every one of those lines read
	// "Failed to connect to Mountain:" with no reason attached - a transport
	// failure was indistinguishable from a routine diagnostic.
	const Rendered =
		Detail === undefined
			? ""
			: ` ${Detail instanceof Error ? Detail.message : String(Detail)}`;

	process.stdout.write(`[DEV:${TagUpper}] ${Message}${Rendered}\n`);
};

export default CocoonDevLog;

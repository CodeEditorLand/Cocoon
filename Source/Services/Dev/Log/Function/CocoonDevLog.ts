/**
 * # Cocoon/Source/Services/Dev/Log/Function/CocoonDevLog.ts: tag-filtered diagnostic logger gated by `Trace`.
 *
 * @module Services/DevLog/Function/CocoonDevLog
 *
 * ## Contract
 *
 * - `default(Tag, Message, Detail?) -> void`: writes `[DEV:<TAG>] <Message>[ <Detail>]` to `process.stdout` when the tag is enabled.
 * - `Trace` is read once at module load as a comma-separated, lowercased tag set; `all` or `short` enable every tag.
 * - `Detail` MUST render as `Error.message` for errors and `String(Detail)` otherwise; omitted when `undefined`.
 *
 * ## Limits
 *
 * - Does not write to stderr, buffer, add timestamps, or re-read `Trace` after module load.
 */

import { ReadTrace } from "@codeeditorland/common/Generated/EnvironmentRegistry/Console.js";

const TagSet = new Set(
	(ReadTrace() ?? "")
		.split(",")
		.map((Segment) => Segment.trim().toLowerCase())
		.filter((Segment) => Segment.length > 0),
);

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
export default (
	Tag: string,

	Message: string,

	Detail?: unknown,
): void => {

	if (!IsEnabled(Tag)) return;

	const TagUpper = Tag.toUpperCase();

	// Call sites pass the caught error as a third argument so a transport
	// failure prints its reason instead of a bare message that is
	// indistinguishable from a routine diagnostic.
	const Rendered =
		Detail === undefined
			? ""
			: ` ${Detail instanceof Error ? Detail.message : String(Detail)}`;

	process.stdout.write(`[DEV:${TagUpper}] ${Message}${Rendered}\n`);
};

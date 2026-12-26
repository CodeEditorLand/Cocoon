/**
 * # Cocoon/Source/Protocol/Relay/Function/Method/ViewColumnFromPosition.ts: maps the ext-host 0-based `options.position` to Mountain's view column.
 *
 * @module Protocol/Relay/Function/Method/ViewColumnFromPosition
 */

/**
 * Maps the ext-host 0-based `options.position` (`EditorGroupColumn`) to
 * Mountain's 1-based view column: `>= 0` -> `position + 1`; `-2` (`SIDE_GROUP`
 * / `ViewColumn.Beside`) stays `-2`; `-1` (`ACTIVE_GROUP`) and anything else
 * become `null` (active group).
 */
export default (Position: number): number | null => {

	if (Position >= 0) return Position + 1;

	if (Position === -2) return -2;

	return null;
};

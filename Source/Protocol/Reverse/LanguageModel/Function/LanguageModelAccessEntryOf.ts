/**
 * # Cocoon/Source/Protocol/Reverse/LanguageModel/Function/LanguageModelAccessEntryOf.ts: LanguageModelAccessEntryOf.
 *
 * @module Protocol/Reverse/LanguageModel/Function/LanguageModelAccessEntryOf
 */

import LanguageModelIdentifierOf from "./LanguageModelIdentifierOf.js";

/** Normalizes one `{ from, to, enabled }` access-list entry. */

export default (Entry: any): any => {

	if (!Entry || typeof Entry !== "object") return Entry;

	return {
		...Entry,

		enabled: Entry.enabled ?? Entry.Enabled ?? false,

		from: LanguageModelIdentifierOf(Entry.from ?? Entry.From),

		to: LanguageModelIdentifierOf(Entry.to ?? Entry.To),
	};
};

/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/DecorationResultOf.ts: DecorationResultOf.
 *
 * @module Protocol/Reverse/Language/Function/DecorationResultOf
 */

import DecorationResourcesOf from "./DecorationResourcesOf.js";

/** Unwraps the single or batched `DecorationReply` tuples into `FileDecoration` shapes. */

export default (Result: any, Args?: any[]): any => {

	if (!Result || typeof Result !== "object") return undefined;

	const Unwrap = (Entry: any) =>
		Array.isArray(Entry)

			? {
					badge: Entry[2],

					color: Entry[3],

					propagate: Entry[0],

					tooltip: Entry[1],
				}

			: null;

	const Count = Array.isArray(Args)

		? DecorationResourcesOf(Args, "$provideFileDecoration").length
		: 1;

	if (Count <= 1) {
		const Entry = Result["0"] ?? Result[0];

		return Array.isArray(Entry) ? Unwrap(Entry) : undefined;
	}

	const Out: any[] = [];

	for (let Index = 0; Index < Count; Index += 1) {
		const Entry = Result[String(Index)] ?? Result[Index];

		Out.push(Array.isArray(Entry) ? Unwrap(Entry) : null);
	}

	return Out;
};

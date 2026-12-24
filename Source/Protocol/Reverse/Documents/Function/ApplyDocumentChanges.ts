/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Function/ApplyDocumentChanges.ts: ApplyDocumentChanges.
 *
 * @module Protocol/Reverse/Documents/Function/ApplyDocumentChanges
 */

/** Applies Mountain's 1-based delta changes to a mirrored line array. */

export default (
	Lines: string[],

	Changes: any[],

	Content: any,): string[] => {
	if (typeof Content === "string" && Changes.length === 0) {
		return Content.split(/\r\n|\r|\n/);
	}

	const Next = [...Lines];

	for (const Change of Changes) {
		const Range = Change?.range;

		if (!Range) continue;

		const StartLine = Number(Range.startLineNumber);

		const EndLine = Number(Range.endLineNumber);

		const StartColumn = Number(Range.startColumn);

		const EndColumn = Number(Range.endColumn);

		if (
			!Number.isFinite(StartLine) ||
			!Number.isFinite(EndLine) ||
			!Number.isFinite(StartColumn) ||
			!Number.isFinite(EndColumn) ||
			StartLine < 1 ||
			EndLine < 1 ||
			StartLine > Next.length ||
			EndLine > Next.length
		) {
			continue;
		}

		const Text = typeof Change.text === "string" ? Change.text : "";

		const StartText = Next[StartLine - 1] ?? "";

		const EndText = Next[EndLine - 1] ?? "";

		const Merged =
			StartText.slice(0, Math.max(0, StartColumn - 1)) +
			Text +
			EndText.slice(Math.max(0, EndColumn - 1));

		Next.splice(
			StartLine - 1,

			EndLine - StartLine + 1,

			...Merged.split(/\r\n|\r|\n/),
		);
	}

	return Next;
};

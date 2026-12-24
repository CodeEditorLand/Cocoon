/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Document/Function/NormalizeAddedDocument.ts: NormalizeAddedDocument.
 *
 * @module Protocol/EditorFlow/Normalize/Document/Function/NormalizeAddedDocument
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import NormalizeRequiredUri from "../../Editor/Function/NormalizeRequiredUri.js";

/** Normalizes one `$acceptModelAdded` payload into a vanilla `addedDocuments` entry. */

export default (Raw: any, Method: string): any => {
	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDocument:${Method}`,
		);
	}

	const Uri = NormalizeRequiredUri(
		Raw.uri ?? Raw.resource ?? Raw.uriComponents ?? Raw.URI,

		Method,
	);

	const LinesRaw = Array.isArray(Raw.lines)
		? Raw.lines
		: Array.isArray(Raw.Lines)
			? Raw.Lines
			: undefined;

	const Content =
		typeof Raw.content === "string"
			? Raw.content
			: typeof Raw.Content === "string"
				? Raw.Content
				: undefined;

	const Lines = LinesRaw
		? LinesRaw.map((Each: any) => String(Each ?? ""))
		: Content !== undefined
			? Content.split(/\r\n|\r|\n/)
			: [];

	const VersionRaw = Raw.versionId ?? Raw.version ?? Raw.Version;

	const Version =
		typeof VersionRaw === "number" && Number.isFinite(VersionRaw)
			? VersionRaw
			: 1;

	const LanguageId =
		typeof Raw.languageId === "string"
			? Raw.languageId
			: typeof Raw.languageIdentifier === "string"
				? Raw.languageIdentifier
				: typeof Raw.LanguageIdentifier === "string"
					? Raw.LanguageIdentifier
					: "plaintext";

	const EOL =
		typeof Raw.EOL === "string"
			? Raw.EOL
			: typeof Raw.eol === "string"
				? Raw.eol
				: "\n";

	const Encoding =
		typeof Raw.encoding === "string"
			? Raw.encoding
			: typeof Raw.Encoding === "string"
				? Raw.Encoding
				: "utf8";

	return {
		EOL,

		encoding: Encoding,

		isDirty: Raw.isDirty === true || Raw.IsDirty === true,

		isReadonly:
			Raw.isReadonly === true ||
			Raw.isReadOnly === true ||
			Raw.IsReadOnly === true,

		languageId: LanguageId,

		lines: Lines,

		uri: Uri,

		versionId: Version,
	};
};

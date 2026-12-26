/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/LanguageIDsOf.ts: LanguageIDsOf.
 *
 * @module Protocol/Reverse/Language/Function/LanguageIDsOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

// =========================================================================
// Language registry / syntax highlighting theme, workspace
// will-file-operation and secret-change routes.
//
// Language registry and syntax highlighting:
//   `$acceptLanguageIds` (alias `ExtHostLanguages$acceptLanguageIds`) ->
//   `ExtHostLanguages.$acceptLanguageIds(ids)`. The payload is `{ ids: [...] }`
//   or a bare string array (Mountain's `GetLanguages` registry: the builtin
//   baseline plus every scanned extension's `contributes.languages[].id`); the
//   ext host caches the list for `vscode.languages.getLanguages()`.
//   `$acceptSyntaxHighlightingThemeChanged` (alias
//   `ExtHostLanguages$acceptSyntaxHighlightingThemeChanged`) ->
//   `ExtHostLanguages.$acceptSyntaxHighlightingThemeChanged()`, which fires
//   `vscode.languages.onDidChangeSyntaxHighlighting` (the ext host's method
//   takes no arguments). State machine: LanguageRegistryChanged -> IdsAccepted
//   and ColorThemeChanged -> SyntaxHighlightingThemeChanged.
//
// Workspace will-events:
//   `$onWillRunFileOperation` (request; alias
//   `ExtHostFileSystemEventService$onWillRunFileOperation`) ->
//   `ExtHostFileSystemEventService.$onWillRunFileOperation(operation, files,
//   timeout, CancellationTokenStub)`. `operation` is FileOperation (0 CREATE,
//   1 DELETE, 2 MOVE, 3 COPY); create/delete/copy files are `{ target }`
//   entries and move files are `{ source, target }` entries, built from
//   Mountain's `{ uri }` / `{ oldUri, newUri }` records like the did routes.
//   The ext host awaits every extension participant and answers
//   `{ edit: { edits }, extensionNames }` or `undefined`; Mountain applies the
//   returned text edits before running the real operation and then sends the
//   existing `$acceptDid*Files` notifications unchanged. State machine:
//   OperationStarted -> ParticipantsAwaited -> EditApplied -> OperationRan ->
//   DidNotified.
//
// Secrets:
//   `$onDidChangePassword` (alias `ExtHostSecretState$onDidChangePassword`) ->
//   `ExtHostSecretState.$onDidChangePassword({ extensionId, key })`; the ext
//   host filters by extension id and fires `context.secrets.onDidChange({ key
//   })`. The identity must be a non-empty `extensionId` and a string `key`;
//   anything else answers `Cocoon:Reverse:MissingSecretIdentity`.
//
// Limits:
//   - `$onWillRunFileOperation` forwards text-edit participants only;
//     file-operation edits (`oldResource`/`newResource`) in a participant
//     WorkspaceEdit are dropped because Mountain's `ApplyWorkSpaceEdit`
//     accepts text edits only.
//   - The will request carries Mountain's participant timeout plus transport
//     grace; it has no `CancelOperation` cancellation token.
//   - Language ids are pushed by Mountain on extension scan, install,
//     uninstall and enablement changes; `GetLanguages` stays the source of
//     truth.
// =========================================================================

/** Normalizes the `$acceptLanguageIds` payload into the vanilla string list. */

export default (Payload: any, Method: string): string[] => {

	const Raw = Array.isArray(Payload)

		? Payload
		: (Payload?.ids ?? Payload?.languageIds ?? Payload?.value);

	if (!Array.isArray(Raw)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingLanguageIds:${Method}`,
		);
	}

	return Raw.filter((Each: any): Each is string => typeof Each === "string");
};

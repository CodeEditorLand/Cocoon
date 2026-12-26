/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthArgumentOf.ts: CommentsLfAuthArgumentOf.
 *
 * @module Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthArgumentOf
 */

// =========================================================================
// Comments reverse callbacks, auth session/dynamic-provider
// callbacks and notebook search/execution callbacks
//
// Contract:
// - Comments (compiled `extHostComments.js`): `$provideCommentingRanges`,
//   `$createCommentThreadTemplate`, `$updateCommentThreadTemplate`,
//   `$deleteCommentThread`, `$setActiveComment` and `$toggleReaction` call
//   `ExtHostComments.$<method>`. Handles are numeric (numeric strings are
//   coerced); URIs are normalized with `NormalizeURI`; ranges, comment info,
//   comments and reactions are forwarded as received. The canonical keys are
//   `ExtHostComments$<method>` (Mountain sender spelling), with bare
//   `$<method>` (workbench `mainThreadComments.js` caller spelling) and
//   `comments.<method>` (Sky) aliases.
//   `$deleteCommentThread` is the only notification; the other five are
//   requests (matching the compiled ext-host methods' async shapes).
//   `$revealCommentThread`/`$hideCommentThread` are `MainThreadComments`
//   methods called by the extension host (Mountain's `MainThreadServices`
//   handles them), not `ExtHostComments` callbacks; `$acceptCommentThreads`
//   has no compiled ext-host method. Both stay unmapped.
// - Authentication: `$getSessions`, `$createSession`, `$removeSession`,
//   `$getSessionsFromChallenges`, `$createSessionFromChallenges`,
//   `$registerDynamicAuthProvider` and `$registerXaaAuthProvider` call the
//   matching `ExtHostAuthentication` methods with the workbench
//   `mainThreadAuthentication.js` argument order. Every route accepts a
//   positional array or a named object and has an
//   `ExtHostAuthentication$<method>` alias plus a bare `$<method>` alias.
// - Notebook: `ExtHostNotebook$searchInNotebooks`,
//   `ExtHostNotebookKernels$executeCells` and
//   `ExtHostNotebookKernels$cancelCells` call the compiled ext-host methods
//   (`notebook.searchInNotebooks` is a Sky alias). No
//   `$provideNotebookDocumentBackups` method exists in the compiled ext host,
//   so no route is added for it.
// State machine: CommentControllerRegistered -> CallbackRequested -> Reply;
// AuthProviderRegistered -> SessionRequested -> SessionStored/Removed;
// NotebookOpened -> SearchRequested -> ResultsReturned;
// CellExecutionRequested -> Execute/Cancel.
// =========================================================================

/** Reads a positional or named argument for one comments/LF/auth route. */

export default (
	Payload: any,

	Index: number,

	Key: string,
): any => {

	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
};

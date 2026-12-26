/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/State/WorkbenchCallbackAliases.ts: WorkbenchCallbackAliases.
 *
 * @module Protocol/Reverse/Workbench/State/WorkbenchCallbackAliases
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import WorkbenchCallbackNotificationRoutes from "../Route/WorkbenchCallbackNotificationRoutes.js";

import WorkbenchCallbackRequestRoutes from "../Route/WorkbenchCallbackRequestRoutes.js";

// Workbench `mainThread*.js` caller spellings, Sky aliases and bare `$` names.

const WorkbenchCallbackAliases: Array<
	[Record<string, ReverseRoute>, string, string]
> = [
	[
		WorkbenchCallbackNotificationRoutes,

		"$changeCheckboxState",

		"ExtHostTreeViews$changeCheckboxState",
	],

	[
		WorkbenchCallbackNotificationRoutes,

		"$acceptSourceControlDiffInformation",

		"ExtHostQuickDiff$acceptSourceControlDiffInformation",
	],

	[
		WorkbenchCallbackNotificationRoutes,

		"quickDiff.acceptSourceControlDiffInformation",

		"ExtHostQuickDiff$acceptSourceControlDiffInformation",
	],

	[
		WorkbenchCallbackNotificationRoutes,

		"$onDidReceiveData",

		"ExtHostDataChannels$onDidReceiveData",
	],

	[
		WorkbenchCallbackNotificationRoutes,

		"dataChannels.onDidReceiveData",

		"ExtHostDataChannels$onDidReceiveData",
	],

	[
		WorkbenchCallbackNotificationRoutes,

		"$acceptLinkPresentationRules",

		"ExtHostDataChannels$acceptLinkPresentationRules",
	],

	[
		WorkbenchCallbackNotificationRoutes,

		"$acceptLinkPresentation",

		"ExtHostDataChannels$acceptLinkPresentation",
	],

	[
		WorkbenchCallbackNotificationRoutes,

		"$disposeLinkPresentationWatcher",

		"ExtHostDataChannels$disposeLinkPresentationWatcher",
	],

	[
		WorkbenchCallbackNotificationRoutes,

		"$disposeCustomTextEditorNavigation",

		"ExtHostCustomEditors$disposeCustomTextEditorNavigation",
	],

	[
		WorkbenchCallbackNotificationRoutes,

		"$releaseCustomTextEditorViewState",

		"ExtHostCustomEditors$releaseCustomTextEditorViewState",
	],

	[
		WorkbenchCallbackNotificationRoutes,

		"$setWordDefinitions",

		"ExtHostLanguageFeatures$setWordDefinitions",
	],

	[
		WorkbenchCallbackNotificationRoutes,

		"$acceptInlineCompletionsUnificationState",

		"ExtHostLanguageFeatures$acceptInlineCompletionsUnificationState",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"$hasResolve",

		"ExtHostTreeViews$hasResolve",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"$updateCommentThread",

		"ExtHostComments$updateCommentThread",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"comments.updateCommentThread",

		"ExtHostComments$updateCommentThread",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"$createLinkPresentationWatcher",

		"ExtHostDataChannels$createLinkPresentationWatcher",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"$readProfile",

		"ExtHostProfileContentHandlers$readProfile",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"profileContent.readProfile",

		"ExtHostProfileContentHandlers$readProfile",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"$saveProfile",

		"ExtHostProfileContentHandlers$saveProfile",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"profileContent.saveProfile",

		"ExtHostProfileContentHandlers$saveProfile",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"$resolveCustomTextEditorNavigation",

		"ExtHostCustomEditors$resolveCustomTextEditorNavigation",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"$revealCustomTextEditorRange",

		"ExtHostCustomEditors$revealCustomTextEditorRange",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"$captureCustomTextEditorViewState",

		"ExtHostCustomEditors$captureCustomTextEditorViewState",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"$restoreCustomTextEditorViewState",

		"ExtHostCustomEditors$restoreCustomTextEditorViewState",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"$revealCustomEditorOutlineSymbol",

		"ExtHostCustomEditors$revealCustomEditorOutlineSymbol",
	],

	[
		WorkbenchCallbackRequestRoutes,

		"$supportsAutomaticNewSymbolNamesTriggerKind",

		"ExtHostLanguageFeatures$supportsAutomaticNewSymbolNamesTriggerKind",
	],
];

for (const [Table, Alias, Canonical] of WorkbenchCallbackAliases) {

	const Route = Table[Canonical];

	if (Route) Table[Alias] = Route;
}

export default WorkbenchCallbackAliases;

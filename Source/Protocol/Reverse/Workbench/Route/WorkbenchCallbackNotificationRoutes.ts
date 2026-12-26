/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Route/WorkbenchCallbackNotificationRoutes.ts: WorkbenchCallbackNotificationRoutes.
 *
 * @module Protocol/Reverse/Workbench/Route/WorkbenchCallbackNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import LfSetWordDefinitionsRoute from "../../Language/Feature/Function/LfSetWordDefinitionsRoute.js";

import LfUnificationStateRoute from "../../Language/Feature/Function/LfUnificationStateRoute.js";

import CustomEditorNavigationDisposeRoute from "../CustomEditor/Function/CustomEditorNavigationDisposeRoute.js";

import CustomEditorReleaseViewStateRoute from "../CustomEditor/Function/CustomEditorReleaseViewStateRoute.js";

import LinkPresentationAcceptRoute from "../Link/Function/LinkPresentationAcceptRoute.js";

import LinkPresentationDisposeWatcherRoute from "../Link/Function/LinkPresentationDisposeWatcherRoute.js";

import LinkPresentationRulesRoute from "../Link/Function/LinkPresentationRulesRoute.js";

import DataChannelReceiveRoute from "./Function/DataChannelReceiveRoute.js";

import QuickDiffDiffInformationRoute from "./Function/QuickDiffDiffInformationRoute.js";

import TreeViewCheckboxRoute from "./Function/TreeViewCheckboxRoute.js";

/** Workbench callback notification routes. */

const WorkbenchCallbackNotificationRoutes: Record<string, ReverseRoute> = {

	"$treeView:checkboxChanged": TreeViewCheckboxRoute(),

	ExtHostCustomEditors$disposeCustomTextEditorNavigation:
		CustomEditorNavigationDisposeRoute(),

	ExtHostCustomEditors$releaseCustomTextEditorViewState:
		CustomEditorReleaseViewStateRoute(),

	ExtHostDataChannels$acceptLinkPresentation: LinkPresentationAcceptRoute(),

	ExtHostDataChannels$acceptLinkPresentationRules:
		LinkPresentationRulesRoute(),

	ExtHostDataChannels$disposeLinkPresentationWatcher:
		LinkPresentationDisposeWatcherRoute(),

	ExtHostDataChannels$onDidReceiveData: DataChannelReceiveRoute(),

	ExtHostLanguageFeatures$acceptInlineCompletionsUnificationState:
		LfUnificationStateRoute(),

	ExtHostLanguageFeatures$setWordDefinitions: LfSetWordDefinitionsRoute(),

	ExtHostQuickDiff$acceptSourceControlDiffInformation:
		QuickDiffDiffInformationRoute(),

	ExtHostTreeViews$changeCheckboxState: TreeViewCheckboxRoute(),
};

export default WorkbenchCallbackNotificationRoutes;

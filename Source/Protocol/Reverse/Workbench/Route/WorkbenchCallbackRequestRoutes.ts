/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Route/WorkbenchCallbackRequestRoutes.ts: WorkbenchCallbackRequestRoutes.
 *
 * @module Protocol/Reverse/Workbench/Route/WorkbenchCallbackRequestRoutes
 */

import CommentUpdateRoute from "../../Comments/Comment/Function/CommentUpdateRoute.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import LfSupportsTriggerKindRoute from "../../Language/Feature/Function/LfSupportsTriggerKindRoute.js";

import CustomEditorCaptureViewStateRoute from "../CustomEditor/Function/CustomEditorCaptureViewStateRoute.js";

import CustomEditorNavigationRoute from "../CustomEditor/Function/CustomEditorNavigationRoute.js";

import CustomEditorRestoreViewStateRoute from "../CustomEditor/Function/CustomEditorRestoreViewStateRoute.js";

import CustomEditorRevealOutlineSymbolRoute from "../CustomEditor/Function/CustomEditorRevealOutlineSymbolRoute.js";

import CustomEditorRevealRangeRoute from "../CustomEditor/Function/CustomEditorRevealRangeRoute.js";

import LinkPresentationCreateWatcherRoute from "../Link/Function/LinkPresentationCreateWatcherRoute.js";

import ProfileReadRoute from "./Function/ProfileReadRoute.js";

import ProfileSaveRoute from "./Function/ProfileSaveRoute.js";

import TreeViewHasResolveRoute from "./Function/TreeViewHasResolveRoute.js";

/** Workbench callback request routes. */

const WorkbenchCallbackRequestRoutes: Record<string, ReverseRoute> = {

	ExtHostComments$updateCommentThread: CommentUpdateRoute(),

	ExtHostCustomEditors$captureCustomTextEditorViewState:
		CustomEditorCaptureViewStateRoute(),

	ExtHostCustomEditors$resolveCustomTextEditorNavigation:
		CustomEditorNavigationRoute(),

	ExtHostCustomEditors$restoreCustomTextEditorViewState:
		CustomEditorRestoreViewStateRoute(),

	ExtHostCustomEditors$revealCustomEditorOutlineSymbol:
		CustomEditorRevealOutlineSymbolRoute(),

	ExtHostCustomEditors$revealCustomTextEditorRange:
		CustomEditorRevealRangeRoute(),

	ExtHostDataChannels$createLinkPresentationWatcher:
		LinkPresentationCreateWatcherRoute(),

	ExtHostLanguageFeatures$supportsAutomaticNewSymbolNamesTriggerKind:
		LfSupportsTriggerKindRoute(),

	ExtHostProfileContentHandlers$readProfile: ProfileReadRoute(),

	ExtHostProfileContentHandlers$saveProfile: ProfileSaveRoute(),

	ExtHostTreeViews$hasResolve: TreeViewHasResolveRoute(),
};

export default WorkbenchCallbackRequestRoutes;

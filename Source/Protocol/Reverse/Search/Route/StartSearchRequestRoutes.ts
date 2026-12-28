/**
 * # Cocoon/Source/Protocol/Reverse/Search/Route/StartSearchRequestRoutes.ts: StartSearchRequestRoutes.
 *
 * @module Protocol/Reverse/Search/Route/StartSearchRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import StartSearchRoute from "../Function/StartSearchRoute.js";

/** AI settings-search request routes. */

const StartSearchRequestRoutes: Record<string, ReverseRoute> = {

	$startSearch: StartSearchRoute(),

	ExtHostAiSettingsSearch$startSearch: StartSearchRoute(),
};

export default StartSearchRequestRoutes;

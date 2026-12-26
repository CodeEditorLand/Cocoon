/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/TestingNotificationRoutes.ts: TestingNotificationRoutes.
 *
 * @module Protocol/Reverse/Testing/Route/TestingNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import TestingAcceptDiffRoute from "./Function/TestingAcceptDiffRoute.js";

import TestingCancelRunRoute from "./Function/TestingCancelRunRoute.js";

import TestingDisposeFollowupsRoute from "./Function/TestingDisposeFollowupsRoute.js";

import TestingDisposeRunRoute from "./Function/TestingDisposeRunRoute.js";

import TestingPublishResultsRoute from "./Function/TestingPublishResultsRoute.js";

import TestingSetDefaultRunProfilesRoute from "./Function/TestingSetDefaultRunProfilesRoute.js";

/** Testing callback notification routes. */

const TestingNotificationRoutes: Record<string, ReverseRoute> = {

	ExtHostTesting$acceptDiff: TestingAcceptDiffRoute(),

	ExtHostTesting$cancelExtensionTestRun: TestingCancelRunRoute(),

	ExtHostTesting$disposeRun: TestingDisposeRunRoute(),

	ExtHostTesting$disposeTestFollowups: TestingDisposeFollowupsRoute(),

	ExtHostTesting$publishTestResults: TestingPublishResultsRoute(),

	ExtHostTesting$setDefaultRunProfiles: TestingSetDefaultRunProfilesRoute(),

	"test.acceptDiff": TestingAcceptDiffRoute(),

	"test.cancelExtensionTestRun": TestingCancelRunRoute(),

	"test.disposeRun": TestingDisposeRunRoute(),

	"test.disposeTestFollowups": TestingDisposeFollowupsRoute(),

	"test.publishTestResults": TestingPublishResultsRoute(),

	"test.setDefaultRunProfiles": TestingSetDefaultRunProfilesRoute(),
};

export default TestingNotificationRoutes;

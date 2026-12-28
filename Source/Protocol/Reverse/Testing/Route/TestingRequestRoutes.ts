/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/TestingRequestRoutes.ts: TestingRequestRoutes.
 *
 * @module Protocol/Reverse/Testing/Route/TestingRequestRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import TestingExecuteFollowupRoute from "./Function/TestingExecuteFollowupRoute.js";

import TestingGetTestsRelatedToCodeRoute from "./Function/TestingGetTestsRelatedToCodeRoute.js";

import TestingProvideFollowupsRoute from "./Function/TestingProvideFollowupsRoute.js";

/** Testing request routes (followup pulls and related tests). */

const TestingRequestRoutes: Record<string, ReverseRoute> = {

	ExtHostTesting$executeTestFollowup: TestingExecuteFollowupRoute(),

	ExtHostTesting$getTestsRelatedToCode: TestingGetTestsRelatedToCodeRoute(),

	ExtHostTesting$provideTestFollowups: TestingProvideFollowupsRoute(),

	"test.executeTestFollowup": TestingExecuteFollowupRoute(),

	"test.getTestsRelatedToCode": TestingGetTestsRelatedToCodeRoute(),

	"test.provideTestFollowups": TestingProvideFollowupsRoute(),
};

export default TestingRequestRoutes;

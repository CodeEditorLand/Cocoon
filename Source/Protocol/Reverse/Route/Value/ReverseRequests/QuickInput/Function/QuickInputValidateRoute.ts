/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/QuickInput/Function/QuickInputValidateRoute.ts: QuickInputValidateRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/QuickInput/Function/QuickInputValidateRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import CallRoute from "../../../../../Core/Dispatch/Function/CallRoute.js";
import QuickInputValueOf from "../../../../../QuickInput/Function/QuickInputValueOf.js";

/** Builds the `quickInput.validate` reverse request route. */

export default (): ReverseRoute => {
	return CallRoute(
		"Request",

		"ExtHostQuickOpen",

		"$validateInput",

		(Payload: any, State: ReverseState) => {
			State.QuickInput.Validations += 1;

			return [QuickInputValueOf(Payload)];
		},
	);
};

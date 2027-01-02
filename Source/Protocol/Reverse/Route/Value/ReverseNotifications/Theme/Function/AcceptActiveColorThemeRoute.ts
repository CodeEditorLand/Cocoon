/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Theme/Function/AcceptActiveColorThemeRoute.ts: AcceptActiveColorThemeRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Theme/Function/AcceptActiveColorThemeRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `$acceptActiveColorTheme` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onColorThemeChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Kind = typeof Payload?.kind === "number" ? Payload.kind : 0;

			const Type =
				Kind === 1
					? "light"
					: Kind === 3
						? "hcDark"
						: Kind === 4
							? "hcLight"
							: "dark";

			await ProxyOf(State, "ExtHostTheming").$onColorThemeChange(Type);

			return undefined;
		},

		Shape: "ExtHostTheming",
	};
};

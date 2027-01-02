/**
 * # Cocoon/Test/Reverse/Function/FakeRPC.ts: records shape-tagged calls and returns fake ExtHostContext proxies for the Reverse bridge tests.
 *
 * @module Test/Reverse/Function/FakeRPC
 */

import type Call from "../Interface/Call.js";

import ExtHostContext from "../Value/ExtHostContext.js";

/** Record shape-tagged proxy calls and look up a fake ExtHostContext proxy. */
export default (): { Calls: Call[]; getProxy(Identifier: any): any } => {
	const Calls: Call[] = [];

	const Proxies = new Map<string, any>();

	for (const [Shape, Identifier] of Object.entries(ExtHostContext)) {
		Proxies.set(
			Identifier.sid,

			new Proxy(
				{},

				{
					get: (Target: any, Name: string | symbol) => {
						if (
							typeof Name !== "string" ||
							Name.charCodeAt(0) !== 36
						) {
							return Target[Name];
						}

						return async (...Args: any[]) => {
							Calls.push({ Args, Method: Name, Shape });

							return undefined;
						};
					},
				},
			),
		);
	}

	return {
		Calls,

		getProxy: (Identifier: any) => Proxies.get(Identifier.sid),
	};
};

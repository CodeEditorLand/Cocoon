/**
 * # Cocoon/Test/Protocol/ReverseAdapters.test.ts: generated typed reverse route adapters.
 *
 * @module Test/Protocol/ReverseAdapters
 *
 * ## Contract
 *
 * - `ReverseAdapters`: the generated typed adapter projection carries the
 *   parameter names decoded from the Rest protocol method signatures for every
 *   migrated pass-through route.
 * - `ReverseRequests`: the migrated LowFrequency task routes are served by the
 *   generated adapters in the live reverse request table with the same
 *   metadata as the generated manifest rows.
 * - `Run`: positional payload arrays bind by index, named payload objects bind
 *   by parameter name, and absent optional arguments stay `undefined`.
 *
 * ## Limits
 *
 * - Static test: the proxy is an in-memory double, not a running extension
 *   host.
 */

import { describe, expect, it } from "vitest";

import { ReverseAdapters } from "../../Source/Protocol/Generated/ReverseAdapters.js";

import { ReverseRoutes } from "../../Source/Protocol/Generated/ReverseRoutes.js";

import { ReverseRequests } from "../../Source/Protocol/Reverse.js";

const Migrated = [
	"$findExecutable",
	"$jsonTasksSupported",
	"ExtHostTask$findExecutable",
	"ExtHostTask$jsonTasksSupported",
	"ExtHostTaskService$findExecutable",
	"ExtHostTaskService$jsonTasksSupported",
];

describe("generated reverse adapters", () => {
	it("emits one typed adapter per migrated pass-through route", () => {
		expect(ReverseAdapters.map((Each) => Each.Key).sort()).toEqual(
			[...Migrated].sort(),
		);

		for (const Row of ReverseAdapters) {
			const Manifest = ReverseRoutes.find(
				(Each) => Each.Key === Row.Key && Each.Kind === Row.Kind,
			);

			expect(Manifest, `${Row.Key} manifest row`).toBeDefined();

			expect(Row.Shape, `${Row.Key} shape`).toBe(Manifest?.Shape);

			expect(Row.Proxy, `${Row.Key} proxy`).toBe(Manifest?.Proxy);

			expect(Row.Parameters, `${Row.Key} parameters`).toEqual(
				Row.Proxy === "$findExecutable"
					? ["command", "cwd", "paths"]
					: [],
			);

			const Live = ReverseRequests[Row.Key];

			expect(Live, `${Row.Key} live route`).toBeDefined();

			expect(Live?.Kind, `${Row.Key} kind`).toBe(Row.Kind);

			expect(Live?.Shape, `${Row.Key} live shape`).toBe(Row.Shape);

			expect(Live?.Proxy, `${Row.Key} live proxy`).toBe(Row.Proxy);
		}
	});

	it("decodes positional and named payloads through the generated route", async () => {
		const Calls: unknown[][] = [];

		const State: any = {
			ExtHostContext: { ExtHostTask: 1 },

			RPC: {
				getProxy: () => ({
					$findExecutable: (...Arguments: unknown[]) => {
						Calls.push(Arguments);

						return Promise.resolve("/usr/bin/node");
					},

					$jsonTasksSupported: () => {
						Calls.push([]);

						return Promise.resolve(true);
					},
				}),
			},
		};

		const Named = ReverseRequests["$findExecutable"];

		const Positional = ReverseRequests["ExtHostTask$findExecutable"];

		expect(Named).toBeDefined();

		expect(Positional).toBeDefined();

		expect(
			await Named?.Run(
				{ command: "node", cwd: "/workspace", paths: ["/usr/bin"] },

				State,
			),
		).toBe("/usr/bin/node");

		expect(
			await Positional?.Run(["node", "/workspace", ["/usr/bin"]], State),
		).toBe("/usr/bin/node");

		expect(
			await ReverseRequests["$jsonTasksSupported"]?.Run({}, State),
		).toBe(true);

		expect(Calls).toEqual([
			["node", "/workspace", ["/usr/bin"]],

			["node", "/workspace", ["/usr/bin"]],

			[],
		]);
	});
});

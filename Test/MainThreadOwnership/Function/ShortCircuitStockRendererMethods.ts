/**
 * # Cocoon/Test/MainThreadOwnership/Function/ShortCircuitStockRendererMethods.ts: test body proving StockRenderer methods return resolved undefined without contacting Mountain.
 *
 * @module Test/MainThreadOwnership/Function/ShortCircuitStockRendererMethods
 */

import { expect, vi } from "vitest";

import MockSharedSubmit from "./MockSharedSubmit.js";

/** Assert stock-owned methods short-circuit to undefined and never call Submit. */
export default async (): Promise<void> => {
	const Submit = MockSharedSubmit();

	vi.resetModules();

	const { default: CreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	const Hook = CreateRelay({ Timeout: 1000 });

	for (const [Surface, Method, Arguments] of [
		[
			"ExtHostRPC/MainThreadLanguageFeaturesShape",

			"$registerHoverProvider",

			[1, [{ language: "css" }], "Hover"],
		],

		[
			"ExtHostRPC/MainThreadLanguageFeaturesShape",

			"$registerDocumentSymbolProvider",

			[2, ["css", "scss", "less"], "CSS"],
		],

		["ExtHostRPC/MainThreadLanguageFeaturesShape", "$unregister", [2]],

		[
			"ExtHostRPC/MainThreadLanguageFeaturesShape",

			"$emitCodeLensEvent",

			[1],
		],

		[
			"ExtHostRPC/MainThreadLanguageFeaturesShape",

			"$setLanguageConfiguration",

			[1, "css", {}],
		],

		[
			"ExtHostRPC/MainThreadDiagnosticsShape",

			"$changeMany",

			["css", []],
		],

		["ExtHostRPC/MainThreadDiagnosticsShape", "$clear", ["css"]],

		[
			"ExtHostRPC/MainThreadDecorationsShape",

			"$registerDecorationProvider",

			[3, "acme.decorations"],
		],

		[
			"ExtHostRPC/MainThreadDecorationsShape",

			"$onDidChange",

			[3, null],
		],

		[
			"ExtHostRPC/MainThreadDecorationsShape",

			"$unregisterDecorationProvider",

			[3],
		],
	] as Array<[string, string, any[]]>) {
		expect(
			await Hook(Surface, Method, Arguments),

			`${Surface} ${Method}`,
		).toBeUndefined();
	}

	expect(Submit).not.toHaveBeenCalled();
};

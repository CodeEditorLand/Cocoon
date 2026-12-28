/**
 * # Cocoon/Source/Protocol/MainContext/Function/Classify.ts: classifies one MainContext method.
 *
 * @module Protocol/MainContext/Function/Classify
 */

import { Find_Method } from "../../../../Configuration/Generated/MainContext.js";

import type Classification from "../Interface/Classification.js";

import InheritedMethods from "../Value/InheritedMethods.js";

import NativeHandlers from "../Value/NativeHandlers.js";

import ReasonRules from "../Value/ReasonRules.js";

import SurfaceOf from "./SurfaceOf.js";

/** Classifies one `MainContext` method from the generated table. */
export default (Name: string, Method: string): Classification => {
	const Surface = SurfaceOf(Name);

	const Key = `${Surface}/${Method}`;

	if (Object.hasOwn(NativeHandlers, Key)) {
		return {
			Evidence: `NativeHandlers:${Key}`,

			Kind: "Native",

			Method,

			Reason: "",

			Surface,
		};
	}

	const GeneratedRow = Find_Method(Surface, Method);

	if (GeneratedRow) {
		const Kind = GeneratedRow.Kind;

		return {
			Evidence: GeneratedRow.Evidence,

			Kind,

			Method,

			Reason: `${ReasonRules[Kind]}${Key}`,

			Surface,
		};
	}

	if (InheritedMethods[Surface]?.includes(Method)) {
		return {
			Evidence: `InheritedMethods:${Key}`,

			Kind: "Relay",

			Method,

			Reason: `${ReasonRules.Relay}${Key}`,

			Surface,
		};
	}

	return {
		Evidence: "Generated:missing",

		Kind: "Discard",

		Method,

		Reason: `${ReasonRules.Unknown}${Key}`,

		Surface,
	};
};

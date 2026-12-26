/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/DecorationResourcesOf.ts: DecorationResourcesOf.
 *
 * @module Protocol/Reverse/Language/Function/DecorationResourcesOf
 */

import URIOf from "../../Core/Identity/Function/URIOf.js";

/** Extracts every URI from a `$provideFileDecoration` argument list. */

export default (Args: any[], Method: string): any[] => {

	const Resources: any[] = [];

	((Value: any): void => {
		if (Array.isArray(Value)) {
			for (const Each of Value) {
				Resources.push(URIOf({ uri: Each }, Method));
			}
		} else if (
			Value &&
			typeof Value === "object" &&
			Array.isArray(Value.uris)
		) {
			for (const Each of Value.uris) {
				Resources.push(URIOf({ uri: Each }, Method));
			}
		} else {
			Resources.push(URIOf({ uri: Value }, Method));
		}
	})(Args[1]);

	for (let Index = 2; Index < Args.length; Index += 1) {
		const Raw = Args[Index];

		if (Array.isArray(Raw)) {
			for (const Each of Raw) {
				Resources.push(URIOf({ uri: Each }, Method));
			}
		} else if (Raw && typeof Raw === "object" && Array.isArray(Raw.uris)) {
			for (const Each of Raw.uris) {
				Resources.push(URIOf({ uri: Each }, Method));
			}
		} else if (
			Raw !== undefined &&
			Raw !== null &&
			(typeof Raw === "string" ||
				(typeof Raw === "object" &&
					(Raw.scheme !== undefined ||
						Raw.external !== undefined ||
						Raw.$mid !== undefined ||
						Raw.fsPath !== undefined ||
						Raw.path !== undefined)))
		) {
			Resources.push(URIOf({ uri: Raw }, Method));
		}
	}

	return Resources;
};

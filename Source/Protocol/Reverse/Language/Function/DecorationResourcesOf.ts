/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/DecorationResourcesOf.ts: DecorationResourcesOf.
 *
 * @module Protocol/Reverse/Language/Function/DecorationResourcesOf
 */

import UriOf from "../../Core/Identity/Function/UriOf.js";

/** Extracts every URI from a `$provideFileDecoration` argument list. */

export default (Args: any[], Method: string): any[] => {
	const Resources: any[] = [];

	const Add = (Value: any): void => {
		if (Array.isArray(Value)) {
			for (const Each of Value) {
				Resources.push(UriOf({ uri: Each }, Method));
			}
		} else if (
			Value &&
			typeof Value === "object" &&
			Array.isArray(Value.uris)
		) {
			for (const Each of Value.uris) {
				Resources.push(UriOf({ uri: Each }, Method));
			}
		} else {
			Resources.push(UriOf({ uri: Value }, Method));
		}
	};

	Add(Args[1]);

	for (let Index = 2; Index < Args.length; Index += 1) {
		const Raw = Args[Index];

		if (Array.isArray(Raw)) {
			for (const Each of Raw) {
				Resources.push(UriOf({ uri: Each }, Method));
			}
		} else if (Raw && typeof Raw === "object" && Array.isArray(Raw.uris)) {
			for (const Each of Raw.uris) {
				Resources.push(UriOf({ uri: Each }, Method));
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
			Resources.push(UriOf({ uri: Raw }, Method));
		}
	}

	return Resources;
};

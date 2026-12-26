/**
 * # Cocoon/Source/Protocol/InitData/Function/Normalize/NormalizeExtension.ts: normalizes one extension description for the vanilla extension host.
 *
 * @module Protocol/InitData/Function/Normalize/NormalizeExtension
 */

import NormalizeURI from "../URI/NormalizeURI.js";

/** Normalizes one extension description for the vanilla extension host. */
export default (Extension: any): any => {

	if (!Extension || typeof Extension !== "object") return Extension;

	const Out: any = { ...Extension };

	// Accept both camelCase (serde DTO) and PascalCase field spellings.
	const Aliases: [string, string][] = [
		["Identifier", "identifier"],

		["Name", "name"],

		["Version", "version"],

		["Publisher", "publisher"],

		["Engines", "engines"],

		["Main", "main"],

		["Browser", "browser"],

		["IsBuiltin", "isBuiltin"],

		["IsUnderDevelopment", "isUnderDevelopment"],

		["ExtensionLocation", "extensionLocation"],

		["ActivationEvents", "activationEvents"],

		["Contributes", "contributes"],

		["DisplayName", "displayName"],

		["Description", "description"],

		["Categories", "categories"],

		["ExtensionDependencies", "extensionDependencies"],

		["ExtensionPack", "extensionPack"],

		["EnabledApiProposals", "enabledApiProposals"],

		["Preview", "preview"],

		["Api", "api"],
	];

	for (const [From, To] of Aliases) {
		if (Out[From] !== undefined && Out[To] === undefined) {
			Out[To] = Out[From];
		}

		delete Out[From];
	}

	const Identifier = Out.identifier;

	if (typeof Identifier === "string") {
		Out.identifier = {
			_lower: Identifier.toLowerCase(),

			value: Identifier,
		};
	} else if (Identifier && typeof Identifier === "object") {
		const Value = String(Identifier.value ?? Identifier.Value ?? "");

		Out.identifier = {
			...Identifier,

			_lower: String(
				Identifier._lower ?? Identifier.Lower ?? Value.toLowerCase(),
			),

			value: Value,
		};
	} else if (Out.name && Out.publisher) {
		const Value = `${Out.publisher}.${Out.name}`;

		Out.identifier = { _lower: Value.toLowerCase(), value: Value };
	}

	if (Out.extensionLocation !== undefined) {
		Out.extensionLocation = NormalizeURI(Out.extensionLocation);
	}

	if (!Array.isArray(Out.activationEvents)) {
		Out.activationEvents = [];
	}

	return Out;
};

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

	// Accept both camelCase (serde DTO) and PascalCase field spellings. Every
	// field of Mountain's `ExtensionDescriptionStateDTO` is listed with the
	// exact camelCase name the DTO serialises and VS Code's
	// `IExtensionDescription` reads, so a PascalCase producer cannot silently
	// drop extension metadata (`extensionKind`, `capabilities`, `icon`, ...).
	const Aliases: [string, string][] = [
		["Identifier", "identifier"],

		["Name", "name"],

		["Version", "version"],

		["Publisher", "publisher"],

		["Engines", "engines"],

		["Main", "main"],

		["Browser", "browser"],

		["ModuleType", "type"],

		["IsBuiltin", "isBuiltin"],

		["IsUnderDevelopment", "isUnderDevelopment"],

		["ExtensionLocation", "extensionLocation"],

		["ActivationEvents", "activationEvents"],

		["Contributes", "contributes"],

		["DisplayName", "displayName"],

		["Description", "description"],

		["Categories", "categories"],

		["Keywords", "keywords"],

		["Repository", "repository"],

		["Bugs", "bugs"],

		["Homepage", "homepage"],

		["License", "license"],

		["Icon", "icon"],

		["AIKey", "aiKey"],

		["ExtensionKind", "extensionKind"],

		["Capabilities", "capabilities"],

		["ExtensionDependencies", "extensionDependencies"],

		["ExtensionPack", "extensionPack"],

		["EnabledAPIProposals", "enabledApiProposals"],

		["TargetPlatform", "targetPlatform"],

		["PreRelease", "preRelease"],

		["Pinned", "pinned"],

		["IsApplicationScoped", "isApplicationScoped"],

		["IsMachineScoped", "isMachineScoped"],

		["IsWorkspaceScoped", "isWorkspaceScoped"],

		["HasPreReleaseVersion", "hasPreReleaseVersion"],

		["InstalledTimestamp", "installedTimestamp"],

		["Source", "source"],

		["PublisherID", "publisherId"],

		["UUID", "uuid"],

		["Validations", "validations"],

		["Preview", "preview"],

		["API", "api"],
	];

	for (const [From, To] of Aliases) {
		if (Out[From] !== undefined && Out[To] === undefined) {
			Out[To] = Out[From];
		}

		delete Out[From];
	}

	// The DTO's `ModuleType` serialises as `type`; accept the older
	// `moduleType` spelling too and never leak either alias.
	if (Out.type === undefined && Out.moduleType !== undefined) {
		Out.type = Out.moduleType;
	}

	delete Out.moduleType;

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

	// VS Code derives implicit activation events from contribution points;
	// terminal profile providers (for example js-debug's
	// `extension.js-debug.debugTerminal`) are activated by
	// `onTerminalProfile:<id>` when the workbench creates the profile.
	const Contributes = Out.contributes ?? Out.Contributes;

	const TerminalProfiles = Contributes?.terminal?.profiles;

	if (Array.isArray(TerminalProfiles)) {
		for (const Profile of TerminalProfiles) {
			const ID =
				typeof Profile === "string" ? Profile : Profile?.id;

			if (typeof ID === "string" && ID.length > 0) {
				const Event = `onTerminalProfile:${ID}`;

				if (!Out.activationEvents.includes(Event)) {
					Out.activationEvents.push(Event);
				}
			}
		}
	}

	return Out;
};

/**
 * # Cocoon/Source/Protocol/InitData/Function/Normalize/NormalizeInitData.ts: normalizes a Mountain init-data payload for the vanilla extension host.
 *
 * @module Protocol/InitData/Function/Normalize/NormalizeInitData
 */

import ResolveLanguage from "../Language/ResolveLanguage.js";

import NormalizeUri from "../Uri/NormalizeUri.js";

import ResolveUriSchemeValue from "../Uri/ResolveUriSchemeValue.js";

import NormalizeConfigurationData from "./NormalizeConfigurationData.js";

import NormalizeExtension from "./NormalizeExtension.js";

/** Normalizes a Mountain init-data payload for the vanilla extension host. */
export default (Data: any, Product?: any): any => {
	if (!Data || typeof Data !== "object") return Data;

	const Out: any = { ...Data };

	if (Out.autoStart) {
		Out.autoStart = false;
	}

	if (Array.isArray(Out.extensions)) {
		const All = Out.extensions.map(NormalizeExtension);

		const ActivationEvents: Record<string, string[]> = {};

		for (const Extension of All) {
			const Key = String(
				Extension?.identifier?.value ?? "",
			).toLowerCase();

			if (Key) ActivationEvents[Key] = Extension.activationEvents ?? [];
		}

		Out.extensions = {
			activationEvents: ActivationEvents,

			allExtensions: All,

			myExtensions: All.map(
				(Extension: any) => Extension.identifier,
			).filter(Boolean),

			versionId: 1,
		};
	} else if (Out.extensions && typeof Out.extensions === "object") {
		const Extensions = Out.extensions;

		const All = Array.isArray(Extensions.allExtensions)
			? Extensions.allExtensions.map(NormalizeExtension)
			: [];

		const RawMy = Array.isArray(Extensions.myExtensions)
			? Extensions.myExtensions
			: All.map((Extension: any) => Extension.identifier);

		const My = RawMy.map((Each: any) => {
			if (typeof Each === "string") {
				return { _lower: Each.toLowerCase(), value: Each };
			}

			if (Each && typeof Each === "object") {
				const Value = String(Each.value ?? Each.Value ?? "");

				return {
					...Each,

					_lower: String(
						Each._lower ?? Each.Lower ?? Value.toLowerCase(),
					),

					value: Value,
				};
			}

			return Each;
		});

		const ActivationEvents =
			Extensions.activationEvents &&
			typeof Extensions.activationEvents === "object" &&
			!Array.isArray(Extensions.activationEvents)
				? { ...Extensions.activationEvents }
				: {};

		for (const Extension of All) {
			const Key = String(
				Extension?.identifier?.value ?? "",
			).toLowerCase();

			if (Key && !Array.isArray(ActivationEvents[Key])) {
				ActivationEvents[Key] = Extension.activationEvents ?? [];
			}
		}

		Out.extensions = {
			activationEvents: ActivationEvents,

			allExtensions: All,

			myExtensions: My.filter(Boolean),

			versionId: Number(Extensions.versionId ?? 1) || 1,
		};
	}

	if (Out.workspace && typeof Out.workspace === "object") {
		const Workspace = { ...Out.workspace };

		if (Array.isArray(Workspace.folders)) {
			Workspace.folders = Workspace.folders.map((Folder: any) =>
				Folder && typeof Folder === "object"
					? { ...Folder, uri: NormalizeUri(Folder.uri) }
					: Folder,
			);
		}

		if (typeof Workspace.configuration === "string") {
			Workspace.configuration = NormalizeUri(Workspace.configuration);
		}

		Out.workspace = Workspace;
	}

	if (Out.environment && typeof Out.environment === "object") {
		const Environment = { ...Out.environment };

		for (const Key of [
			"appRoot",

			"globalStorageHome",

			"workspaceStorageHome",
		]) {
			if (typeof Environment[Key] === "string") {
				Environment[Key] = NormalizeUri(Environment[Key]);
			}
		}

		for (const Key of [
			"extensionDevelopmentLocationURI",

			"extensionTestsLocationURI",
		]) {
			if (typeof Environment[Key] === "string") {
				Environment[Key] = NormalizeUri(Environment[Key]);
			} else if (Array.isArray(Environment[Key])) {
				Environment[Key] = Environment[Key].map((Each: any) =>
					typeof Each === "string" ? NormalizeUri(Each) : Each,
				);
			}
		}

		Environment.appLanguage = ResolveLanguage(Environment.appLanguage);

		Environment.appUriScheme = ResolveUriSchemeValue(
			Environment.appUriScheme,

			Product,
		);

		Out.environment = Environment;
	}

	for (const Key of ["logsLocation", "nlsBaseUrl"]) {
		if (typeof Out[Key] === "string") {
			Out[Key] = NormalizeUri(Out[Key]);
		}
	}

	if (Out.landConfiguration && typeof Out.landConfiguration === "object") {
		Out.landConfiguration = NormalizeConfigurationData(
			Out.landConfiguration,
		);
	}

	return Out;
};

/**
 * # Cocoon/Source/Protocol/Drive/Function/Drive.ts: drives the hosted extension host.
 *
 * @module Protocol/Drive/Function/Drive
 */

import { readFileSync } from "node:fs";

import SetExtensionSnapshot from "../../MainContext/Function/SetExtensionSnapshot.js";

import ApplyExtensionDelta from "./ApplyExtensionDelta.js";

import ConfigurationData from "./ConfigurationData.js";

import EmptyConfigurationChange from "../Value/EmptyConfigurationChange.js";

/** Drives the hosted extension host after the RPC handshake. */
export default (async (
	RPC: any,

	ExtHostContext: any,

	InitData: any,

	Delay: number = Number(process.env["LAND_DRIVE_DELAY_MS"] ?? 300),
): Promise<void> => {
	// Seed the `$getExtension` snapshot before the ext host starts activating
	// extensions, so `ExtHostExtensionService.getExtension` resolves real
	// descriptions even if Mountain sends `$getExtension` during startup.
	SetExtensionSnapshot(InitData?.extensions);

	await new Promise((Resolve) => setTimeout(Resolve, Delay));

	const Workspace = RPC.getProxy(ExtHostContext.ExtHostWorkspace);

	const Configuration = RPC.getProxy(ExtHostContext.ExtHostConfiguration);

	const ExtensionService = RPC.getProxy(
		ExtHostContext.ExtHostExtensionService,
	);

	const Data = ConfigurationData(InitData);

	Workspace.$initializeWorkspace(InitData.workspace ?? null, 1, true);

	Configuration.$initializeConfiguration(Data);

	await Configuration.$acceptConfigurationChanged(
		Data,

		EmptyConfigurationChange,
	);

	await ExtensionService.$startExtensionHost({
		addActivationEvents: InitData.extensions.activationEvents ?? {},
		myToAdd: InitData.extensions.myExtensions ?? [],
		myToRemove: [],
		toAdd: InitData.extensions.allExtensions ?? [],
		toRemove: [],
		versionId: InitData.extensions.versionId ?? 1,
	});

	const Event = process.env["LAND_ACTIVATE_EVENT"] ?? "*";

	if (Event.length > 0) {
		await ExtensionService.$activateByEvent(Event, 0);
	}

	const DeltaFile = process.env["LAND_EXTENSION_DELTA_FILE"]?.trim();

	if (DeltaFile) {
		await ApplyExtensionDelta(
			RPC,

			ExtHostContext,

			InitData.extensions,

			JSON.parse(readFileSync(DeltaFile, "utf8")),
		);
	}

	console.log("[cocoon] vanilla extension host started");
});

/**
 * # Cocoon/Source/Protocol/Drive/Function/Drive.ts: drives the hosted extension host.
 *
 * @module Protocol/Drive/Function/Drive
 */

import { readFileSync } from "node:fs";

import {
	ReadLandActivateEvent,
	ReadLandDriveDelayMilliseconds,
	ReadLandExtensionDeltaFile,
} from "@codeeditorland/common/Generated/EnvironmentRegistry/Cocoon.js";

import {
	DecodeBoundaryJSON,
	FailBoundary,
} from "@codeeditorland/common/Target/Function/Boundary.js";

import {
	Sleep,
	SystemClock,
	type Clock,
} from "@codeeditorland/common/Target/Function/Clock.js";

import LatencyBudgets from "../../Latency/Value/LatencyBudgets.js";

import SetExtensionSnapshot from "../../MainContext/Function/SetExtensionSnapshot.js";

import EmptyConfigurationChange from "../Value/EmptyConfigurationChange.js";

import ApplyExtensionDelta from "./ApplyExtensionDelta.js";

import ConfigurationData from "./ConfigurationData.js";

/** Drives the hosted extension host after the RPC handshake. */
export default async (
	RPC: any,

	ExtHostContext: any,

	InitData: any,

	Delay: number = ReadLandDriveDelayMilliseconds() ??
		LatencyBudgets.DriveDefaultMs,

	Clock: Clock = SystemClock,

	Signal?: AbortSignal,
): Promise<void> => {
	// Seed the `$getExtension` snapshot before the ext host starts activating
	// extensions, so `ExtHostExtensionService.getExtension` resolves real
	// descriptions even if Mountain sends `$getExtension` during startup.
	SetExtensionSnapshot(InitData?.extensions);

	// Readiness is the `Initialized` handshake: `RunPort.StartRPC` only calls
	// `StartHost`, which calls `Drive` after `MarkExtHostReady`. The default
	// delay is therefore zero; an explicit `Delay` / `LAND_DRIVE_DELAY_MS`
	// still waits through the injected `Clock`, and a cancelled wait skips the
	// drive calls while an unavailable clock proceeds in order.
	const Wait = await Sleep(Clock, Delay, Signal);

	if (Wait === "Cancelled") return;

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

	// The vanilla `ExtHostExtensionService` constructor already seeds its
	// global registry from `initData.extensions.allExtensions` and its local
	// registry from `initData.extensions.myExtensions`. `$startExtensionHost`
	// expects only the delta relative to that snapshot (upstream sends the
	// empty delta produced by `ExtensionHostExtensions.set` against the same
	// snapshot), so re-sending the full list would concatenate every
	// description with itself and log "already registered" for each one.
	// Keep the call: standalone hosts with no workbench rely on it to open
	// the extension-host startup barriers. A mounted workbench also calls
	// `$startExtensionHost` (upstream's `ExtensionHostManager.start`); Cocoon's
	// bootstrap patches `_startExtensionHost` to be idempotent for the
	// session, so whichever call arrives second awaits the same start promise
	// instead of rejecting with "Extension host is already started!".
	await ExtensionService.$startExtensionHost({
		addActivationEvents: {},
		myToAdd: [],
		myToRemove: [],
		toAdd: [],
		toRemove: [],
		versionId: InitData.extensions?.versionId ?? 1,
	});

	const Event = ReadLandActivateEvent() ?? "*";

	if (Event.length > 0) {
		await ExtensionService.$activateByEvent(Event, 0);
	}

	const DeltaFile = ReadLandExtensionDeltaFile()?.trim();

	if (DeltaFile) {
		const DecodedDelta = DecodeBoundaryJSON(
			readFileSync(DeltaFile, "utf8"),
		);

		if (!DecodedDelta.Accept) {
			return FailBoundary(
				"$",

				DecodedDelta.Diagnostic.Body.Message,

				DecodedDelta.Diagnostic.Body.Code,
			);
		}

		await ApplyExtensionDelta(
			RPC,

			ExtHostContext,

			InitData.extensions,

			DecodedDelta.Value,
		);
	}

	console.log("[cocoon] vanilla extension host started");
};

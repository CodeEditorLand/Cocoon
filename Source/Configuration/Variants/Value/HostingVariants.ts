/**
 * # Cocoon/Source/Configuration/Variants/Value/HostingVariants.ts: derived extension-host hosting variant mapping.
 *
 * @module Configuration/Variants/Value/HostingVariants
 *
 * ## Contract
 *
 * - `HostingVariants` is derived at module load from the generated FeatureCore
 *   profile rows (`ProfileNames`, `ProfileKind`, `ProfileFeatures`) and the
 *   derived `TransportVariants`: one hosting row per FeatureCore
 *   `ExtensionHost` dimension, plus the `CocoonChild` mode of `CocoonNode`.
 * - `Features` is the shared FeatureCore feature intersection of the profiles
 *   with that `ExtensionHost`; `Transports` is the derived transport set the
 *   mode accepts; `Reason` names the contributing profiles or the explicit
 *   `GroveWASM` disabled decision.
 * - No hand-maintained hosting/profile table exists here; an unknown
 *   FeatureCore `ExtensionHost` derives an explicit `Unsupported` row.
 *
 * ## Limits
 *
 * - Derived at module load from the generated FeatureCore rows; it does not
 *   probe hosts or spawn a runtime adapter.
 * - `GroveWASM` derives the explicit `WASM` row with `Supported: false`;
 *   Mountain owns Grove WASM hosting.
 */

import {
	ProfileFeatures,
	ProfileKind,
	ProfileNames,
} from "@codeeditorland/common/Generated/FeatureCore/Runtime.js";

import type HostingRow from "../Interface/HostingRow.js";
import TransportVariants from "./TransportVariants.js";

const ProfilesByExtensionHost = (): Readonly<
	Record<string, readonly string[]>
> => {
	const Groups: Record<string, string[]> = {};

	for (const Profile of ProfileNames) {
		const Kind = ProfileKind[Profile];

		if (!Kind) continue;

		(Groups[Kind.ExtensionHost] ??= []).push(Profile);
	}

	return Groups;
};

const SharedFeatures = (Profiles: readonly string[]): readonly string[] => {
	if (Profiles.length === 0) return [];

	const First = ProfileFeatures[Profiles[0]!] ?? [];

	return First.filter((Feature) =>
		Profiles.every(
			(Profile) => ProfileFeatures[Profile]?.includes(Feature) ?? false,
		),
	).sort();
};

const TransportsFor = (Mode: HostingRow["Mode"]): readonly string[] => {
	const Names = Object.keys(TransportVariants).sort();

	if (Mode === "Worker") {
		return Names.filter((Name) => Name === "MessagePort");
	}

	if (Mode === "InProcess") {
		return Names.filter(
			(Name) => Name !== "MessagePort" && Name !== "Stdio",
		);
	}

	if (Mode === "Child") {
		return Names.filter((Name) => Name !== "MessagePort");
	}

	return [];
};

const Row = (
	Name: string,

	ExtensionHost: readonly string[],

	Profiles: readonly string[],

	Mode: HostingRow["Mode"],

	Entry: HostingRow["Entry"],

	Supported: boolean,

	Reason: string,
): HostingRow => ({
	Entry,

	ExtensionHost,

	Features:
		Supported && Mode !== "Unsupported" ? SharedFeatures(Profiles) : [],

	Mode,

	Name,

	Reason,

	Supported,

	Transports: TransportsFor(Mode),
});

const RowsFor = (
	ExtensionHost: string,

	Profiles: readonly string[],
): HostingRow[] => {
	const Evidence = Profiles.slice(0, 8).join(", ");

	switch (ExtensionHost) {
		case "CocoonNode":
			return [
				Row(
					"CocoonInProcess",

					[ExtensionHost],

					Profiles,

					"InProcess",

					"NodeExtensionHost",

					true,

					`FeatureCore ExtensionHost=CocoonNode profiles (${Evidence}): Cocoon imports extensionHostProcess.js in-process (current Main path)`,
				),

				Row(
					"CocoonChild",

					[ExtensionHost],

					Profiles,

					"Child",

					"NodeChild",

					true,

					`FeatureCore ExtensionHost=CocoonNode profiles (${Evidence}): LAND_EXTHOST_CHILD=1 runs a separate extension-host child process`,
				),
			];

		case "WebWorker":
			return [
				Row(
					"WebWorker",

					[ExtensionHost],

					Profiles,

					"Worker",

					"BrowserExtensionHost",

					true,

					`FeatureCore ExtensionHost=WebWorker profiles (${Evidence}): worker_threads worker hosting the upstream extension host over MessagePort`,
				),
			];

		case "ServerNode":
			return [
				Row(
					"ServerChild",

					[ExtensionHost],

					Profiles,

					"External",

					"External",

					true,

					`FeatureCore ExtensionHost=ServerNode profiles (${Evidence}): extension host owned by the vanilla server; Cocoon reports External hosting`,
				),
			];

		case "GroveWASM":
			return [
				Row(
					"WASM",

					[ExtensionHost],

					Profiles,

					"Unsupported",

					"None",

					false,

					`FeatureCore ExtensionHost=GroveWASM profiles (${Evidence}): GroveWASM routes launch Mountain's Grove sidecar (ExtensionHostGrove), which hosts the Grove WASM extension host; Cocoon refuses explicitly (Cocoon:Hosting:WASM:Unsupported)`,
				),
			];

		case "None":
			return [
				Row(
					"None",

					[ExtensionHost],

					Profiles,

					"None",

					"None",

					true,

					`FeatureCore ExtensionHost=None profiles (${Evidence}): no extension host on this route`,
				),
			];

		default:
			return [
				Row(
					ExtensionHost,

					[ExtensionHost],

					Profiles,

					"Unsupported",

					"None",

					false,

					`unmapped FeatureCore ExtensionHost=${ExtensionHost} profiles (${Evidence}): Cocoon refuses explicitly`,
				),
			];
	}
};

/** Derived extension-host hosting variants from the generated FeatureCore profiles. */
const HostingVariants: Readonly<Record<string, HostingRow>> =
	Object.fromEntries(
		Object.entries(ProfilesByExtensionHost())
			.flatMap(([ExtensionHost, Profiles]) =>
				RowsFor(ExtensionHost, Profiles),
			)
			.sort((Left, Right) => Left.Name.localeCompare(Right.Name))
			.map((Row): [string, HostingRow] => [Row.Name, Row]),
	);

export default HostingVariants;

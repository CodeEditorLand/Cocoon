/**
 * # Cocoon/Source/Configuration/Variants/Value/Variants.ts: derived Cocoon build configuration mapping.
 *
 * @module Configuration/Variants/Value/Variants
 *
 * ## Contract
 *
 * - `Variants` is derived at module load from the closed content/build variant
 *   names and the shared `BundleTarget`/bundle plan path: content rows
 *   (`Main`, `Child`, `Bridge`, `Hooks`) derive `Entry`/`Output` from
 *   `BundleTarget`; build rows (`Bundle`, `Source`) derive from the `Main`
 *   bundle target and the source output root. `Config` is the one bundle plan
 *   owner path, `Notes` is derived from the row fields; no hand-maintained
 *   row table exists here.
 *
 * ## Limits
 *
 * - Derived at module load from `BundleTarget` and the bundle plan path; it
 *   does not read the environment or write bundle options.
 * - `Config` is the one bundle plan owner path for every row.
 */

import BundleTarget from "../Function/BundleTarget.js";
import type VariantRow from "../Interface/VariantRow.js";
import type BuildModeName from "../Type/BuildModeName.js";
import type ContentVariantName from "../Type/ContentVariantName.js";
import type VariantName from "../Type/VariantName.js";

const ConfigPath = "Configuration/BundlePlan.js";

const ContentNames: readonly ContentVariantName[] = [
	"Main",

	"Child",

	"Bridge",

	"Hooks",
];

const BuildNames: readonly BuildModeName[] = ["Bundle", "Source"];

const OutputOf = (Target: {
	readonly Entry: string;

	readonly Outbase: string;

	readonly Outdir: string;
}): string => {
	const Prefix = `${Target.Outbase}/`;

	const Relative = Target.Entry.startsWith(Prefix)
		? Target.Entry.slice(Prefix.length)
		: Target.Entry;

	return `${Target.Outdir}/${Relative.replace(/\.ts$/, ".js")}`;
};

const RowOf = (
	Name: VariantName,

	Kind: VariantRow["Kind"],

	Entry: string,

	Output: string,
): VariantRow => ({
	Config: ConfigPath,

	Entry,

	Kind,

	Name,

	Notes: `${Kind} variant ${Name}: ${ConfigPath} compiles ${Entry} to ${Output}`,

	Output,
});

const ContentRows: readonly VariantRow[] = ContentNames.map((Name) => {
	const Target = BundleTarget({
		LAND_COCOON_VARIANT: Name,
	} as NodeJS.ProcessEnv);

	return RowOf(Name, "Content", Target.Entry, OutputOf(Target));
});

const MainTarget = BundleTarget({
	LAND_COCOON_VARIANT: "Main",
} as NodeJS.ProcessEnv);

const BuildRows: readonly VariantRow[] = BuildNames.map((Name) =>
	RowOf(
		Name,

		"Build",

		MainTarget.Entry,

		Name === "Bundle" ? OutputOf(MainTarget) : "Target/**",
	),
);

/** Derived Cocoon build configurations from the shared bundle plan targets. */
const Variants: Readonly<Record<VariantName, VariantRow>> = Object.fromEntries(
	[...ContentRows, ...BuildRows].map((Row): [VariantName, VariantRow] => [
		Row.Name,

		Row,
	]),
) as Readonly<Record<VariantName, VariantRow>>;

export default Variants;

import { writeFileSync } from "node:fs";
import { posix, relative } from "node:path";
import { ResolveDefines } from "@codeeditorland/wind/Configuration/Defines.js";
import { BuildMode, BundleTarget, ContentVariant, HostingFor, TransportFor } from "./Variants.js";
const [Variant, DefineFile, TargetFile, On] = process.argv.slice(2);
if (!Variant || !DefineFile || !TargetFile) {
	throw new Error("usage: node Configuration/BundlePlan.js <Variant> <DefineFile> <TargetFile> <On>");
}
const env = {
	...process.env,
	LAND_COCOON_VARIANT: Variant
};
const TierDefines = (() => {
	try {
		return JSON.parse(process.env.CocoonTierDefine || "{}");
	} catch {
		return {};
	}
})();
const Target = BundleTarget(env);
const Defines = {
	...ResolveDefines(env),
	...TierDefines,
	__LAND_COCOON_BUILD__: JSON.stringify(BuildMode(env)),
	__LAND_COCOON_HOSTING__: JSON.stringify(HostingFor().Name),
	__LAND_COCOON_TRANSPORT__: JSON.stringify(TransportFor().Name),
	__LAND_COCOON_VARIANT__: JSON.stringify(ContentVariant(env)),
	"process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV || (On === "true" ? "development" : "production"))
};
writeFileSync(DefineFile, Object.entries(Defines).map(([Key, Value]) => `${Key}=${Value}`).join("\n") + "\n");
const OutFile = posix.join(Target.Outdir, relative(Target.Outbase, Target.Entry).replaceAll("\\", "/").replace(/\.ts$/, ".js"));
const Quote = (Value) => `'${Value.replaceAll("'", "'\\''")}'`;
writeFileSync(TargetFile, `ENTRY=${Quote(Target.Entry)}\nOUTFILE=${Quote(OutFile)}\n`);

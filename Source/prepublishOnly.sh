#!/usr/bin/env sh

# A failed stage must stop the build. Without this, removing `|| true` from a
# stage only lets the *next* stage decide the script's exit status, so a missing
# bundle could still produce a successful-looking run.
set -e

# Variant selection (mirrors Source/Configuration/Variants.ts):
#   LAND_COCOON_VARIANT = Main (default) | Child | Bridge | Hooks | All
#   LAND_COCOON_BUILD   = Source | Bundle | Both (default: Both)
# Every buildable content variant has an entry row here. Hosting/transport rows
# marked Supported:false in Source/Configuration/Variants.ts (WebWorker, WASM,
# InheritedSocket, MessagePort, Stdio) are refused explicitly, never discarded.
Variant="${LAND_COCOON_VARIANT:-Main}"

Mode="${LAND_COCOON_BUILD:-Both}"

case "$Variant" in
Main) Entry="Source/Bootstrap/Implementation/Cocoon/Main.ts" ;;
Child) Entry="Source/Bootstrap/Implementation/Cocoon/Child.ts" ;;
Bridge) Entry="Source/Bridge/MainContext.ts" ;;
Hooks) Entry="Source/Hooks/Telemetry.ts" ;;
All) Entry="" ;;
WebWorker | WASM | InheritedSocket | MessagePort | Stdio | None | ServerChild | CocoonChild | CocoonInProcess)
	printf 'unsupported content variant: %s (hosting/transport are runtime-selected via LandExtensionHost/LAND_EXTHOST_CHILD/LandTransport/LAND_EXTHOST_TRANSPORT; retained rows in Source/Configuration/Variants.ts)\n' "$Variant" >&2
	exit 1
	;;
*)
	printf 'unsupported variant: %s (expected Main|Child|Bridge|Hooks|All)\n' "$Variant" >&2
	exit 1
	;;
esac

case "$Mode" in
Source | Bundle | Both) ;;
*)
	printf 'unsupported build mode: %s (expected Source|Bundle|Both)\n' "$Mode" >&2
	exit 1
	;;
esac

# Rest is the one compiler and bundler for Cocoon: OXC compiles the module
# tree and Rolldown bundles the self-contained Bootstrap entries.
RestBinary="${RestBinary:-}"

if [ -z "$RestBinary" ]; then
	Candidate="$(command -v Rest 2>/dev/null || true)"

	if [ -n "$Candidate" ] && [ -f "$Candidate" ]; then
		RestBinary="Rest"
	elif [ -x ../../Target/debug/Rest ]; then
		RestBinary="../../Target/debug/Rest"
	elif [ -x ../../Target/release/Rest ]; then
		RestBinary="../../Target/release/Rest"
	fi
fi

if [ -z "$RestBinary" ] || ! command -v "$RestBinary" >/dev/null 2>&1; then
	printf 'no Rest executable found (cargo build -p Rest, or set RestBinary)\n' >&2

	exit 1
fi

On=false

if [ "${NODE_ENV:-}" = "development" ] || [ "${TAURI_ENV_DEBUG:-}" = "true" ]; then
	On=true
fi

# Build configuration files (after variant validation so a refused variant
# writes nothing). The ESBuild configs are retired; Variants.js/Route.js are
# what the bundle step reads.
"$RestBinary" Compile \
	--Input Source/Configuration \
	--Output Configuration \
	--Module esmodule \
	--Target esnext \
	--Exclude "node_modules,.d.ts,ESBuild"

# Build TypeScript source files (unminified dev tree).
#
# Compiling is fatal: a non-zero exit here means a source could not be parsed or
# written - not that a pre-existing type error was reported. Type errors are a
# separate signal: `npm run type-check` (tsc --noEmit).
build_source() {
	"$RestBinary" Compile \
		--Input Source \
		--Output Target \
		--Module esmodule \
		--Target esnext \
		--Exclude "node_modules,.d.ts,/test/"
}

# Water-owned generated tree: declaration emit follows the imported
# Configuration/Generated/MainContext.ts and writes .d.ts/.d.ts.map beside it.
# Remove those build artifacts so Generated keeps only the Water manifest and
# table (.Water_Emit.json lists MainContext.ts only).
clean_generated_declarations() {
	rm -f Configuration/Generated/*.d.ts Configuration/Generated/*.d.ts.map
}

# Bootstrap: self-contained single-file bundle for .app distribution, bundled
# with Rolldown through `Rest Bundle`. Entry/outbase/outdir and the defines
# come from `BundleTarget`/`ResolveDefines` in the compiled configuration.
build_bundle() {
	local Name="$1"

	local TargetEntry="$2"

	local DefineFile
	DefineFile="$(mktemp "${TMPDIR:-/tmp}/cocoon-defines.XXXXXX")"

	local TargetFile
	TargetFile="$(mktemp "${TMPDIR:-/tmp}/cocoon-target.XXXXXX")"

	LAND_COCOON_VARIANT="$Name" DefineFile="$DefineFile" TargetFile="$TargetFile" On="$On" node --input-type=module -e '
import { writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { ResolveDefines } from "../Wind/Configuration/Defines.js";
import {
	BuildMode,
	BundleTarget,
	ContentVariant,
	HostingFor,
	TransportFor,
} from "./Configuration/Variants.js";

const env = process.env;
const On = env.On === "true";
const Target = BundleTarget(env);
const TierDefines = JSON.parse(env.CocoonEsbuildDefine || "{}");
const Defines = {
	...TierDefines,
	...ResolveDefines(env),
	__LAND_COCOON_BUILD__: JSON.stringify(BuildMode(env)),
	__LAND_COCOON_HOSTING__: JSON.stringify(HostingFor().Name),
	__LAND_COCOON_TRANSPORT__: JSON.stringify(TransportFor().Name),
	__LAND_COCOON_VARIANT__: JSON.stringify(ContentVariant(env)),
	"process.env.NODE_ENV": JSON.stringify(
		env.NODE_ENV || (On ? "development" : "production"),
	),
};
writeFileSync(
	env.DefineFile,
	Object.entries(Defines).map(([Key, Value]) => `${Key}=${Value}`).join("\n") + "\n",
);
const OutFile = join(
	Target.Outdir,
	relative(Target.Outbase, Target.Entry).replace(/\.ts$/, ".js"),
);
writeFileSync(env.TargetFile, `ENTRY='"'"'${Target.Entry}'"'"'\nOUTFILE='"'"'${OutFile}'"'"'\n`);
'

	# shellcheck disable=SC1090
	. "$TargetFile"

	set -- --Entry "$ENTRY" --Out "$OUTFILE" --Format esm --Platform node \
		--External "node:*" --External vscode --External electron \
		--DefineFile "$DefineFile" \
		--Banner "import { createRequire as __cjsRequire } from 'module';
const require = __cjsRequire(import.meta.url);"

	if [ "$On" != "true" ]; then
		set -- "$@" --Minify
	else
		set -- "$@" --SourceMaps --KeepNames
	fi

	"$RestBinary" Bundle "$@"

	rm -f "$DefineFile" "$TargetFile"
}

build_all_bundles() {
	build_bundle Main "Source/Bootstrap/Implementation/Cocoon/Main.ts"

	build_bundle Child "Source/Bootstrap/Implementation/Cocoon/Child.ts"

	build_bundle Bridge "Source/Bridge/MainContext.ts"

	build_bundle Hooks "Source/Hooks/Telemetry.ts"
}

case "$Mode" in
Source)
	build_source

	clean_generated_declarations
	;;

Bundle)
	if [ "$Variant" = "All" ]; then
		build_all_bundles
	else
		build_bundle "$Variant" "$Entry"
	fi
	;;

Both)
	build_source

	clean_generated_declarations

	if [ "$Variant" = "All" ]; then
		build_all_bundles
	else
		build_bundle "$Variant" "$Entry"
	fi
	;;
esac

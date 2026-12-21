#!/usr/bin/env sh

# A failed stage must stop the build. Without this, removing `|| true` from a
# stage only lets the *next* stage decide the script's exit status, so a missing
# bundle could still produce a successful-looking run.
set -e

# Variant selection (mirrors Source/Configuration/Variants.ts):
#   LAND_COCOON_VARIANT = Main (default) | Child | Bridge | Hooks | All
#   LAND_COCOON_BUILD   = Source | Bundle | Both (default: Both)
# Every buildable content variant has an entry row here. Hosting/transport rows
# marked Supported:false in Source/Configuration/Variants.ts (WebWorker, Wasm,
# InheritedSocket, MessagePort, Stdio) are refused explicitly, never discarded.
Variant="${LAND_COCOON_VARIANT:-Main}"

Mode="${LAND_COCOON_BUILD:-Both}"

case "$Variant" in
Main) Entry="Source/Bootstrap/Implementation/Cocoon/Main.ts" ;;
Child) Entry="Source/Bootstrap/Implementation/Cocoon/Child.ts" ;;
Bridge) Entry="Source/Bridge/MainContext.ts" ;;
Hooks) Entry="Source/Hooks/Telemetry.ts" ;;
All) Entry="" ;;
WebWorker | Wasm | InheritedSocket | MessagePort | Stdio | None | ServerChild | CocoonChild | CocoonInProcess)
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

# Build configuration files (after variant validation so a refused variant
# writes nothing).
Build "Source/Configuration/**/*.{ts,json}" \
	--ESBuild Source/ESBuild.ts

# Build TypeScript source files (unminified dev tree).
#
# Bundling is fatal. `Build` is @playform/build, an esbuild wrapper; it does not
# type-check, so a non-zero exit here means the bundle could not be produced -
# not that a pre-existing type error was reported. Type errors are a separate
# signal: `npm run type-check` (tsc --noEmit).
#
# The previous `|| true` made "a module could not be resolved" indistinguishable
# from "tsc complained", which is how an unresolvable import in a live module
# (`Service/Mapping.ts` pointing at `../Effect/index.js`) could ship unnoticed.
# `Compiler=Rest` compiles the per-file pass with Rest; the bootstrap below stays
# on the bundler either way, because a single-file bundle is a different output
# than a module tree and Rest does not produce one.
build_source() {
	case "${Compiler:-esbuild}" in
	Rest)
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
			printf 'Compiler=Rest but no Rest executable found (cargo build -p Rest, or set RestBinary)\n' >&2

			exit 1
		fi

		"$RestBinary" compile \
			--input Source \
			--output Target \
			--module esmodule \
			--target esnext \
			--Exclude "node_modules,.d.ts,/test/"
		;;

	*)
		Build "Source/**/*.ts" \
			--ESBuild Configuration/ESBuild/Target.js
		;;
	esac
}

# Water-owned generated tree: declaration emit follows the imported
# Configuration/Generated/MainContext.ts and writes .d.ts/.d.ts.map beside it.
# Remove those build artifacts so Generated keeps only the Water manifest and
# table (.Water_Emit.json lists MainContext.ts only).
clean_generated_declarations() {
	rm -f Configuration/Generated/*.d.ts Configuration/Generated/*.d.ts.map
}

# Bootstrap: self-contained single-file bundle for .app distribution.
# Inlines all npm deps; the default Main entry is required by
# Contents/Resources/Cocoon/Target/Bootstrap/Implementation/Cocoon/Main.js in the
# shipped .app. The selected variant entry/outbase/outdir come from
# `BundleTarget(process.env)` in Configuration/ESBuild/Config/Bootstrap/Config.js.
build_bundle() {
	local Name="$1"

	local TargetEntry="$2"

	LAND_COCOON_VARIANT="$Name" Build "$TargetEntry" \
		--ESBuild Configuration/ESBuild/Bootstrap.js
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

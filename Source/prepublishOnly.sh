#!/usr/bin/env bash

# A failed stage must stop the build. Without this, removing `|| true` from a
# stage only lets the *next* stage decide the script's exit status, so a missing
# bundle could still produce a successful-looking run.
set -e

# Generate the DualTrack route manifest before esbuild runs. The
# manifest is written to Source/Generated/RouteManifest.ts and is a
# hard import in Source/Services/DualTrack.ts; without it esbuild
# fails with "Could not resolve ../Generated/RouteManifest.js" and
# the launch falls into degraded mode (no Cocoon, no extensions).
../../Element/Maintain/Target/release/Maintain Codegen Route

# Build configuration files
Build "Source/Configuration/**/*.{ts,json}" \
	--ESBuild Source/ESBuild.ts

# Build TypeScript source files.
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
case "${Compiler:-esbuild}" in
Rest)
	RestBinary="${RestBinary:-../../Target/debug/Rest}"

	if [ ! -x "$RestBinary" ]; then
		printf 'Compiler=Rest but no executable at %s (cargo build -p Rest)\n' "$RestBinary" >&2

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

# Bootstrap: self-contained single-file bundle for .app distribution.
# Inlines all npm deps (effect, @grpc/grpc-js, ...) - no node_modules needed
# at runtime. Required by Contents/Resources/Cocoon/... in the shipped .app.
# Fatal for the same reason: a missing Bootstrap artifact must fail the build,
# not produce a .app that launches into degraded mode.
Build "Source/Bootstrap/Implementation/Cocoon/Main.ts" \
	--ESBuild Configuration/ESBuild/Bootstrap.js

#!/usr/bin/env bash

# Cocoon Run Script - Development Mode (Rest compile + watch)

RestBinary="${RestBinary:-}"

if [ -z "$RestBinary" ]; then
	if [ -x ../../Target/debug/Rest ]; then
		RestBinary="../../Target/debug/Rest"
	elif [ -x ../../Target/release/Rest ]; then
		RestBinary="../../Target/release/Rest"
	elif command -v Rest >/dev/null 2>&1; then
		RestBinary="Rest"
	fi
fi

if [ -z "$RestBinary" ]; then
	printf 'no Rest executable found (cargo build -p Rest, or set RestBinary)\n' >&2
	exit 1
fi

# Build configuration files
"$RestBinary" Compile \
	--Input Source/Configuration \
	--Output Configuration \
	--Module esmodule \
	--Target esnext \
	--Generated \
	--Exclude "node_modules,.d.ts,ESBuild"

# Build TypeScript source files with watch mode
"$RestBinary" Watch \
	--Input Source \
	--Output Target \
	--Module esmodule \
	--Target esnext

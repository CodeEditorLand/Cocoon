#!/usr/bin/env bash

# Cocoon Run Script - Development Mode
# Based on Wind's successful patterns

# Build configuration files
Build "Source/Configuration/**/*.{ts,json}" \
	--ESBuild Source/ESBuild.ts

# Build TypeScript source files with watch mode
Build "Source/**/*.ts" \
	--ESBuild Configuration/ESBuild/Target.js \
	--Watch

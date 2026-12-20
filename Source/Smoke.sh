#!/usr/bin/env bash
# Smoke.sh: build every Cocoon content variant, load-check the outputs, run the
# R1/R2/R3/R4/R5/R33 route smokes against the bundled Main.js, and write
# Target/receipts/Build.json.
set -euo pipefail

cd "$(dirname "$0")/.."

Tmp="$(mktemp -d)"
trap 'rm -rf "$Tmp"' EXIT

mkdir -p "$Tmp/vs/base/common" "$Tmp/vs/workbench/services/extensions/common" \
	"$Tmp/vs/workbench/api/common" "$Tmp/vs/workbench/api/node" "$Tmp/out" Target/receipts
: >"$Tmp/vs/workbench/api/node/extensionHostProcess.js"

# Self-contained stub Rest modules so Smoke.sh needs no sibling Rest build
# (R33 RunStdio loads VSBuffer/RPCProtocol/MainContext/ExtHostContext/
# extensionHostProtocol from LAND_VSCODE_OUT before the handshake).
printf '%s\n' \
	'export class VSBuffer {' \
	'  constructor(buffer) { this.buffer = buffer; }' \
	'  static wrap(value) { return new VSBuffer(Buffer.from(value)); }' \
	'  static fromString(value) { return new VSBuffer(Buffer.from(value, "utf8")); }' \
	'}' >"$Tmp/vs/base/common/buffer.js"
printf '%s\n' \
	'export class RPCProtocol {' \
	'  constructor(Passing) { this.Passing = Passing; }' \
	'}' >"$Tmp/vs/workbench/services/extensions/common/rpcProtocol.js"
printf '%s\n' \
	'export const MainContext = { MainThreadCommandsShape: "MainThreadCommandsShape" };' \
	'export const ExtHostContext = { ExtHostWorkspace: "ExtHostWorkspace" };' \
	>"$Tmp/vs/workbench/api/common/extHost.protocol.js"
printf '%s\n' \
	'export const MessageType = { Initialized: 0, Ready: 1, Terminate: 2 };' \
	'export const isMessageOfType = () => false;' \
	>"$Tmp/vs/workbench/services/extensions/common/extensionHostProtocol.js"

Main="Target/Bootstrap/Implementation/Cocoon/Main.js"
Child="Target/Bootstrap/Implementation/Cocoon/Child/Child.js"
Bridge="Target/Bridge/MainContext.js"
Hooks="Target/Hooks/Telemetry.js"

Rows="$Tmp/variants.tsv"
: >"$Rows"

build_bundle() {
	Variant="$1"
	Output="$2"
	Load="$3"
	LAND_COCOON_VARIANT="$Variant" LAND_COCOON_BUILD=Bundle bash Source/prepublishOnly.sh >/dev/null
	test -f "$Output"
	Bytes="$(wc -c <"$Output" | tr -d ' ')"
	node --check "$Output"
	Ok="true"
	case "$Load" in
	import)
		node -e "import('./$Output').then(() => {})" >/dev/null || Ok="false"
		;;
	main)
		if ! LAND_VSCODE_OUT="$Tmp" LandExtensionHost=None node "$Output" 2>/dev/null | grep -q 'hosting None'; then
			Ok="false"
		fi
		;;
	esac
	test "$Ok" = "true"
	printf '%s\t%s\t%s\t%s\ttrue\n' "$Variant" "Bundle" "$Output" "$Bytes" >>"$Rows"
}

build_bundle Main "$Main" main
build_bundle Child "$Child" import
build_bundle Bridge "$Bridge" import
build_bundle Hooks "$Hooks" import

LAND_COCOON_VARIANT=All LAND_COCOON_BUILD=Bundle bash Source/prepublishOnly.sh >/dev/null
for File in "$Main" "$Child" "$Bridge" "$Hooks"; do
	node --check "$File"
done
node -e "import('./$Child')" >/dev/null
node -e "import('./$Bridge')" >/dev/null
node -e "import('./$Hooks')" >/dev/null

RouteRows="$Tmp/routes.tsv"
: >"$RouteRows"

route_smoke() {
	Route="$1"
	Hosting="$2"
	Expect="$3"
	shift 3
	Code=0
	Output="$(env LAND_VSCODE_OUT="$Tmp" LAND_SHIM_EXIT_AFTER_MS=150 "$@" node "$Main" 2>&1)" || Code=$?
	Case="$Output"
	case "$Expect" in
	hosting)
		printf '%s' "$Output" | grep -q "hosting $Hosting" || Code=1
		;;
	esac
	test "$Code" -eq 0
	printf '%s\t%s\t%s\n' "$Route" "$Hosting" "$Code" >>"$RouteRows"
}

route_smoke R1 ServerChild hosting \
	LandRoute=R1 LandShell=Browser LandWorkbench=Server LandExtensionHost=ServerNode LandTransport=ServerWS LandCompile=Server
route_smoke R2 ServerChild hosting \
	LandRoute=R2 LandShell=Tauri LandWorkbench=Server LandExtensionHost=ServerNode LandTransport=ServerWS LandCompile=Server
route_smoke R3 CocoonInProcess run \
	LandRoute=R3 LandShell=Tauri LandWorkbench=Static LandExtensionHost=CocoonNode LandTransport=TauriIPC LandCompile=Static,ExtensionHost LAND_EXTHOST_SOCKET="$Tmp/r3.sock"
test ! -e "$Tmp/r3.sock"
route_smoke R4 None hosting \
	LandRoute=R4 LandShell=Tauri LandWorkbench=Static LandExtensionHost=None LandTransport=TauriIPC LandCompile=Static
route_smoke R5 CocoonInProcess run \
	LandRoute=R5 LandShell=Tauri LandWorkbench=Bundled LandExtensionHost=CocoonNode LandTransport=TauriChannel LandCompile=IPC LAND_EXTHOST_SOCKET="$Tmp/r5.sock"
test ! -e "$Tmp/r5.sock"
route_smoke R33 CocoonInProcess run \
	LandRoute=R33 LandShell=Node LandWorkbench=None LandExtensionHost=CocoonNode LandTransport=WebSocketDirect LandCompile=ExtensionHost LAND_VSCODE_OUT="$Tmp"

LAND_COCOON_VARIANT=All LAND_COCOON_BUILD=Source bash Source/prepublishOnly.sh >/dev/null

SourceFiles="$(find Target -name '*.js' | wc -l | tr -d ' ')"
SourceBytes="$(find Target -name '*.js' -exec wc -c {} + | tail -1 | awk '{print $1}')"
find Target -name '*.js' -exec node --check {} \;
node -e "import('./Configuration/Variants.js')" >/dev/null
node -e "import('./Target/Hooks/Telemetry.js')" >/dev/null

Receipt="Target/receipts/Build.json"
{
	printf '{\n  "Schema": "Build/0.1.0",\n  "Variants": [\n'
	First=1
	while IFS="$(printf '\t')" read -r Variant Build Output Bytes Ok; do
		if [ "$First" -eq 0 ]; then printf ',\n'; fi
		First=0
		printf '    { "Variant": "%s", "Build": "%s", "Output": "%s", "Bytes": %s, "Check": true, "Load": %s }' \
			"$Variant" "$Build" "$Output" "$Bytes" "$Ok"
	done <"$Rows"
	printf '\n  ],\n  "Source": { "Files": %s, "Bytes": %s, "Check": true, "Load": true },\n  "Routes": [\n' \
		"$SourceFiles" "$SourceBytes"
	First=1
	while IFS="$(printf '\t')" read -r Route Hosting Code; do
		if [ "$First" -eq 0 ]; then printf ',\n'; fi
		First=0
		printf '    { "Route": "%s", "Hosting": "%s", "Exit": %s }' "$Route" "$Hosting" "$Code"
	done <"$RouteRows"
	printf '\n  ]\n}\n'
} >"$Receipt"

node -e "const R=JSON.parse(require('fs').readFileSync('$Receipt','utf8')); if (R.Schema!=='Build/0.1.0'||R.Variants.length!==4||R.Routes.length!==6) process.exit(1)"
printf 'smoke ok: variants=%s source=%sB routes=%s receipt=%s\n' "$(wc -l <"$Rows" | tr -d ' ')" "$SourceBytes" "$(wc -l <"$RouteRows" | tr -d ' ')" "$Receipt"

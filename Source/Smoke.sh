#!/usr/bin/env bash
# Smoke.sh: build every Cocoon content variant, load-check the outputs, run the
# R1/R2/R3/R4/R5/R33 route smokes against the bundled Main.js, and write
# Target/receipts/Build.json.
set -euo pipefail

cd "$(dirname "$0")/.."

Tmp="$(mktemp -d)"
trap 'rm -rf "$Tmp"' EXIT

mkdir -p "$Tmp" "$Tmp/out" Target/receipts
cp -R Test/Fixtures/Rest/. "$Tmp/"

# Fixture Rest tree (Test/Fixtures/Rest): minimal VSBuffer, PersistentProtocol,
# RPCProtocol and a fixture extensionHostProcess that performs the full
# Ready -> InitData -> Initialized -> RPC handshake and writes the activation
# marker, so Smoke.sh needs no sibling Rest build.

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

printf '%s\n' '{"allExtensions":[],"myExtensions":[],"activationEvents":{},"versionId":1}' >"$Tmp/delta.json"

check_parity() {
	Base="$1"
	for Method in '$acceptConfigurationChanged' '$startExtensionHost' '$activateByEvent' '$deltaExtensions'; do
		grep -qx "$Method" "$Base-parity.txt"
	done
	grep -qx 'commit=dev' "$Base-init.txt"
	grep -qx 'version=1.118.0' "$Base-init.txt"
	grep -Eq '^parentPid=[0-9]+$' "$Base-init.txt"
}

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
	full)
		printf '%s' "$Output" | grep -q "vanilla extension host started" || Code=1
		;;
	esac
	test "$Code" -eq 0
	printf '%s\t%s\t%s\n' "$Route" "$Hosting" "$Code" >>"$RouteRows"
}

route_smoke R1 ServerChild hosting \
	LandRoute=R1 LandShell=Browser LandWorkbench=Server LandExtensionHost=ServerNode LandTransport=ServerWS LandCompile=Server
route_smoke R2 ServerChild hosting \
	LandRoute=R2 LandShell=Tauri LandWorkbench=Server LandExtensionHost=ServerNode LandTransport=ServerWS LandCompile=Server
route_smoke R3 CocoonInProcess full \
	LandRoute=R3 LandShell=Tauri LandWorkbench=Static LandExtensionHost=CocoonNode LandTransport=TauriIPC LandCompile=Static,ExtensionHost LAND_EXTHOST_SOCKET="$Tmp/r3.sock" LAND_SHIM_EXIT_AFTER_MS=1200 LAND_DRIVE_DELAY_MS=0 LAND_ACTIVATION_MARKER="$Tmp/r3-activated.txt" LAND_HANDSHAKE_MARKER="$Tmp/r3-handshake.txt" LAND_EXTENSION_DELTA_FILE="$Tmp/delta.json" LAND_PARITY_MARKER="$Tmp/r3-parity.txt" LAND_INIT_MARKER="$Tmp/r3-init.txt"
test "$(cat "$Tmp/r3-activated.txt")" = "*"
test "$(cat "$Tmp/r3-handshake.txt")" = "initialized"
check_parity "$Tmp/r3"
test ! -e "$Tmp/r3.sock"
route_smoke R4 None hosting \
	LandRoute=R4 LandShell=Tauri LandWorkbench=Static LandExtensionHost=None LandTransport=TauriIPC LandCompile=Static
route_smoke R5 CocoonInProcess full \
	LandRoute=R5 LandShell=Tauri LandWorkbench=Bundled LandExtensionHost=CocoonNode LandTransport=TauriChannel LandCompile=IPC LAND_EXTHOST_SOCKET="$Tmp/r5.sock" LAND_SHIM_EXIT_AFTER_MS=1200 LAND_DRIVE_DELAY_MS=0 LAND_ACTIVATION_MARKER="$Tmp/r5-activated.txt" LAND_HANDSHAKE_MARKER="$Tmp/r5-handshake.txt" LAND_EXTENSION_DELTA_FILE="$Tmp/delta.json" LAND_PARITY_MARKER="$Tmp/r5-parity.txt" LAND_INIT_MARKER="$Tmp/r5-init.txt"
test "$(cat "$Tmp/r5-activated.txt")" = "*"
test "$(cat "$Tmp/r5-handshake.txt")" = "initialized"
check_parity "$Tmp/r5"
test ! -e "$Tmp/r5.sock"
route_smoke R33 CocoonInProcess full \
	LandRoute=R33 LandShell=Node LandWorkbench=None LandExtensionHost=CocoonNode LandTransport=WebSocketDirect LandCompile=ExtensionHost LAND_VSCODE_OUT="$Tmp" LAND_SHIM_EXIT_AFTER_MS=1200 LAND_DRIVE_DELAY_MS=0 LAND_ACTIVATION_MARKER="$Tmp/r33-activated.txt" LAND_HANDSHAKE_MARKER="$Tmp/r33-handshake.txt" LAND_EXTENSION_DELTA_FILE="$Tmp/delta.json" LAND_PARITY_MARKER="$Tmp/r33-parity.txt" LAND_INIT_MARKER="$Tmp/r33-init.txt"
test "$(cat "$Tmp/r33-activated.txt")" = "*"
test "$(cat "$Tmp/r33-handshake.txt")" = "initialized"
check_parity "$Tmp/r33"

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

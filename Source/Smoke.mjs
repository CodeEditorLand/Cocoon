// Smoke.mjs: build every Cocoon content variant, load-check the outputs, run
// the R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes against the bundled Main.js, and write
// Target/receipts/Build.json. Node script (no extra .sh) so Gate::Shell
// ShellAllowlist only sees the allowed prepublishOnly.sh.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const Root = path.resolve(import.meta.dirname, "..");

process.chdir(Root);

const Tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cocoon-smoke-"));

// `LAND_EXTHOST_SOCKET` is a Unix-domain socket file on POSIX and a named pipe
// (`\\.\pipe\...`) on Windows (see `Source/Protocol/Socket.ts` `PipePath`). The
// pipe name embeds the unique temp-dir token so concurrent smoke runs do not
// collide, mirroring the per-run temp directory used on POSIX.
const SocketPath = (Name) =>
	process.platform === "win32"
		? `\\\\.\\pipe\\land-exthost-smoke-${path.basename(Tmp)}-${Name}`
		: path.join(Tmp, `${Name}.sock`);

const Fail = (Message, Output = "") => {
	throw new Error(
		`smoke failed: ${Message}${Output ? `\n${String(Output).trim()}` : ""}`,
	);
};

const Run = (Command, Args, Env = {}, AllowFailure = false) => {
	const Result = spawnSync(Command, Args, {
		cwd: Root,
		encoding: "utf8",
		env: { ...process.env, ...Env },
		stdio: ["ignore", "pipe", "pipe"],
	});

	const Output = `${Result.stdout ?? ""}${Result.stderr ?? ""}`;

	if (!AllowFailure && (Result.error || Result.status !== 0)) {
		Fail(
			`${Command} ${Args.join(" ")} exited ${Result.status ?? "null"}`,
			`${Result.error ?? ""}${Output}`,
		);
	}

	return { Output, Status: Result.status ?? 1 };
};

const CheckNode = (File) => {
	Run("node", ["--check", File]);
};

const ImportModule = (File) => {
	Run("node", ["-e", `import('./${File}').then(() => {})`]);
};

const Build = (Variant, Mode) => {
	Run("sh", ["Source/prepublishOnly.sh"], {
		LAND_COCOON_BUILD: Mode,
		LAND_COCOON_VARIANT: Variant,
	});
};

const CheckParity = (Base) => {
	const Methods = fs
		.readFileSync(`${Base}-parity.txt`, "utf8")
		.split("\n")
		.filter((Line) => Line.length > 0);

	for (const Method of [
		"$acceptConfigurationChanged",
		"$startExtensionHost",
		"$activateByEvent",
		"$deltaExtensions",
	]) {
		if (!Methods.includes(Method)) {
			Fail(
				`parity missing ${Method} in ${Base}-parity.txt`,
				Methods.join("\n"),
			);
		}
	}

	const Init = fs
		.readFileSync(`${Base}-init.txt`, "utf8")
		.split("\n")
		.filter((Line) => Line.length > 0);

	for (const Expected of ["commit=dev", "version=1.118.0"]) {
		if (!Init.includes(Expected)) {
			Fail(
				`init missing ${Expected} in ${Base}-init.txt`,
				Init.join("\n"),
			);
		}
	}

	if (!Init.some((Line) => /^parentPid=[0-9]+$/.test(Line))) {
		Fail(
			`init missing numeric parentPid in ${Base}-init.txt`,
			Init.join("\n"),
		);
	}
};

const Main = "Target/Bootstrap/Implementation/Cocoon/Main.js";

const Child = "Target/Bootstrap/Implementation/Cocoon/Child/Child.js";

const Bridge = "Target/Bridge/MainContext.js";

const Hooks = "Target/Hooks/Telemetry.js";

const Variants = [];

const Routes = [];

const BuildBundle = (Variant, Output, Load) => {
	Build(Variant, "Bundle");

	if (!fs.existsSync(Output)) Fail(`missing ${Output}`);

	const Bytes = fs.statSync(Output).size;

	CheckNode(Output);

	let Ok = true;

	if (Load === "import") {
		try {
			ImportModule(Output);
		} catch {
			Ok = false;
		}
	} else if (Load === "main") {
		if (
			!Run(
				"node",
				[Output],
				{ LAND_VSCODE_OUT: Tmp, LandExtensionHost: "None" },
				true,
			).Output.includes("hosting None")
		)
			Ok = false;
	}

	if (!Ok) Fail(`load check failed for ${Output}`);

	Variants.push({
		Build: "Bundle",
		Bytes,
		Check: true,
		Load: true,
		Output,
		Variant,
	});
};

const RouteSmoke = (Route, Hosting, Expect, Env) => {
	const Result = Run(
		"node",
		[Main],
		{ LAND_SHIM_EXIT_AFTER_MS: "150", LAND_VSCODE_OUT: Tmp, ...Env },
		true,
	);

	let Code = Result.Status;

	if (Expect === "hosting" && !Result.Output.includes(`hosting ${Hosting}`)) {
		Code = 1;
	}

	if (
		Expect === "full" &&
		!Result.Output.includes("vanilla extension host started")
	) {
		Code = 1;
	}

	if (Code !== 0) Fail(`route ${Route} (${Hosting}) failed`, Result.Output);

	Routes.push({ Exit: Code, Hosting, Route });
};

const FullRoute = (Base, Env, Hosting = "CocoonInProcess") => {
	RouteSmoke(Base.Route, Hosting, "full", Env);

	if (fs.readFileSync(`${Base.Base}-activated.txt`, "utf8") !== "*") {
		Fail(`${Base.Route} activation marker mismatch`);
	}

	if (
		fs.readFileSync(`${Base.Base}-handshake.txt`, "utf8") !== "initialized"
	) {
		Fail(`${Base.Route} handshake marker mismatch`);
	}

	CheckParity(Base.Base);

	// On Windows `Base.Socket` is a named pipe, which has no filesystem entry;
	// `existsSync` is false whether or not the pipe is still open.
	if (Base.Socket && fs.existsSync(Base.Socket)) {
		Fail(`${Base.Route} socket not cleaned: ${Base.Socket}`);
	}
};

try {
	fs.mkdirSync(path.join(Tmp, "out"), { recursive: true });

	fs.mkdirSync("Target/receipts", { recursive: true });

	fs.cpSync("Test/Fixtures/Rest", Tmp, { recursive: true });

	// Fixture Rest tree (Test/Fixtures/Rest): minimal VSBuffer, PersistentProtocol,
	// RPCProtocol, ESM package.json and a fixture extensionHostProcess that
	// performs the full Ready -> InitData -> Initialized -> RPC handshake and
	// writes the activation marker, so Smoke.mjs needs no sibling Rest build.

	BuildBundle("Main", Main, "main");

	BuildBundle("Child", Child, "import");

	BuildBundle("Bridge", Bridge, "import");

	BuildBundle("Hooks", Hooks, "import");

	Build("All", "Bundle");

	for (const File of [Main, Child, Bridge, Hooks]) CheckNode(File);

	ImportModule(Child);

	ImportModule(Bridge);

	ImportModule(Hooks);

	fs.writeFileSync(
		path.join(Tmp, "delta.json"),
		'{"allExtensions":[],"myExtensions":[],"activationEvents":{},"versionId":1}\n',
	);

	RouteSmoke("R1", "ServerChild", "hosting", {
		LandCompile: "Server",
		LandExtensionHost: "ServerNode",
		LandRoute: "R1",
		LandShell: "Browser",
		LandTransport: "ServerWS",
		LandWorkbench: "Server",
	});

	RouteSmoke("R2", "ServerChild", "hosting", {
		LandCompile: "Server",
		LandExtensionHost: "ServerNode",
		LandRoute: "R2",
		LandShell: "Tauri",
		LandTransport: "ServerWS",
		LandWorkbench: "Server",
	});

	FullRoute(
		{
			Base: path.join(Tmp, "r3"),
			Route: "R3",
			Socket: SocketPath("r3"),
		},
		{
			LAND_ACTIVATION_MARKER: path.join(Tmp, "r3-activated.txt"),
			LAND_DRIVE_DELAY_MS: "0",
			LAND_EXTENSION_DELTA_FILE: path.join(Tmp, "delta.json"),
			LAND_EXTHOST_SOCKET: SocketPath("r3"),
			LAND_HANDSHAKE_MARKER: path.join(Tmp, "r3-handshake.txt"),
			LAND_INIT_MARKER: path.join(Tmp, "r3-init.txt"),
			LAND_PARITY_MARKER: path.join(Tmp, "r3-parity.txt"),
			LAND_SHIM_EXIT_AFTER_MS: "1200",
			LandCompile: "Static,ExtensionHost",
			LandExtensionHost: "CocoonNode",
			LandRoute: "R3",
			LandShell: "Tauri",
			LandTransport: "TauriIPC",
			LandWorkbench: "Static",
		},
	);

	RouteSmoke("R4", "None", "hosting", {
		LandCompile: "Static",
		LandExtensionHost: "None",
		LandRoute: "R4",
		LandShell: "Tauri",
		LandTransport: "TauriIPC",
		LandWorkbench: "Static",
	});

	FullRoute(
		{
			Base: path.join(Tmp, "r5"),
			Route: "R5",
			Socket: SocketPath("r5"),
		},
		{
			LAND_ACTIVATION_MARKER: path.join(Tmp, "r5-activated.txt"),
			LAND_DRIVE_DELAY_MS: "0",
			LAND_EXTENSION_DELTA_FILE: path.join(Tmp, "delta.json"),
			LAND_EXTHOST_SOCKET: SocketPath("r5"),
			LAND_HANDSHAKE_MARKER: path.join(Tmp, "r5-handshake.txt"),
			LAND_INIT_MARKER: path.join(Tmp, "r5-init.txt"),
			LAND_PARITY_MARKER: path.join(Tmp, "r5-parity.txt"),
			LAND_SHIM_EXIT_AFTER_MS: "1200",
			LandCompile: "IPC",
			LandExtensionHost: "CocoonNode",
			LandRoute: "R5",
			LandShell: "Tauri",
			LandTransport: "TauriChannel",
			LandWorkbench: "Bundled",
		},
	);

	FullRoute(
		{ Base: path.join(Tmp, "r33"), Route: "R33" },
		{
			LAND_ACTIVATION_MARKER: path.join(Tmp, "r33-activated.txt"),
			LAND_DRIVE_DELAY_MS: "0",
			LAND_EXTENSION_DELTA_FILE: path.join(Tmp, "delta.json"),
			LAND_HANDSHAKE_MARKER: path.join(Tmp, "r33-handshake.txt"),
			LAND_INIT_MARKER: path.join(Tmp, "r33-init.txt"),
			LAND_PARITY_MARKER: path.join(Tmp, "r33-parity.txt"),
			LAND_SHIM_EXIT_AFTER_MS: "1200",
			LandCompile: "ExtensionHost",
			LandExtensionHost: "CocoonNode",
			LandRoute: "R33",
			LandShell: "Node",
			LandTransport: "WebSocketDirect",
			LandWorkbench: "None",
		},
	);

	FullRoute(
		{ Base: path.join(Tmp, "r10"), Route: "R10" },
		{
			LAND_ACTIVATION_MARKER: path.join(Tmp, "r10-activated.txt"),
			LAND_DRIVE_DELAY_MS: "0",
			LAND_EXTENSION_DELTA_FILE: path.join(Tmp, "delta.json"),
			LAND_HANDSHAKE_MARKER: path.join(Tmp, "r10-handshake.txt"),
			LAND_INIT_MARKER: path.join(Tmp, "r10-init.txt"),
			LAND_PARITY_MARKER: path.join(Tmp, "r10-parity.txt"),
			LAND_SHIM_EXIT_AFTER_MS: "1200",
			LandCompile: "Static,ExtensionHostWorker",
			LandExtensionHost: "WebWorker",
			LandRoute: "R10",
			LandShell: "Tauri",
			LandTransport: "TauriIPC",
			LandWorkbench: "Static",
		},
		"WebWorker",
	);

	FullRoute(
		{
			Base: path.join(Tmp, "r30"),
			Route: "R30",
			Socket: SocketPath("r30"),
		},
		{
			LAND_ACTIVATION_MARKER: path.join(Tmp, "r30-activated.txt"),
			LAND_DRIVE_DELAY_MS: "0",
			LAND_EXTENSION_DELTA_FILE: path.join(Tmp, "delta.json"),
			LAND_EXTHOST_SOCKET: SocketPath("r30"),
			LAND_HANDSHAKE_MARKER: path.join(Tmp, "r30-handshake.txt"),
			LAND_INIT_MARKER: path.join(Tmp, "r30-init.txt"),
			LAND_PARITY_MARKER: path.join(Tmp, "r30-parity.txt"),
			LAND_SHIM_EXIT_AFTER_MS: "1200",
			LandCompile: "Static,ExtensionHost",
			LandExtensionHost: "CocoonNode",
			LandRoute: "R30",
			LandShell: "Tauri",
			LandTransport: "TauriIPC",
			LandWorkbench: "Embedded",
		},
	);

	RouteSmoke("R31", "None", "hosting", {
		LandCompile: "Static",
		LandExtensionHost: "None",
		LandRoute: "R31",
		LandShell: "Tauri",
		LandTransport: "TauriIPC",
		LandWorkbench: "Embedded",
	});

	Build("All", "Source");

	const GeneratedDir = "Configuration/Generated";

	const GeneratedFiles = fs.existsSync(GeneratedDir)
		? fs
				.readdirSync(GeneratedDir)
				.filter((Entry) => !Entry.startsWith("."))
				.sort()
		: [];

	if (GeneratedFiles.length !== 0) {
		Fail(
			`Configuration/Generated polluted after Source build: ${GeneratedFiles.join(", ")}`,
		);
	}

	const JsFiles = [];

	const Walk = (Dir) => {
		for (const Entry of fs.readdirSync(Dir, { withFileTypes: true })) {
			const Full = path.join(Dir, Entry.name);

			if (Entry.isDirectory()) {
				if (Entry.name !== "node_modules") Walk(Full);
			} else if (Entry.name.endsWith(".js")) {
				JsFiles.push(Full);
			}
		}
	};

	Walk("Target");

	JsFiles.sort();

	const SourceBytes = JsFiles.reduce(
		(Total, File) => Total + fs.statSync(File).size,
		0,
	);

	for (const File of JsFiles) CheckNode(File);

	ImportModule("Configuration/Variants.js");

	ImportModule("Target/Hooks/Telemetry.js");

	fs.writeFileSync(
		"Target/receipts/Build.json",
		JSON.stringify(
			{
				Routes,
				Schema: "Build/0.0.1",
				Source: {
					Bytes: SourceBytes,
					Check: true,
					Files: JsFiles.length,
					Load: true,
				},
				Variants,
			},
			null,
			2,
		) + "\n",
	);

	const Parsed = JSON.parse(
		fs.readFileSync("Target/receipts/Build.json", "utf8"),
	);

	if (
		Parsed.Schema !== "Build/0.0.1" ||
		Parsed.Variants.length !== 4 ||
		Parsed.Routes.length !== 9
	) {
		Fail("receipt shape mismatch");
	}

	console.log(
		`smoke ok: variants=${Parsed.Variants.length} source=${SourceBytes}B routes=${Parsed.Routes.length} receipt=Target/receipts/Build.json`,
	);
} finally {
	fs.rmSync(Tmp, { force: true, recursive: true });
}

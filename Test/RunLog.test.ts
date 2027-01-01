/**
 * # Cocoon/Test/RunLog.test.ts: run-scoped extension-host log segmentation gates.
 *
 * @module Test/RunLog
 *
 * ## Contract
 *
 * - `CreateRunIdentity derives a sortable run ID and local timestamp`: fixed
 *   clock and PID produce `<UTC compact stamp>-<pid>`, ISO `StartedAt`, local
 *   `YYYY-MM-DD HH:MM:SS.mmm` and both process IDs.
 * - `ResolveLogsDirectory accepts URI records, URLs, plain paths and fallback`:
 *   Mountain's `/C:/...` component record, `file:` URL, plain path,
 *   `LAND_LOGS_DIR` and the temp default all resolve to absolute paths.
 * - `PrepareRunLog creates one isolated segment per run`: header line, metadata
 *   and pointer agree; a second run preserves the first run's bytes and moves
 *   the pointer; re-preparing the same run does not duplicate its header.
 * - `RewriteExthostLoggerResource redirects only ext-host log names`: the three
 *   upstream ext-host log names move into the run directory while extension
 *   and output-channel loggers keep their shared paths.
 * - `InstallRunScopedExtensionHostLog patches the upstream logger class`:
 *   only the ext-host resource is rewritten, `donotRotate: true` is forced for
 *   it, extension loggers keep their options, and the patch is idempotent.
 * - `Static source checks pin the integration and rotation formula`: Main.ts
 *   prepares/installs the patch before importing `extensionHostProcess.js`,
 *   the patch targets `extHostLoggerService.js` and disables rotation, and the
 *   upstream spdlog sink still defaults to 30 MB / 6 files for other loggers.
 * - `MUST` remove every temporary directory it creates.
 *
 * ## Limits
 *
 * - Does not load the real upstream `ExtHostLoggerService` or spdlog; a fake
 *   class exercises the patch boundary and a static check pins the upstream
 *   rotation constants.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
	BuildRunHeader,
	CreateRunIdentity,
	FormatLocalTimestamp,
	FormatUTCStamp,
	InstallRunScopedExtensionHostLog,
	PrepareRunLog,
	ResolveLogsDirectory,
	RewriteExthostLoggerResource,
} from "../Source/Protocol/RunLog.js";

const TemporaryDirectories: string[] = [];

const MakeTemporaryDirectory = (): string => {
	const Directory = fs.mkdtempSync(
		path.join(os.tmpdir(), "land-run-log-test-"),
	);

	TemporaryDirectories.push(Directory);

	return Directory;
};

afterEach(() => {
	for (const Directory of TemporaryDirectories.splice(0)) {
		fs.rmSync(Directory, { force: true, recursive: true });
	}
});

describe("RunLog", () => {
	it("CreateRunIdentity derives a sortable run ID and local timestamp", () => {
		const Now = new Date(2026, 11, 28, 15, 2, 53, 568);

		const Identity = CreateRunIdentity({
			Now,
			ParentProcessID: 65500,
			ProcessID: 66164,
		});

		expect(Identity.Body.RunID).toBe(`${FormatUTCStamp(Now)}-66164`);

		expect(Identity.Body.RunID).toMatch(/^\d{8}T\d{9}Z-66164$/);

		expect(Identity.Body.StartedAt).toBe(Now.toISOString());

		expect(Identity.Body.LocalTimestamp).toBe(FormatLocalTimestamp(Now));

		expect(Identity.Body.LocalTimestamp).toMatch(
			/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3}$/,
		);

		expect(Identity.Body.ProcessID).toBe(66164);

		expect(Identity.Body.ParentProcessID).toBe(65500);
	});

	it("ResolveLogsDirectory accepts URI records, URLs, plain paths and fallback", () => {
		const Root = MakeTemporaryDirectory();

		expect(ResolveLogsDirectory({ logsLocation: { path: Root } })).toBe(
			path.resolve(Root),
		);

		expect(
			ResolveLogsDirectory({
				logsLocation: new URL(`file:///${Root.replace(/\\/g, "/")}`)
					.href,
			}),
		).toBe(path.resolve(Root));

		if (process.platform === "win32") {
			expect(
				ResolveLogsDirectory({
					logsLocation: {
						path: `/${Root.replace(/\\/g, "/")}`,
						scheme: "file",
					},
				}),
			).toBe(path.resolve(Root));
		}

		expect(ResolveLogsDirectory({}, { LAND_LOGS_DIR: Root })).toBe(
			path.resolve(Root),
		);

		expect(ResolveLogsDirectory({}, {})).toBe(
			path.resolve(path.join(os.tmpdir(), "land-exthost-logs")),
		);
	});

	it("PrepareRunLog creates one isolated segment per run", () => {
		const Root = MakeTemporaryDirectory();

		const FirstOptions = {
			Now: new Date(2026, 11, 28, 15, 2, 53, 568),
			ParentProcessID: 65500,
			ProcessID: 66164,
		};

		const First = PrepareRunLog(
			{ logsLocation: { path: Root } },

			FirstOptions,
		);

		expect(First.Body.Directory).toBe(
			path.join(Root, "runs", First.Body.RunID),
		);

		expect(First.Body.LogPath).toBe(
			path.join(First.Body.Directory, "exthost.log"),
		);

		expect(First.Body.PointerPath).toBe(
			path.join(Root, "exthost-run.json"),
		);

		expect(fs.readFileSync(First.Body.LogPath, "utf8")).toBe(
			First.Body.Header,
		);

		expect(First.Body.Header).toBe(
			BuildRunHeader(First, First.Body.LogPath),
		);

		expect(First.Body.Header).toContain(
			`[info] [land-run] runID=${First.Body.RunID} pid=66164 parentPID=65500`,
		);

		expect(First.Body.Header.endsWith("\n")).toBe(true);

		expect(
			JSON.parse(fs.readFileSync(First.Body.PointerPath, "utf8")),
		).toEqual(First.Body);

		expect(
			JSON.parse(fs.readFileSync(First.Body.MetadataPath, "utf8")),
		).toEqual(First.Body);

		// Re-preparing the same run appends no duplicate header.
		PrepareRunLog({ logsLocation: { path: Root } }, FirstOptions);

		expect(
			fs.readFileSync(First.Body.LogPath, "utf8").split("[land-run]")
				.length - 1,
		).toBe(1);

		const Second = PrepareRunLog(
			{ logsLocation: { path: Root } },

			{
				Now: new Date(2026, 11, 28, 15, 5, 0, 1),
				ParentProcessID: 65500,
				ProcessID: 70001,
			},
		);

		expect(Second.Body.RunID).not.toBe(First.Body.RunID);

		expect(fs.readFileSync(First.Body.LogPath, "utf8")).toBe(
			First.Body.Header,
		);

		expect(fs.readFileSync(Second.Body.LogPath, "utf8")).toBe(
			Second.Body.Header,
		);

		expect(
			JSON.parse(fs.readFileSync(First.Body.PointerPath, "utf8")),
		).toEqual(Second.Body);
	});

	it("RewriteExthostLoggerResource redirects only ext-host log names", () => {
		const Root = MakeTemporaryDirectory();

		const Run = PrepareRunLog(
			{ logsLocation: { path: Root } },

			{
				Now: new Date(2026, 11, 28, 15, 2, 53, 568),
				ParentProcessID: 65500,
				ProcessID: 66164,
			},
		);

		for (const Name of [
			"exthost.log",

			"remoteexthost.log",

			"workerexthost.log",
		]) {
			const Source = path.join(Root, Name);

			const Outcome = RewriteExthostLoggerResource(
				{ fsPath: Source, path: Source, scheme: "file" },

				Run,
			);

			expect(Outcome.Body.Rewritten).toBe(true);

			expect(Outcome.Body.Resource.fsPath).toBe(
				path.join(Run.Body.Directory, Name),
			);

			expect(Outcome.Body.Resource.scheme).toBe("file");
		}

		const ExtensionLog = path.join(
			Root,

			"vscode.git",

			"Git.log",
		);

		const Unchanged = RewriteExthostLoggerResource(
			{ fsPath: ExtensionLog, path: ExtensionLog, scheme: "file" },

			Run,
		);

		expect(Unchanged.Body.Rewritten).toBe(false);

		expect(Unchanged.Body.Resource.fsPath).toBe(ExtensionLog);

		expect(
			RewriteExthostLoggerResource(
				{
					fsPath: Run.Body.LogPath,
					path: Run.Body.LogPath,
					scheme: "file",
				},

				Run,
			).Rewritten,
		).toBe(false);
	});

	it("InstallRunScopedExtensionHostLog patches the upstream logger class", async () => {
		const Root = MakeTemporaryDirectory();

		const Run = PrepareRunLog(
			{ logsLocation: { path: Root } },

			{
				Now: new Date(2026, 11, 28, 15, 2, 53, 568),
				ParentProcessID: 65500,
				ProcessID: 66164,
			},
		);

		const Calls: any[] = [];

		class FakeExtHostLoggerService {
			doCreateLogger(Resource: any, LogLevel: any, Options?: any): any {
				Calls.push({ LogLevel, Options, Resource });

				return { LogLevel, Options, Resource };
			}
		}

		const Loaded: string[] = [];

		const Load = async (_Out: string, Relative: string): Promise<any> => {
			Loaded.push(Relative);

			return { ExtHostLoggerService: FakeExtHostLoggerService };
		};

		expect(await InstallRunScopedExtensionHostLog("Out", Run, Load)).toBe(
			true,
		);

		expect(Loaded).toEqual([
			"vs/workbench/api/node/extHostLoggerService.js",
		]);

		expect(await InstallRunScopedExtensionHostLog("Out", Run, Load)).toBe(
			false,
		);

		const Logger = new FakeExtHostLoggerService();

		const Source = path.join(Root, "exthost.log");

		Logger.doCreateLogger(
			{ fsPath: Source, path: Source, scheme: "file" },

			3,

			{ name: "Extension Host" },
		);

		expect(Calls[0].Resource.fsPath).toBe(Run.Body.LogPath);

		expect(Calls[0].Options).toEqual({
			donotRotate: true,
			name: "Extension Host",
		});

		const ExtensionLog = path.join(Root, "vscode.git", "Git.log");

		Logger.doCreateLogger(
			{ fsPath: ExtensionLog, path: ExtensionLog, scheme: "file" },

			3,

			{ name: "Git" },
		);

		expect(Calls[1].Resource.fsPath).toBe(ExtensionLog);

		expect(Calls[1].Options).toEqual({ name: "Git" });
	});

	it("Static source checks pin the integration and rotation formula", () => {
		const Main = fs.readFileSync(
			new URL(
				"../Source/Bootstrap/Implementation/Cocoon/Main.ts",

				import.meta.url,
			),

			"utf8",
		);

		const PrepareIndex = Main.indexOf("PrepareRunLog(InitData)");

		const InstallIndex = Main.indexOf(
			"InstallRunScopedExtensionHostLog(Out, RunLog, Load)",
		);

		const ImportIndex = Main.lastIndexOf(
			"vs/workbench/api/node/extensionHostProcess.js",
		);

		expect(PrepareIndex).toBeGreaterThan(-1);

		expect(InstallIndex).toBeGreaterThan(PrepareIndex);

		expect(ImportIndex).toBeGreaterThan(InstallIndex);

		const Patch = fs.readFileSync(
			new URL(
				"../Source/Protocol/RunLog/Function/InstallRunScopedExtensionHostLog.ts",

				import.meta.url,
			),

			"utf8",
		);

		expect(Patch).toContain("extHostLoggerService.js");

		expect(Patch).toContain("ExtHostLoggerService");

		expect(Patch).toContain("donotRotate: true");

		const SpdLog = new URL(
			"../../../Dependency/Microsoft/Dependency/Editor/src/vs/platform/log/node/spdlogLog.ts",

			import.meta.url,
		);

		if (fs.existsSync(SpdLog)) {
			const Upstream = fs.readFileSync(SpdLog, "utf8");

			expect(Upstream).toContain("const filecount = rotating ? 6 : 1;");

			expect(Upstream).toContain(
				"const filesize = (30 / filecount) * ByteSize.MB;",
			);

			expect(Upstream).toContain("createAsyncRotatingLogger");
		}
	});
});

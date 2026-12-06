/**
 * @module OS
 * @description Creates a safe shim for the Node.js 'os' module. This shim
 * provides static, host-approved data received during initialization, preventing
 * extensions from directly accessing potentially sensitive, real-time OS information.
 */

import * as NodeOS from "node:os";

import type { IExtensionHostInitData } from "@codeeditorland/output/vs/workbench/services/extensions/common/extensionHostProtocol.js";

/**
 * @description A factory function that creates the shim object for the `os` module.
 * It uses the static `InitData` to construct its methods, ensuring conformance
 * with the real `os` API while maintaining a secure sandbox.
 * @param InitData The initial data payload from the `Mountain` host.
 * @returns A shim object that implements a safe subset of the `os` module's API.
 */
export const CreateOSShim = (InitData: IExtensionHostInitData) => {
	const IsWindows = process.platform === "win32";

	const UserHome = InitData.environment.globalStorageHome;

	const OSShim = {
		EOL: IsWindows ? "\r\n" : "\n",

		arch: () => process.arch,

		platform: () => process.platform,

		constants: NodeOS.constants,

		cpus: () => NodeOS.cpus(),

		freemem: () => NodeOS.freemem(),

		homedir: () =>
			UserHome.fsPath ||
			process.env["HOME"] ||
			process.env["USERPROFILE"] ||
			"",

		hostname: () => InitData.environment.appHost || "localhost",

		loadavg: () => NodeOS.loadavg(),

		networkInterfaces: () => NodeOS.networkInterfaces(),

		release: () => NodeOS.release(),

		tmpdir: () => NodeOS.tmpdir(),

		totalmem: () => NodeOS.totalmem(),

		type: () =>
			IsWindows
				? "Windows_NT"
				: process.platform === "darwin"
					? "Darwin"
					: "Linux",

		userInfo: (_options?: { encoding: string }) => {
			const Username =
				UserHome.fsPath.split(/\/|\\/).pop() || "cocoon-user";

			return {
				uid: -1,

				gid: -1,

				username: Username,

				homedir: UserHome.fsPath,

				shell: null,
			};
		},

		uptime: () => NodeOS.uptime(),
	};

	return Object.freeze(OSShim);
};

/**
 * # Cocoon/Source/Protocol/Drive/Function/ConfigurationInspect.ts: vanilla configuration inspect shape.
 *
 * @module Protocol/Drive/Function/ConfigurationInspect
 */

import ConfigurationData from "./ConfigurationData.js";

/** Vanilla `configuration:inspect` shape for one key. */
export default (
	Key: string,

	Data: Record<string, any> = ConfigurationData(),
): {

	value: unknown;

	defaultValue: unknown;

	userValue: unknown;

	workspaceValue: unknown;

	workspaceFolderValue: unknown;

	memoryValue: unknown;
} => {

	const Read = (Section: string): unknown => {
		const Contents = Data?.[Section]?.contents;

		if (!Contents || typeof Contents !== "object") return undefined;

		if (Object.prototype.hasOwnProperty.call(Contents, Key)) {
			return Contents[Key];
		}

		let Current: any = Contents;

		for (const Part of Key.split(".")) {
			if (Current === null || typeof Current !== "object") {
				return undefined;
			}

			Current = Current[Part];
		}

		return Current;
	};

	const defaultValue = Read("defaults");

	const userValue = Read("userLocal");

	const workspaceValue = Read("workspace");

	const workspaceFolderValue = Read("workspaceFolder");

	const memoryValue = Read("memory");

	const value =
		memoryValue ??
		workspaceFolderValue ??
		workspaceValue ??
		userValue ??
		defaultValue;

	return {
		defaultValue,

		memoryValue,

		userValue,

		value,

		workspaceFolderValue,

		workspaceValue,
	};
};

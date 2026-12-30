/**
 * # Cocoon/Source/Protocol/MainContext/Function/NormalizeToolRecord.ts: normalizes one Mountain getTools record.
 *
 * @module Protocol/MainContext/Function/NormalizeToolRecord
 */

/**
 * Normalizes one Mountain `getTools` record into the ext-host `$getTools` DTO
 * shape (`ExtHostLanguageModelTools` keys tools by `id` and renders
 * `modelDescription`; Mountain's typed `LanguageModelToolInformation` uses
 * `name`/`description`).
 */
export default (Tool: any): any => {

	if (!Tool || typeof Tool !== "object") return Tool;

	const ID = Tool.id ?? Tool.name ?? Tool.Name ?? "";

	const Source: any =
		Tool.source && typeof Tool.source === "object"
			? { ...Tool.source }

			: { label: "", type: "extension" };

	if (Source.type === "extension" && !Source.extensionId) {
		Source.extensionId = { value: "" };
	}

	return {
		...Tool,

		displayName: Tool.displayName ?? Tool.name ?? ID,

		id: ID,

		inputSchema: Tool.inputSchema ?? Tool.InputSchema ?? {},

		modelDescription:
			Tool.modelDescription ?? Tool.description ?? Tool.Description ?? "",

		source: Source,

		tags: Array.isArray(Tool.tags) ? Tool.tags : [],
	};
};

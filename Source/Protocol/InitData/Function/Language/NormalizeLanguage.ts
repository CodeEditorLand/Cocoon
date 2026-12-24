/**
 * # Cocoon/Source/Protocol/InitData/Function/Language/NormalizeLanguage.ts: locale normalization used by `environment.appLanguage`.
 *
 * @module Protocol/InitData/Function/Language/NormalizeLanguage
 */

/** Locale normalization used by `environment.appLanguage`; mirrors Mountain. */
export default (Value: unknown): string => {
	const Raw = typeof Value === "string" ? Value.trim() : "";

	if (Raw.length === 0) return "en";

	const WithoutEncoding = Raw.split(".")[0] ?? "";

	const WithoutModifier = WithoutEncoding.split("@")[0] ?? "";

	const Normalized = WithoutModifier.replace(/_/g, "-").toLowerCase();

	if (Normalized.length === 0 || Normalized === "c" || Normalized === "posix")
		return "en";

	if (Normalized === "en" || Normalized.startsWith("en-")) return "en";

	if (Normalized === "zh" || Normalized.startsWith("zh-")) {
		return Normalized.includes("hant") || /-(tw|hk|mo)$/.test(Normalized)
			? "zh-tw"
			: "zh-cn";
	}

	if (Normalized === "pt-br") return "pt-br";

	return Normalized.split("-")[0] || "en";
};

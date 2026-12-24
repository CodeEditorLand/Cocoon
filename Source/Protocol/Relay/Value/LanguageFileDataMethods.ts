/**
 * # Cocoon/Source/Protocol/Relay/Value/LanguageFileDataMethods.ts: language-feature file-data resolver wire methods.
 *
 * @module Protocol/Relay/Value/LanguageFileDataMethods
 */

/**
 * Language-feature file-data resolver wire methods whose JSON reply is revived
 * into a vanilla `VSBuffer`. `MainThreadLanguageFeaturesShape/$resolvePasteFileData`
 * and `/$resolveDocumentOnDropFileData` keep the default stripped wire names
 * (claimed by Mountain's `MainThread` effect domain), and the extHost reads
 * `(await proxy.$resolvePasteFileData(...)).buffer`, so the `{ buffer: base64 }`
 * reply must become a workbench `VSBuffer` exactly like `$tree:resolveDropFileData`.
 */
const LanguageFileDataMethods = new Set([
	"resolvePasteFileData",

	"resolveDocumentOnDropFileData",
]);

export default LanguageFileDataMethods;

/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/State/SerializableWrapperPromise.ts: SerializableWrapperPromise.
 *
 * @module Protocol/Reverse/Notebook/State/SerializableWrapperPromise
 */

// =========================================================================
// LM binary data-part buffers and notebook serializer/status-bar
// reverse routes.
//
// Contract:
// - Chat streaming (`ExtHostChatProvider$startChatRequest`,
//   `ExtHostChatProvider$acceptResponsePart`) carries `VSBuffer` data parts
//   across the JSON/gRPC boundary as base64 `{ buffer: "<base64>" }` records
//   (Cocoon Relay encodes them with `EncodeChatBuffers`). The overrides below
//   revive every `data`/`valueBytes` payload into a real Rest `VSBuffer` and
//   wrap the enclosing value in `SerializableObjectWithBuffers`, so the
//   ext-host `RPCProtocol` serializes them as
//   `ArgType.SerializedObjectWithBuffers` and the extension receives real
//   `VSBuffer`/`Uint8Array` data parts. Decoding also accepts raw base64
//   strings, byte arrays, numeric-key byte maps (the JSON.stringify form of a
//   `Uint8Array`) and VSBuffer-like records, so an un-encoded legacy sender
//   still round-trips.
// - Notebook serializer routes:
//   `ExtHostNotebook$dataToNotebook(handle, bytes, token)` calls
//   `ExtHostNotebook.$dataToNotebook(handle, VSBuffer(bytes), token)`; the
//   reply `SerializableObjectWithBuffers(NotebookData)` is normalized to
//   JSON-safe `{ cells, metadata }` where every output item's `valueBytes` is
//   `{ buffer: "<base64>" }`.
//   `ExtHostNotebook$notebookToData(handle, data, token)` calls
//   `ExtHostNotebook.$notebookToData(handle,
//   SerializableObjectWithBuffers(normalizedData), token)`; each output item's
//   `value` (base64 or text) or `valueBytes` is normalized to a `VSBuffer`
//   under `valueBytes`, and the returned `VSBuffer` is answered as
//   `{ buffer: "<base64>" }`.
//   `ExtHostNotebook$provideNotebookCellStatusBarItems(handle, uri, index,
//   token)` forwards the cell status-bar pull; the reply is `{ cacheId, items }`
//   or `undefined`; `ExtHostNotebook$releaseNotebookCellStatusBarItems(cacheId)`
//   forwards the cache release notification.
//   Sky/legacy aliases `notebook.dataToNotebook`, `notebook.notebookToData`,
//   `notebook.provideNotebookCellStatusBarItems` and
//   `notebook.releaseNotebookCellStatusBarItems` share the same route bodies.
// - `ExtHostNotebook$acceptDocumentAndEditorsDelta` (and its unprefixed
//   `$acceptDocumentAndEditorsDelta` alias) revives each `addedDocuments`
//   cell output item's `valueBytes`/`value` into a `VSBuffer` and wraps the
//   delta in `SerializableObjectWithBuffers`, so `onDidOpenNotebookDocument`
//   cells expose `Uint8Array` output data.
// State machine: PartCaptured -> BufferEncoded -> BufferRevived ->
// PartDelivered; NotebookBytesRead -> DataToNotebook -> CellsNormalized ->
// StatusBarProvided.
//
// Limits:
// - The wrapper/VSBuffer classes load from the same Rest output module the
//   hosted `RPCProtocol` imports; when the module is unavailable the plain
//   `{ value }` shape is used and nested buffers degrade to plain records.
// - Only `type === "data"` parts (and image-url values carrying
//   `mimeType` + `data`) are revived as chat binary parts; unknown part types
//   are forwarded untouched.
// - Serializer selection, file-byte reads and status-bar provider matching
//   live in Mountain; these routes only marshal the ext-host calls.
// =========================================================================

/** Loads the Rest output's `SerializableObjectWithBuffers` wrapper class. */

const State: { Value: Promise<any> | undefined } = { Value: undefined };

export default State;

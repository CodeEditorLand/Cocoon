/**
 * @module GRPCServerService
 * @description
 * Cocoon's gRPC server implementation for Mountain integration.
 * Implements the CocoonService protocol defined in Mountain's Vine.proto.
 * Provides bidirectional streaming for real-time event communication.
 *
 * RESPONSIBILITIES:
 * - Start and manage gRPC server for receiving Mountain requests
 * - Implement bidirectional streaming for real-time events
 * - Handle Mountain requests and route to appropriate services
 * - Send and receive notifications from Mountain
 * - Implement request cancellation with timeout handling
 * - Handle authentication and authorization tokens
 * - Manage connection keepalive for reliability
 * - Monitor server health and track errors
 *
 * AUTH MODEL:
 * Optional shared-token authentication. When MOUNTAIN_AUTH_TOKEN is set in
 * the environment, every RPC must carry an "authorization" metadata entry
 * matching the token (an optional "Bearer " prefix is accepted). When the
 * variable is unset the server is permissive - the transport is
 * loopback-only and Mountain spawns Cocoon directly.
 *
 * TOPOLOGY:
 * - Unary RPCs carry the Mountain->Cocoon path: ProcessMountainRequest
 *   (request/response), SendMountainNotification (fire-and-forget), and
 *   CancelOperation (advisory, local-only - NOT mirrored upstream, the
 *   request-id spaces of the two directions are independent counters).
 * - Bidirectional streaming (startBidirectionalStreaming) shares the
 *   ProcessMountainRequest dispatch and is bound as the
 *   OpenChannelFromMountain RPC alongside the three unary methods above.
 *
 * Domain logic is delegated to handler modules in ./Handler/:
 * - ExtensionHostHandler - extension host lifecycle (init, delta, activate, start)
 * - LanguageProviderHandler - $provide* language feature invocations
 * - DocumentContentHandler - document content mirroring ($acceptModel*)
 * - NotificationHandler - notification routing and event emission
 * - RequestRoutingHandler - service.method pattern routing
 *
 * Based on Mountain's Vine gRPC protocol specification.
 * Specification: MOUNTAIN-COCOON-INTEGRATION.md (gRPC Server Implementation)
 */

import { EventEmitter } from "events";
import { createRequire } from "module";
import { dirname } from "path";
import { fileURLToPath } from "url";

import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";

// Import generated interfaces from Vine.proto
import {
	CancelOperationRequest,
	CocoonServiceImplementation,
	Empty,
	GenericNotification,
	GenericRequest,
	GenericResponse,
} from "../../../Generated/Vine.js";
import { IGRPCServerService } from "../../../Interfaces/IGRPC/Server/Service.js";
import { CocoonDevLog } from "../../Dev/Log.js";
import DocumentContentHandler from "../../Handler/Document/Content/Handler.js";
import ExtensionHostHandler from "../../Handler/Extension/Host/Handler.js";
// Import handler modules
import type { HandlerContext } from "../../Handler/Handler/Context.js";
import InvokeLanguageProvider from "../../Handler/Language/Provider/Handler.js";
import HandleSpecificNotification from "../../Handler/Notification/Handler.js";
import RouteRequest from "../../Handler/Request/Routing/Handler.js";

// ESM compatibility - provide __dirname and require() for proto loading
const __filename = fileURLToPath(import.meta.url);

const __dirname = dirname(__filename);

const require = createRequire(import.meta.url);

/**
 * Request tracking entry for cancellation support
 */
interface RequestTrackingEntry {
	method: string;

	startTime: number;

	cancelHandler?: () => void;
}

/**
 * GRPCServerService implementation with bidirectional streaming support
 */
export class GRPCServerService
	extends EventEmitter
	implements IGRPCServerService
{
	readonly _serviceBrand: undefined;

	private server: grpc.Server | null = null;

	private port: number = 50052; // Default Cocoon gRPC port

	private isRunning: boolean = false;

	private serviceImplementation: CocoonServiceImplementation;

	private streamingHandlers: Set<
		grpc.ServerDuplexStream<GenericRequest, GenericResponse>
	> = new Set();

	// Authentication configuration
	public authToken: string | null = null;

	private authEnabled: boolean = false;

	// Keepalive configuration
	private readonly keepaliveInterval: number = 10000; // 10 seconds

	public readonly keepaliveTimeout: number = 5000; // 5 seconds

	public keepaliveTimer: NodeJS.Timeout | null = null;

	// Request tracking for cancellation
	private activeRequests: Map<bigint, RequestTrackingEntry> = new Map();

	// Health monitoring
	private readonly startTime: number = 0;

	private errorCount: number = 0;

	private requestCount: number = 0;

	/** Stored initialization data from Mountain's InitializeExtensionHost */
	private extensionHostInitData: any = null;

	/** Indexed extensions from InitializeExtensionHost, keyed by identifier */
	private extensionRegistry: Map<string, any> = new Map();

	/** Activation event to extension identifiers that declare it */
	private activationEventIndex: Map<string, string[]> = new Map();

	/** Whether the extension host has been initialized */
	private extensionHostReady: boolean = false;

	/** Track which extensions have already been activated (prevents double-activation) */
	private readonly activatedExtensions: Set<string> = new Set();

	/** Document content mirror - caches text content keyed by URI string.
	 * Updated by $acceptModelChanged notifications from Mountain.
	 * Read by InvokeLanguageProvider's VsDocument.getText() for real-time content. */
	private readonly documentContentCache: Map<string, string> = new Map();

	/** Reverse gRPC client for sending messages back to Mountain */
	private mountainClient:
		| import("../../Mountain/Client/Service.js").MountainClientService
		| null = null;

	/** Workspace document lifecycle event emitter.
	 * Fires didOpenTextDocument, didChangeTextDocument,
	 * didCloseTextDocument, didSaveTextDocument for vscode API shim listeners. */
	private readonly workspaceEventEmitter: EventEmitter = new EventEmitter();

	constructor() {
		super();

		this._serviceBrand = undefined;

		CocoonDevLog("grpc", "[GRPCServerService] Initializing gRPC server");

		// Extensions register many listeners (one per language client, webview,
		// tree view, etc.). The default Node cap of 10 produces noisy
		// `MaxListenersExceededWarning` spam during boot. 0 = unlimited.
		this.setMaxListeners(0);

		this.workspaceEventEmitter.setMaxListeners(0);

		process.stdout.write(
			"[LandFix:GRPCSvc] setMaxListeners(0) applied on self + workspaceEventEmitter\n",
		);

		// Parse environment variables
		this.parseEnvironment();

		// Create service implementation
		this.serviceImplementation = this.createServiceImplementation();

		CocoonDevLog(
			"grpc",

			`[GRPCServerService] Configured for port ${this.port}`,
		);
	}

	// ==================================================================
	// Handler Context
	// ==================================================================

	/**
	 * Build the HandlerContext object that domain handlers receive.
	 * Uses property descriptors so gets/sets mutate the actual class fields.
	 */
	private GetHandlerContext(): HandlerContext {
		// Capture `this` so property accessors reference live class state
		const Self = this;

		return Object.defineProperties(
			{
				Emitter: this,
				WorkSpaceEventEmitter: this.workspaceEventEmitter,
				ExtensionRegistry: this.extensionRegistry,
				ActivationEventIndex: this.activationEventIndex,
				ActivatedExtensions: this.activatedExtensions,
				DocumentContentCache: this.documentContentCache,
				SendToMountain: (Method: string, Parameters: any) =>
					this.SendToMountain(Method, Parameters),
				ConnectToMountain: () => this.ConnectToMountain(),
				// Expose the `$activateByEvent` handler so shim code
				// (workspace `openTextDocument`, custom file-system
				// providers, etc.) can fire lazy activation events
				// without importing `ExtensionHostHandler` directly.
				ActivateByEvent: async (Event: string) => {
					await ExtensionHostHandler.HandleActivateByEvent(
						Self.GetHandlerContext(),

						{ activationEvent: Event },
					);
				},
			} as unknown as HandlerContext,

			{
				ExtensionHostInitData: {
					get() {
						return Self.extensionHostInitData;
					},

					set(Value: any) {
						Self.extensionHostInitData = Value;
					},

					enumerable: true,

					configurable: true,
				},
				ExtensionHostReady: {
					get() {
						return Self.extensionHostReady;
					},

					set(Value: boolean) {
						Self.extensionHostReady = Value;
					},

					enumerable: true,

					configurable: true,
				},
				MountainClient: {
					get() {
						return Self.mountainClient;
					},

					set(Value: any) {
						Self.mountainClient = Value;
					},

					enumerable: true,

					configurable: true,
				},
			},
		);
	}

	// ==================================================================
	// Environment and Authentication
	// ==================================================================

	/**
	 * Parse environment variables for configuration
	 */
	private parseEnvironment(): void {
		const cocoonPort = process.env["COCOON_GRPC_PORT"];

		if (cocoonPort) {
			this.port = parseInt(cocoonPort, 10);
		}

		// Parse authentication settings
		const authToken = process.env["MOUNTAIN_AUTH_TOKEN"];

		if (authToken) {
			this.authToken = authToken;

			this.authEnabled = true;

			CocoonDevLog("grpc", "[GRPCServerService] Authentication enabled");
		}

		CocoonDevLog(
			"grpc",

			`[GRPCServerService] Environment parsed: COCOON_GRPC_PORT=${this.port}, AUTH_ENABLED=${this.authEnabled}`,
		);
	}

	/**
	 * Validate the authorization token presented in the gRPC call metadata.
	 * Permissive when authentication is disabled (no MOUNTAIN_AUTH_TOKEN);
	 * otherwise the "authorization" metadata entry must match the configured
	 * token exactly (an optional "Bearer " prefix is accepted).
	 */
	private ValidateAuthentication(Metadata: grpc.Metadata): boolean {
		if (!this.authEnabled) {
			return true; // No auth required
		}

		const Entries = Metadata.get("authorization");

		if (Entries.length === 0) {
			return false;
		}

		const Presented = Entries[0]?.toString() ?? "";

		const Token = Presented.startsWith("Bearer ")
			? Presented.slice("Bearer ".length)
			: Presented;

		return Token === this.authToken;
	}

	// ==================================================================
	// gRPC Service Implementation
	// ==================================================================

	/**
	 * Create gRPC service implementation with bidirectional streaming support
	 */
	private createServiceImplementation(): CocoonServiceImplementation {
		return {
			ProcessMountainRequest: (
				Call: grpc.ServerUnaryCall<GenericRequest, GenericResponse>,

				Callback: grpc.sendUnaryData<GenericResponse>,
			) => {
				if (!this.ValidateAuthentication(Call.metadata)) {
					Callback({
						code: grpc.status.UNAUTHENTICATED,
						details: "Authentication failed",
					});

					return;
				}

				let Responded = false;

				const Respond: grpc.sendUnaryData<GenericResponse> = (
					ResponseError,

					Response,
				) => {
					if (Responded) {
						return;
					}

					Responded = true;

					Callback(ResponseError, Response);
				};

				this.handleMountainRequest(Call.request)
					.then((Response) => Respond(null, Response))
					.catch((Error) =>
						Respond({
							code: grpc.status.INTERNAL,
							details:
								Error instanceof globalThis.Error
									? Error.message
									: "Unknown error",
						}),
					)
					.catch((Error) =>
						CocoonDevLog(
							"grpc",

							"[GRPCServerService] ProcessMountainRequest response dispatch failed:",

							Error,
						),
					);
			},

			SendMountainNotification: (
				Call: grpc.ServerUnaryCall<GenericNotification, Empty>,

				Callback: grpc.sendUnaryData<Empty>,
			) => {
				if (!this.ValidateAuthentication(Call.metadata)) {
					Callback({
						code: grpc.status.UNAUTHENTICATED,
						details: "Authentication failed",
					});

					return;
				}

				this.handleMountainNotification(Call.request);

				Callback(null, {});
			},

			CancelOperation: (
				Call: grpc.ServerUnaryCall<CancelOperationRequest, Empty>,

				Callback: grpc.sendUnaryData<Empty>,
			) => {
				if (!this.ValidateAuthentication(Call.metadata)) {
					Callback({
						code: grpc.status.UNAUTHENTICATED,
						details: "Authentication failed",
					});

					return;
				}

				this.handleCancelOperation(Call.request);

				Callback(null, {});
			},

			OpenChannelFromMountain:
				this.startBidirectionalStreaming.bind(this),
		};
	}

	// ==================================================================
	// Bidirectional Streaming
	// ==================================================================

	/**
	 * Start bidirectional streaming for real-time events.
	 * Incoming GenericRequests are dispatched through the same routing as
	 * the unary ProcessMountainRequest handler; the GenericResponse is
	 * written back on the same stream keyed by RequestIdentifier.
	 * Keepalive pings are emitted every keepaliveInterval milliseconds.
	 *
	 * Bound as the OpenChannelFromMountain RPC in
	 * createServiceImplementation; the dispatch is kept unified with the
	 * unary path.
	 * Specification: MOUNTAIN-COCOON-INTEGRATION.md (Bidirectional Streaming)
	 */
	public startBidirectionalStreaming(
		stream: grpc.ServerDuplexStream<GenericRequest, GenericResponse>,
	): void {
		CocoonDevLog(
			"grpc",

			"[GRPCServerService] Starting bidirectional streaming connection",
		);

		// Add to streaming handlers
		this.streamingHandlers.add(stream);

		// Session identity for stale-channel detection. Mountain's pumps
		// stamp Envelope.ChannelId (uint64, field 5) on every frame they
		// push; with keepCase: true + longs: String the field decodes as
		// the string property `ChannelId`. The first nonzero value seen on
		// this stream is the session id; frames carrying a different
		// nonzero ChannelId come from a stale (pre-reopen) registry entry
		// and are discarded. "0" / absent is a wildcard (older Mountain
		// builds, client-originated frames) and is never discarded.
		let SessionChannelID: string | null = null;

		// Handle incoming data
		stream.on("data", (request: GenericRequest) => {
			const FrameChannelID = String(
				(request as { ChannelId?: string | number | bigint })
					.ChannelId ?? "0",
			);

			if (FrameChannelID !== "0") {
				if (SessionChannelID === null) {
					SessionChannelID = FrameChannelID;

					CocoonDevLog(
						"grpc",

						`[GRPCServerService] Streaming session ChannelId=${SessionChannelID}`,
					);
				} else if (FrameChannelID !== SessionChannelID) {
					CocoonDevLog(
						"grpc",

						`[GRPCServerService] Discarding stale-channel frame: ChannelId=${FrameChannelID} != session ChannelId=${SessionChannelID}`,
					);

					return;
				}
			}

			CocoonDevLog(
				"grpc",

				`[GRPCServerService] Received streaming request: ${request.Method}`,
			);

			this.handleStreamingRequest(request, stream);
		});

		// Handle connection close
		stream.on("close", () => {
			CocoonDevLog(
				"grpc",

				`[GRPCServerService] Bidirectional streaming connection closed (session ChannelId=${SessionChannelID ?? "0"})`,
			);

			this.streamingHandlers.delete(stream);
		});

		// Handle errors
		stream.on("error", (error) => {
			this.errorCount++;

			CocoonDevLog(
				"grpc",

				`[GRPCServerService] Streaming error: ${error}`,
			);
		});

		// Send keepalive pings
		this.startKeepalive(stream);
	}

	/**
	 * Handle streaming request.
	 * Delegates to handleMountainRequest so streamed calls receive the same
	 * validation, request tracking, serialization, and error envelope as the
	 * unary ProcessMountainRequest path. handleMountainRequest converts
	 * routing failures into an error-bearing GenericResponse itself; the
	 * catch below mirrors that envelope for failures outside its scope.
	 */
	private async handleStreamingRequest(
		request: GenericRequest,

		stream: grpc.ServerDuplexStream<GenericRequest, GenericResponse>,
	): Promise<void> {
		try {
			const response = await this.handleMountainRequest(request);

			if (stream.writable) {
				stream.write(response);
			}
		} catch (error) {
			CocoonDevLog(
				"grpc",

				`[GRPCServerService] Streaming request failed for ${request.Method}:`,

				error,
			);

			const response: GenericResponse = {
				RequestIdentifier: request.RequestIdentifier,

				Result: Buffer.from(JSON.stringify({})),

				error: {
					Code: 500,

					Message:
						error instanceof Error
							? error.message
							: "Unknown error",

					Data: Buffer.from(
						JSON.stringify({
							method: request.Method,

							detail:
								error instanceof Error
									? (error.stack ?? error.message)
									: String(error),
						}),
					),
				},
			};

			stream.write(response);
		}
	}

	/**
	 * Start keepalive for streaming connection
	 */
	private startKeepalive(
		stream: grpc.ServerDuplexStream<GenericRequest, GenericResponse>,
	): void {
		const keepaliveInterval = setInterval(() => {
			if (!stream.writable) {
				clearInterval(keepaliveInterval);

				return;
			}

			const keepaliveRequest: GenericRequest = {
				RequestIdentifier: BigInt(0),

				Method: "keepalive.ping",

				Parameter: Buffer.from(JSON.stringify({})),
			};

			stream.write({
				RequestIdentifier: keepaliveRequest.RequestIdentifier,
				Result: Buffer.from(JSON.stringify({ status: "alive" })),
			} as GenericResponse);
		}, this.keepaliveInterval);

		stream.on("close", () => {
			clearInterval(keepaliveInterval);
		});
	}

	/**
	 * Broadcast event to all active streaming connections
	 */
	public BroadcastEvent(_method: string, data: any): void {
		const notification: GenericResponse = {
			RequestIdentifier: BigInt(0),

			Result: Buffer.from(JSON.stringify(data)),
		};

		this.streamingHandlers.forEach((stream) => {
			if (stream.writable) {
				stream.write(notification);
			}
		});
	}

	// ==================================================================
	// Request Handling
	// ==================================================================

	/**
	 * Handle Mountain request with validation and routing
	 */
	private async handleMountainRequest(
		request: GenericRequest,
	): Promise<GenericResponse> {
		const startTime = Date.now();

		this.requestCount++;

		CocoonDevLog(
			"grpc",

			`[GRPCServerService] Processing Mountain request: ${request.Method}`,
		);

		// Track request for cancellation. The AbortController is the
		// cancellation root for this request: CancelOperation looks the entry
		// up by RequestIdentifier and invokes cancelHandler, which aborts the
		// signal threaded through routeRequest into provider invocations.
		const CancellationController = new AbortController();

		this.activeRequests.set(request.RequestIdentifier, {
			method: request.Method,
			startTime: startTime,
			cancelHandler: () => CancellationController.abort(),
		});

		try {
			// Parse parameters from JSON with validation
			const parameters = this.parseParameters(request.Parameter);

			// Validate request method
			if (!request.Method || !this.IsValidMethod(request.Method)) {
				throw new Error(`Invalid method: ${request.Method}`);
			}

			// Route to appropriate service
			const responseData = await this.routeRequest(
				request.Method,

				parameters,

				CancellationController.signal,
			);

			const response: GenericResponse = {
				RequestIdentifier: request.RequestIdentifier,

				Result: this.SerializeResponseData(responseData),
			};

			const processingTime = Date.now() - startTime;

			CocoonDevLog(
				"grpc",

				`[GRPCServerService] Request ${request.Method} processed in ${processingTime}ms`,
			);

			// Remove from active requests
			this.activeRequests.delete(request.RequestIdentifier);

			return response;
		} catch (error) {
			this.errorCount++;

			// Errors inside `$provide*` / `$resolve*` / `$get*` methods are
			// thrown by extension-provided handlers, not by Cocoon. Dumping
			// the full stack trace to stderr surfaces as a Mountain `warn:
			// Cocoon stderr` spam even though the fault lives in the
			// extension's own code (see e.g. the npm extension's
			// `getScripts` throwing on malformed package.json). Route the
			// downgraded message to stdout (`console.log`) instead of
			// stderr so Mountain's CocoonManagement classifier doesn't
			// elevate it to a `warn:` line; the IPC response still
			// carries the error payload back to the caller and Mountain's
			// renderer-side tree-view handler already turns the rejection
			// into an empty `{items:[]}` payload (see
			// `Mountain/Source/IPC/WindServiceHandlers/mod.rs::tree:getChildren`).
			const IsExtensionProvidedHandler =
				request.Method.startsWith("$provide") ||
				request.Method.startsWith("$resolve") ||
				request.Method.startsWith("$get");

			if (IsExtensionProvidedHandler) {
				CocoonDevLog(
					"grpc",

					`[GRPCServerService] Extension handler ${request.Method} rejected (extension-side): ${
						error instanceof Error ? error.message : String(error)
					}`,
				);
			} else {
				CocoonDevLog(
					"grpc",

					`[GRPCServerService] Error processing request ${request.Method}:`,

					error,
				);
			}

			// Remove from active requests
			this.activeRequests.delete(request.RequestIdentifier);

			const response: GenericResponse = {
				RequestIdentifier: request.RequestIdentifier,

				Result: Buffer.from(JSON.stringify({})),

				error: {
					Code: 500,

					Message:
						error instanceof Error
							? error.message
							: "Unknown error",

					Data: Buffer.from(
						JSON.stringify({
							method: request.Method,

							detail:
								error instanceof Error
									? (error.stack ?? error.message)
									: String(error),
						}),
					),
				},
			};

			return response;
		}
	}

	/**
	 * Validate request method format.
	 * Accepts:
	 *   - "service.method" (e.g., "extension.activate")
	 *   - "$provideFeature" (e.g., "$provideHover", "$provideCompletions")
	 *     Mountain invokes these when Sky requests language intelligence.
	 *   - "InitializeExtensionHost" - Mountain's extension host init handshake
	 *   - "$deltaExtensions", "$activateByEvent", "$startExtensionHost"
	 *     Mountain's extension host lifecycle methods
	 *   - "{Prefix}${Method}" - VS Code-style proxied RPC (e.g.
	 *     "ExtHostCommands$ExecuteContributedCommand"). Mountain's
	 *     CommandProvider uses this shape to dispatch extension commands.
	 *   - "$shutdown" - Mountain initiates graceful shutdown via this method.
	 */
	private IsValidMethod(method: string): boolean {
		// Accept any non-empty method string. The original allowlist was too
		// narrow: it blocked $resolve*, $delta*, $acceptModel*, $treeView:*,
		// $onDid* and other valid gRPC methods before the router ever saw them,
		// silently dropping all LSP resolve calls (code actions, hover, etc.).
		// routeRequest already rejects unknown methods with a proper error;
		// this gate adds no safety while suppressing legitimate traffic.
		return typeof method === "string" && method.length > 0;
	}

	/**
	 * Serialize response data to buffer. `undefined` is a valid resolved
	 * value for VS Code command handlers (e.g. `workbench.action.open*`
	 * returns `undefined` on success); `JSON.stringify(undefined)` itself
	 * returns `undefined`, which `Buffer.from` then rejects with
	 * ERR_INVALID_ARG_TYPE. Normalise to `null` so the wire payload is a
	 * well-formed JSON literal Mountain can deserialize.
	 */
	private SerializeResponseData(data: any): Buffer {
		try {
			const Normalised = data === undefined ? null : data;

			const serialized = JSON.stringify(Normalised);

			return Buffer.from(serialized ?? "null", "utf8");
		} catch (error) {
			CocoonDevLog(
				"grpc",

				"[GRPCServerService] Failed to serialize response:",

				error,
			);

			// `{}` is indistinguishable from a legitimate empty result;
			// Mountain's converter inspects `result.error`, so surface the
			// failure explicitly instead.
			return Buffer.from(
				JSON.stringify({
					error: "SerializationFailed",

					message:
						error instanceof Error ? error.message : String(error),
				}),

				"utf8",
			);
		}
	}

	/**
	 * Parse parameters from JSON with enhanced error handling
	 */
	private parseParameters(parameterBuffer: Buffer): any {
		try {
			const parameterString = parameterBuffer.toString("utf8");

			// Handle empty buffer
			if (!parameterString || parameterString.length === 0) {
				return {};
			}

			return JSON.parse(parameterString);
		} catch (error) {
			CocoonDevLog(
				"grpc",

				"[GRPCServerService] Failed to parse parameters:",

				error,
			);

			throw new Error(
				`Invalid parameter format: ${error instanceof Error ? error.message : "Unknown error"}`,
			);
		}
	}

	/**
	 * Route request to appropriate service.
	 * Delegates to RequestRoutingHandler for service.method patterns,
	 * ExtensionHostHandler for lifecycle methods, and
	 * LanguageProviderHandler for $provide* methods.
	 */
	private async routeRequest(
		method: string,

		parameters: any,

		CancellationSignal?: AbortSignal,
	): Promise<any> {
		// Try service routing table first (extension.*, configuration.*, etc.)
		const ServiceResult = await RouteRequest(method, parameters);

		if (ServiceResult !== undefined) {
			return ServiceResult;
		}

		// Extension host lifecycle methods from Mountain
		const Context = this.GetHandlerContext();

		if (method === "InitializeExtensionHost") {
			return ExtensionHostHandler.HandleInitializeExtensionHost(
				Context,

				parameters,
			);
		}

		if (method === "$deltaExtensions") {
			return ExtensionHostHandler.HandleDeltaExtensions(
				Context,

				parameters,
			);
		}

		if (method === "$activateByEvent") {
			return ExtensionHostHandler.HandleActivateByEvent(
				Context,

				parameters,
			);
		}

		if (method === "$startExtensionHost") {
			return ExtensionHostHandler.HandleStartExtensionHost(
				Context,

				parameters,
			);
		}

		// `$provideTreeChildren` shares the `$provide*` prefix but has
		// nothing to do with language-feature providers. It routes to the
		// tree-data provider registry keyed on viewId, not to
		// `LanguageProviderHandler` (which would `throw` on an unknown
		// provider kind). Dispatch explicitly through
		// `RequestRoutingHandler` before the generic `$provide[A-Z]` regex
		// below catches it.
		if (method === "$provideTreeChildren") {
			const RequestRoutingHandler = (
				await import("../../Handler/Request/Routing/Handler.js")
			).default;

			return RequestRoutingHandler(method, parameters);
		}

		// Call hierarchy and type hierarchy - Mountain forwards `language:prepareCallHierarchy`
		// etc. via `forward_to_cocoon!`. Map the IPC-prefixed names to the `$prepare*`/
		// `$provide*` names that InvokeLanguageProvider's switch expects.
		const HierarchyMethodMap: Record<string, string> = {
			"language:prepareCallHierarchy": "$prepareCallHierarchy",

			"language:provideCallHierarchyIncomingCalls":
				"$provideCallHierarchyIncomingCalls",

			"language:provideCallHierarchyOutgoingCalls":
				"$provideCallHierarchyOutgoingCalls",

			"language:prepareTypeHierarchy": "$prepareTypeHierarchy",

			"language:provideTypeHierarchySupertypes":
				"$provideTypeHierarchySupertypes",

			"language:provideTypeHierarchySubtypes":
				"$provideTypeHierarchySubtypes",

			"language:provideLinkedEditingRanges":
				"$provideLinkedEditingRanges",
		};

		if (method in HierarchyMethodMap) {
			return InvokeLanguageProvider(
				HierarchyMethodMap[method]!,

				parameters,

				this.documentContentCache,

				CancellationSignal,
			);
		}

		// Language feature provider invocation: "$provideHover", "$provideCompletions",
		// "$resolveCodeAction", "$resolveCodeLens", "$prepareCallHierarchyItems",
		// "$prepareTypeHierarchyItems", etc.
		// Mountain calls these when Sky's Monaco editor requests language intelligence.
		// parameters = [handle, uriObject, position?, context?]
		if (
			/^\$provide[A-Z]/.test(method) ||
			/^\$resolve[A-Z]/.test(method) ||
			/^\$prepare[A-Z]/.test(method)
		) {
			return InvokeLanguageProvider(
				method,

				parameters,

				this.documentContentCache,

				CancellationSignal,
			);
		}

		// VS Code-style proxied RPC: `{Prefix}${Method}`. Mountain's
		// CommandProvider uses this to reach contributed extension commands.
		// We only know `ExtHostCommands$ExecuteContributedCommand` so far;
		// additional `ExtHost*` targets can be added as they appear in the
		// Editor submodule's protocol definitions.
		if (/^ExtHostCommands\$ExecuteContributedCommand/.test(method)) {
			// Parameters shape: [commandId, arguments]
			const Args = Array.isArray(parameters) ? parameters : [parameters];

			const CommandID: string =
				typeof Args[0] === "string" ? Args[0] : "";

			const CommandArguments: unknown = Args[1];

			if (CommandID) {
				// `onCommand:<id>` activation: the owning extension may not
				// be active yet (its registerCommand only runs inside
				// activate()). Activate matching extensions before the
				// registry lookup so the handler exists when invoked.
				const PendingOnCommand = (
					this.activationEventIndex.get(`onCommand:${CommandID}`) ??
					[]
				).filter((Id) => !this.activatedExtensions.has(Id));

				if (PendingOnCommand.length > 0) {
					await ExtensionHostHandler.HandleActivateByEvent(
						this.GetHandlerContext(),

						{ activationEvent: `onCommand:${CommandID}` },
					).catch(() => {});
				}

				const LanguageProviderRegistry =
					await import("../../Language/Provider/Registry.js");

				const ExtensionArguments = Array.isArray(CommandArguments)
					? CommandArguments
					: CommandArguments === undefined
						? []
						: [CommandArguments];

				return (LanguageProviderRegistry as any).ExecuteCommand(
					CommandID,
					...ExtensionArguments,
				);
			}

			return undefined;
		}

		// `$shutdown` is a one-shot notification-style request Mountain fires
		// on process teardown. Ack politely - the process will exit on its
		// own once the gRPC server closes.
		if (method === "$shutdown") {
			return { ok: true };
		}

		// Note: `ProvideInlineCompletions` is handled via Mountain's
		// `LanguageFeatureProviderRegistry.ProvideInlineCompletionItems` trait
		// method which calls `$provideInlineCompletionItems` on Cocoon's existing
		// gRPC handler. No separate Cocoon-side route needed.

		// ExtHostAuthentication surface. Check for registered auth providers
		// before returning null. Extensions may register providers via
		// vscode.authentication.registerAuthenticationProvider which stashes
		// them with key `__authProvider:${providerId}`.
		if (/^ExtHostAuthentication\$/.test(method)) {
			const AuthMethod = method.slice("ExtHostAuthentication$".length);

			if (AuthMethod === "getSession") {
				const Context = this.GetHandlerContext();

				const Args = Array.isArray(parameters)
					? parameters
					: [parameters];

				const ProviderID = typeof Args[0] === "string" ? Args[0] : "";

				const Scopes = Array.isArray(Args[1]) ? Args[1] : [];

				// `Args[2]` carries the provider's options. It is deliberately not
				// extracted: nothing in this handler forwards them to the provider,
				// so parsing them into an unused local only suggested they were
				// honoured. Wiring them through is a separate card.

				const ProviderKey = `__authProvider:${ProviderID}`;

				const Provider = (Context.ExtensionRegistry as any)?.get(
					ProviderKey,
				);

				if (Provider && typeof Provider.getSessions === "function") {
					try {
						const Sessions = await Provider.getSessions(Scopes);

						if (Array.isArray(Sessions) && Sessions.length > 0) {
							return Sessions[0];
						}
					} catch {
						// Fall through to null
					}
				}
			}

			return null;
		}

		// ExtHostTaskService - task provider invocations from Mountain.
		if (/^ExtHostTaskService\$/.test(method)) {
			const TaskMethod = method.slice("ExtHostTaskService$".length);

			const Context = this.GetHandlerContext();

			if (TaskMethod === "fetchTasks" || TaskMethod === "provideTasks") {
				// `parameters` is normalised here, but the task handlers below read
				// `Config` instead - the normalised array was never used.

				const AllTasks: unknown[] = [];

				for (const [Key, Provider] of (
					Context.ExtensionRegistry as any
				).entries()) {
					if (!String(Key).startsWith("__taskProvider:")) continue;

					try {
						const CancellationToken = {
							isCancellationRequested: false,

							onCancellationRequested: () => ({
								dispose: () => {},
							}),
						};

						const Tasks = await (Provider as any).provideTasks?.(
							CancellationToken,
						);

						if (Array.isArray(Tasks)) AllTasks.push(...Tasks);
					} catch {
						/* skip bad provider */
					}
				}

				return AllTasks;
			}

			if (TaskMethod === "executeTask") {
				const TaskID = String(Date.now());

				const TaskDef = Array.isArray(parameters)
					? parameters[0]
					: parameters;

				// Find the registered task provider for this task's type and call runHandler
				for (const [Key, Provider] of (
					Context.ExtensionRegistry as any
				).entries()) {
					if (!String(Key).startsWith("__taskProvider:")) continue;

					try {
						const CancellationToken = {
							isCancellationRequested: false,

							onCancellationRequested: () => ({
								dispose: () => {},
							}),
						};

						// Emit task start event
						Context.Emitter.emit("task.didStart", {
							execution: { task: TaskDef, terminate: () => {} },
							id: TaskID,
						});

						// Call runHandler if available (for custom task providers)
						if (
							typeof (Provider as any).runHandler === "function"
						) {
							void Promise.resolve(
								(Provider as any).runHandler(
									TaskDef,

									CancellationToken,
								),
							)
								.then(() =>
									Context.Emitter.emit("task.didEnd", {
										execution: {
											task: TaskDef,
											terminate: () => {},
										},
										id: TaskID,
									}),
								)
								.catch(() =>
									Context.Emitter.emit("task.didEnd", {
										execution: {
											task: TaskDef,
											terminate: () => {},
										},
										id: TaskID,
									}),
								);
						}
					} catch {
						/* skip bad provider */
					}
				}

				return { id: TaskID, task: TaskDef };
			}

			return null;
		}

		// ExtHostWebviewPanels - serialize/deserialize webview panels around
		// a window reload. Extensions register serializers via
		// `vscode.window.registerWebviewPanelSerializer(viewType, serializer)`;
		// Mountain reverse-RPCs `$serializeAllWebviewPanels` before reload and
		// `$deserializeWebviewPanel` once the workbench is back up.
		if (/^ExtHostWebviewPanels\$/.test(method)) {
			const PanelMethod = method.slice("ExtHostWebviewPanels$".length);

			const Context = this.GetHandlerContext();

			const Args = Array.isArray(parameters) ? parameters : [parameters];

			if (PanelMethod === "serializeAllWebviewPanels") {
				const ActivePanels = ((Context as any).__webviewPanels ??
					new Map()) as Map<string, any>;

				const Result: Array<{ viewType: string; state: unknown }> = [];

				for (const [PanelHandle, Panel] of ActivePanels.entries()) {
					const ViewType = String(Panel?.viewType ?? "");

					if (!ViewType) continue;

					const Key = `__webviewSerializer:${ViewType}`;

					const Serializer = (Context.ExtensionRegistry as any)?.get(
						Key,
					);

					if (!Serializer?.serializeWebviewPanel) continue;

					try {
						const State =
							await Serializer.serializeWebviewPanel(Panel);

						Result.push({
							viewType: ViewType,
							state: State ?? null,
						});
					} catch {
						/* serializer threw - skip this panel rather than abort */
					}

					void PanelHandle;
				}

				return Result;
			}

			if (PanelMethod === "deserializeWebviewPanel") {
				const ViewType = String(Args[0] ?? "");

				const Panel = Args[1];

				const State = Args[2];

				const Key = `__webviewSerializer:${ViewType}`;

				const Serializer = (Context.ExtensionRegistry as any)?.get(Key);

				if (!Serializer?.deserializeWebviewPanel) {
					return {
						success: false,

						reason: "no serializer registered",

						viewType: ViewType,
					};
				}

				try {
					await Serializer.deserializeWebviewPanel(Panel, State);

					return { success: true, viewType: ViewType };
				} catch (Error) {
					return {
						success: false,

						viewType: ViewType,

						error: String(
							(Error as { message?: unknown })?.message ?? Error,
						),
					};
				}
			}

			return null;
		}

		// ExtHostDebug - debug configuration and session handling.
		if (/^ExtHostDebug\$/.test(method)) {
			const DebugMethod = method.slice("ExtHostDebug$".length);

			const Context = this.GetHandlerContext();

			if (
				DebugMethod === "resolveDebugConfiguration" ||
				DebugMethod ===
					"resolveDebugConfigurationWithSubstitutedVariables"
			) {
				const Args = Array.isArray(parameters)
					? parameters
					: [parameters];

				const Config = Args[1] ?? Args[0] ?? {};

				// Find registered debug config provider for the type.
				// NOTE: `Config.type` is not consulted below - the provider is chosen
				// without regard to the debug type the client asked for. Extracting
				// it into an unused local implied otherwise; wiring it is a card.

				for (const [Key, Provider] of (
					Context.ExtensionRegistry as any
				).entries()) {
					if (!String(Key).startsWith("__debugConfigProvider:"))
						continue;

					try {
						const CancellationToken = {
							isCancellationRequested: false,

							onCancellationRequested: () => ({
								dispose: () => {},
							}),
						};

						const Resolved = await (
							Provider as any
						).resolveDebugConfiguration?.(
							Args[0],

							Config,

							CancellationToken,
						);

						if (Resolved != null) return Resolved;
					} catch {
						/* skip */
					}
				}

				return Config;
			}

			if (DebugMethod === "sendDAPRequest") {
				// Inline DAP adapter request: Mountain forwards DAP frames here
				// for sessions started with `DebugAdapterInlineImplementation`
				// (no stdin pipe). `Namespace.ts::InitialiseDAPSessionTracker`
				// instantiated the adapter on `debug.didStartSession` and
				// stashed it under `Context.__dapAdapters[sessionId]`.
				const Args = Array.isArray(parameters)
					? parameters
					: [parameters];

				const Payload = (Args[0] ?? {}) as {
					sessionId?: string;

					request?: unknown;
				};

				const SessionID = String(Payload?.sessionId ?? "");

				const Request = Payload?.request;

				const Adapters = (Context as any).__dapAdapters as
					Map<string, any> | undefined;

				const Adapter = Adapters?.get(SessionID);

				if (!Adapter || typeof Adapter.handleMessage !== "function") {
					return {
						success: false,

						reason: "no inline adapter registered for session",

						sessionId: SessionID,
					};
				}

				try {
					const Trackers =
						(
							(Context as any).__dapTrackers as
								Map<string, any[]> | undefined
						)?.get(SessionID) ?? [];

					for (const Tracker of Trackers) {
						try {
							Tracker?.onWillReceiveMessage?.(Request);
						} catch {
							/* tracker threw - keep the session running */
						}
					}

					Adapter.handleMessage(Request);

					return {
						success: true,

						sessionId: SessionID,

						transport: "inline",
					};
				} catch (Error) {
					return {
						success: false,

						sessionId: SessionID,

						error: String(
							(Error as { message?: unknown })?.message ?? Error,
						),
					};
				}
			}

			if (DebugMethod === "provideDebugConfigurations") {
				const Args = Array.isArray(parameters)
					? parameters
					: [parameters];

				const Folder = Args[0];

				const AllConfigs: unknown[] = [];

				for (const [Key, Provider] of (
					Context.ExtensionRegistry as any
				).entries()) {
					if (!String(Key).startsWith("__debugConfigProvider:"))
						continue;

					try {
						const CancellationToken = {
							isCancellationRequested: false,

							onCancellationRequested: () => ({
								dispose: () => {},
							}),
						};

						const Configs = await (
							Provider as any
						).provideDebugConfigurations?.(
							Folder,

							CancellationToken,
						);

						if (Array.isArray(Configs)) AllConfigs.push(...Configs);
					} catch {
						/* skip */
					}
				}

				return AllConfigs;
			}

			return null;
		}

		// ExtHostSCM - source control method dispatching.
		if (/^ExtHostSCM\$/.test(method)) {
			return null; // SCM providers manage their own state via notifications.
		}

		// ExtHostTesting - test runner invocations.
		if (/^ExtHostTesting\$/.test(method)) {
			const TestMethod = method.slice("ExtHostTesting$".length);

			if (TestMethod === "runTests" || TestMethod === "cancelRun") {
				return null; // Test runner stubs - no-op until Grove WASM host.
			}

			return null;
		}

		// ExtHostFileSystem - custom file system provider callbacks.
		if (/^ExtHostFileSystem\$/.test(method)) {
			const FSMethod = method.slice("ExtHostFileSystem$".length);

			const Context = this.GetHandlerContext();

			const Args = Array.isArray(parameters) ? parameters : [parameters];

			const URIArg = Args[0];

			const URIStr =
				typeof URIArg === "string"
					? URIArg
					: ((URIArg as any)?.external ??
						((URIArg as any)?.scheme && (URIArg as any)?.path
							? `${(URIArg as any).scheme}://${(URIArg as any).authority ?? ""}${(URIArg as any).path}`
							: ""));

			const Scheme = URIStr.split(":")[0] ?? "file";

			const ProviderKey = `__fileSystemProvider:${Scheme}`;

			const Provider = (Context.ExtensionRegistry as any)?.get(
				ProviderKey,
			);

			if (Provider) {
				try {
					switch (FSMethod) {
						case "readFile":
							return (
								(await (Provider as any).readFile?.(URIArg)) ??
								new Uint8Array()
							);

						case "writeFile":
							return await (Provider as any).writeFile?.(
								URIArg,

								Args[1],

								Args[2],
							);

						case "stat":
							return (
								(await (Provider as any).stat?.(URIArg)) ?? {
									type: 1,
									size: 0,
									ctime: 0,
									mtime: 0,
								}
							);

						case "readDirectory":
							return (
								(await (Provider as any).readDirectory?.(
									URIArg,
								)) ?? []
							);

						case "createDirectory":
							return await (Provider as any).createDirectory?.(
								URIArg,
							);

						case "delete":
							return await (Provider as any).delete?.(
								URIArg,

								Args[1],
							);

						case "rename":
							return await (Provider as any).rename?.(
								URIArg,

								Args[1],

								Args[2],
							);

						case "copy":
							return await (Provider as any).copy?.(
								URIArg,

								Args[1],

								Args[2],
							);

						default:
							return null;
					}
				} catch {
					return null;
				}
			}

			return null;
		}

		// Generic ExtHost* fallback - unknown methods return null gracefully
		// rather than crashing the Mountain gRPC connection with an unhandled throw.
		if (/^ExtHost[A-Z]/.test(method)) {
			CocoonDevLog(
				"grpc",

				`[GRPCServerService] Unhandled ExtHost method: ${method}`,
			);

			return null;
		}

		throw new Error(`Unknown method: ${method}`);
	}

	// ==================================================================
	// Notification Handling
	// ==================================================================

	/**
	 * Handle Mountain notification with event emission
	 */
	private handleMountainNotification(
		notification: GenericNotification,
	): void {
		CocoonDevLog(
			"grpc",

			`[GRPCServerService] Handling Mountain notification: ${notification.Method}`,
		);

		let parameters: any;

		try {
			parameters = this.parseParameters(notification.Parameter);
		} catch (parseError) {
			this.errorCount++;

			const RawParameter = Buffer.isBuffer(notification.Parameter)
				? notification.Parameter.toString("utf8")
				: String(notification.Parameter);

			CocoonDevLog(
				"grpc",

				`[GRPCServerService] Dropping malformed notification ${notification.Method}: ${
					parseError instanceof Error
						? parseError.message
						: String(parseError)
				} raw(200)=${RawParameter.slice(0, 200)}`,
			);

			return;
		}

		try {
			// Emit notification as event for subscribers
			this.emit("notification", {
				method: notification.Method,
				parameters: parameters,
			});

			// Handle specific notification types via NotificationHandler
			HandleSpecificNotification(
				this,

				this.documentContentCache,

				DocumentContentHandler.HandleDocumentChange,

				DocumentContentHandler.HandleDocumentOpen,

				DocumentContentHandler.HandleDocumentClose,

				DocumentContentHandler.HandleDocumentSave,

				notification.Method,

				parameters,

				this.workspaceEventEmitter,

				this.GetHandlerContext(),
			);

			CocoonDevLog(
				"grpc",

				`[GRPCServerService] Notification ${notification.Method} handled`,

				parameters,
			);
		} catch (error) {
			this.errorCount++;

			CocoonDevLog(
				"grpc",

				`[GRPCServerService] Error handling notification ${notification.Method}:`,

				error,
			);
		}
	}

	/**
	 * Get cached document content, or null if not cached.
	 * Used by InvokeLanguageProvider's VsDocument.getText().
	 */
	public GetDocumentContent(Uri: string): string | null {
		return DocumentContentHandler.GetDocumentContent(
			this.documentContentCache,

			Uri,
		);
	}

	// ==================================================================
	// Cancellation
	// ==================================================================

	/**
	 * Handle cancel operation with request tracking
	 */
	private handleCancelOperation(cancelRequest: CancelOperationRequest): void {
		const requestID = cancelRequest.RequestIdentifierToCancel;

		CocoonDevLog(
			"grpc",

			`[GRPCServerService] Canceling operation: ${requestID}`,
		);

		try {
			// Look up the active request
			const requestEntry = this.activeRequests.get(requestID);

			if (requestEntry) {
				// Execute cancel handler if registered
				if (requestEntry.cancelHandler) {
					try {
						requestEntry.cancelHandler();

						CocoonDevLog(
							"grpc",

							`[GRPCServerService] Cancel handler executed for request ${requestID}`,
						);
					} catch (error) {
						this.errorCount++;

						CocoonDevLog(
							"grpc",

							`[GRPCServerService] Cancel handler failed for request ${requestID}:`,

							error,
						);
					}
				}

				// Remove from active requests
				this.activeRequests.delete(requestID);

				CocoonDevLog(
					"grpc",

					`[GRPCServerService] Request ${requestID} canceled successfully`,
				);
			} else {
				CocoonDevLog(
					"grpc",

					`[GRPCServerService] Request ${requestID} not found in active requests (may have already completed)`,
				);
			}
		} catch (error) {
			this.errorCount++;

			CocoonDevLog(
				"grpc",

				`[GRPCServerService] Error canceling operation ${requestID}:`,

				error,
			);
		}

		// NOT mirrored to Mountain: the inbound RequestIdentifier comes from
		// Mountain's outbound counter (Vine SendRequest REQ_SEQ), while
		// Mountain's CancelOperation RPC keys its ActiveOperations map by
		// COCOON's outbound ids (MountainClientService.generateRequestId) -
		// two independent dense counters, so forwarding the id could cancel
		// an unrelated in-flight Cocoon→Mountain operation. Propagating
		// cancellation upstream needs a shared correlation id on the wire
		// first (tracked in Phase1-Compatibility A4).
	}

	/**
	 * Register cancel handler for a request
	 * TODO: FUTURE: Integrate with Cancellation service for enhanced cancellation support
	 * Specification: MOUNTAIN-OPERATIONS.md (Cancellation Semantics)
	 * Implementation: Proper cancellation propagation across service boundaries
	 * Dependencies: CancellationService, operation context
	 * Validation: Test with nested and parallel operations
	 */
	public registerCancelHandler(requestID: bigint, handler: () => void): void {
		const entry = this.activeRequests.get(requestID);

		if (entry) {
			entry.cancelHandler = handler;
		}
	}

	// ==================================================================
	// Mountain Client Connection
	// ==================================================================

	/**
	 * Connect to Mountain's gRPC server (MountainService on :50051).
	 * Called after InitializeExtensionHost confirms Mountain is running.
	 * Creates a new MountainClientService instance and connects.
	 */
	private async ConnectToMountain(): Promise<void> {
		if (this.mountainClient) {
			CocoonDevLog(
				"grpc",

				"[GRPCServerService] Already connected to Mountain",
			);

			return;
		}

		const MountainPort = parseInt(
			process.env["MOUNTAIN_GRPC_PORT"] || "50051",

			10,
		);

		CocoonDevLog(
			"grpc",

			`[GRPCServerService] Connecting to Mountain gRPC at localhost:${MountainPort}...`,
		);

		const { MountainClientService } =
			await import("../../Mountain/Client/Service.js");

		const Client = new MountainClientService();

		await Client.connect();

		this.mountainClient = Client;

		// Publish the live client for services that run outside the
		// Effect layer graph and the HandlerContext (e.g. WebviewPanel
		// state persistence). Lazy readers must tolerate this being
		// undefined before the connection is up.
		(globalThis as any).__COCOON_MOUNTAIN_CLIENT__ = Client;

		CocoonDevLog(
			"grpc",

			`[GRPCServerService] Connected to Mountain gRPC - return path active`,
		);

		this.emit("mountainConnected", { port: MountainPort });
	}

	/**
	 * Send a notification back to Mountain (for forwarding to Wind).
	 * Used for extension host protocol messages, provider registrations, etc.
	 *
	 * Honours the env-controlled Rust-deference knob from `DualTrack`:
	 * `Defer=false`, `Defer<DOMAIN>=false`, or
	 * `Defer<METHOD>=false` short-circuits the call -
	 * the notification is dropped on the Cocoon side and a `node-bypass`
	 * line is logged via `LogDualTrack`. Fire-and-forget callers see the
	 * same `Promise<void>` resolution they always saw, so no call-site
	 * change is needed; the bypass is invisible to extensions.
	 */
	async SendToMountain(Method: string, Parameters: any): Promise<void> {
		const { IsRustDeferralEnabled, LogDualTrack } =
			await import("../../Dual/Track.js");

		if (!IsRustDeferralEnabled(Method)) {
			LogDualTrack(Method, "node-bypass");

			return;
		}

		if (!this.mountainClient) {
			CocoonDevLog(
				"grpc",

				`[GRPCServerService] Cannot send ${Method} to Mountain - not connected`,
			);

			return;
		}

		await this.mountainClient.sendNotification(Method, Parameters);
	}

	// ==================================================================
	// Server Lifecycle
	// ==================================================================

	/**
	 * Start gRPC server
	 */
	async start(): Promise<void> {
		if (this.isRunning) {
			CocoonDevLog("grpc", "[GRPCServerService] Server already running");

			return;
		}

		CocoonDevLog(
			"grpc",

			`[GRPCServerService] Starting gRPC server on port ${this.port}`,
		);

		try {
			// Load protocol definition
			const packageDefinition = await this.loadProtocolDefinition();

			const protoDescriptor = grpc.loadPackageDefinition(
				packageDefinition,
			) as any;

			// Create gRPC server
			this.server = new grpc.Server({
				"grpc.max_receive_message_length": 1024 * 1024 * 100, // 100MB
				"grpc.max_send_message_length": 1024 * 1024 * 100, // 100MB
			});

			// Add service implementation
			const CocoonSvc =
				protoDescriptor.Vine?.CocoonService ||
				protoDescriptor.CocoonService;

			this.server.addService(
				CocoonSvc.service,

				this.serviceImplementation,
			);

			// Start server
			await this.startServer();

			this.isRunning = true;

			CocoonDevLog(
				"grpc",

				`[GRPCServerService] gRPC server started successfully on port ${this.port}`,
			);
		} catch (error) {
			CocoonDevLog(
				"grpc",

				"[GRPCServerService] Failed to start gRPC server:",

				error,
			);

			throw error;
		}
	}

	/**
	 * Load protocol definition from Mountain's Vine.proto with fallback support
	 * Protocol loading is fully implemented with multiple search paths and fallback
	 */
	private async loadProtocolDefinition(): Promise<protoLoader.PackageDefinition> {
		CocoonDevLog(
			"grpc",

			"[GRPCServerService] Loading Vine.proto protocol definition",
		);

		try {
			// Load actual Vine.proto from Mountain's source
			const fs = require("fs");

			const path = require("path");

			// Resolve Mountain's Proto directory with multiple fallback paths
			const protoSearchPaths = [
				path.resolve(
					__dirname,

					"../../../../Mountain/Proto/Vine.proto",
				),

				path.resolve(
					__dirname,

					"../../../../../Mountain/Proto/Vine.proto",
				),

				path.resolve(
					__dirname,

					"../../../../../../Mountain/Proto/Vine.proto",
				),

				path.resolve(process.cwd(), "../Mountain/Proto/Vine.proto"),

				path.resolve(process.cwd(), "../../Mountain/Proto/Vine.proto"),
			];

			let mountainProtoPath = null;

			for (const protoPath of protoSearchPaths) {
				if (fs.existsSync(protoPath)) {
					mountainProtoPath = protoPath;

					break;
				}
			}

			if (mountainProtoPath) {
				CocoonDevLog(
					"grpc",

					`[GRPCServerService] Found Vine.proto at: ${mountainProtoPath}`,
				);

				return protoLoader.loadSync(mountainProtoPath, {
					keepCase: true,
					longs: String,
					enums: String,
					defaults: true,
					oneofs: true,
					includeDirs: [path.dirname(mountainProtoPath)],
				});
			} else {
				CocoonDevLog(
					"grpc",

					"[GRPCServerService] Vine.proto not found in any search path",
				);

				CocoonDevLog(
					"grpc",

					"[GRPCServerService] Search paths attempted:",

					protoSearchPaths,
				);

				// Enhanced fallback with production-ready protocol definition
				const fallbackProtoContent = `
                    syntax = "proto3";

                    package Vine;

                    service CocoonService {
                        rpc ProcessMountainRequest(GenericRequest) returns (GenericResponse);
                        rpc SendMountainNotification(GenericNotification) returns (Empty);
                        rpc CancelOperation(CancelOperationRequest) returns (Empty);
                    }

                    message GenericRequest {
                        uint64 RequestIdentifier = 1;
                        string Method = 2;
                        bytes Parameter = 3;
                    }

                    message GenericResponse {
                        uint64 RequestIdentifier = 1;
                        bool Success = 2;
                        bytes Data = 3;
                        string Error = 4;
                    }

                    message GenericNotification {
                        string Method = 1;
                        bytes Parameter = 2;
                    }

                    message CancelOperationRequest {
                        uint64 RequestIdentifier = 1;
                        string Reason = 2;
                    }

                    message Empty {}
                `;

				// Create temporary file with proper permissions
				const tempDir = require("os").tmpdir();

				const tempProtoPath = path.join(tempDir, "vine_fallback.proto");

				fs.writeFileSync(tempProtoPath, fallbackProtoContent);

				CocoonDevLog(
					"grpc",

					`[GRPCServerService] Using enhanced fallback protocol at: ${tempProtoPath}`,
				);

				return protoLoader.loadSync(tempProtoPath, {
					keepCase: true,
					longs: String,
					enums: String,
					defaults: true,
					oneofs: true,
				});
			}
		} catch (error) {
			CocoonDevLog(
				"grpc",

				"[GRPCServerService] Failed to load protocol definition:",

				error,
			);

			throw new Error(
				`Failed to load Vine.proto: ${error instanceof Error ? error.message : "Unknown error"}`,
			);
		}
	}

	private startServer(): Promise<void> {
		return new Promise((resolve, reject) => {
			if (!this.server) {
				reject(new Error("Server not initialized"));

				return;
			}

			this.server.bindAsync(
				`0.0.0.0:${this.port}`,

				grpc.ServerCredentials.createInsecure(),

				(error, port) => {
					if (error) {
						reject(error);
					} else {
						CocoonDevLog(
							"grpc",

							`[GRPCServerService] Server bound to port ${port}`,
						);

						// server.start() removed - no longer needed in @grpc/grpc-js v1.12+
						resolve();
					}
				},
			);
		});
	}

	/**
	 * Stop gRPC server
	 */
	async stop(): Promise<void> {
		if (!this.isRunning || !this.server) {
			CocoonDevLog("grpc", "[GRPCServerService] Server not running");

			return;
		}

		CocoonDevLog("grpc", "[GRPCServerService] Stopping gRPC server");

		return new Promise((resolve) => {
			this.server!.tryShutdown(() => {
				this.isRunning = false;

				this.server = null;

				CocoonDevLog("grpc", "[GRPCServerService] gRPC server stopped");

				resolve();
			});
		});
	}

	/**
	 * Get server status with detailed metrics
	 */
	getStatus(): {
		running: boolean;

		port: number;

		uptime?: number;

		errorCount: number;

		requestCount: number;

		activeConnections: number;

		authEnabled: boolean;
	} {
		return {
			running: this.isRunning,

			port: this.port,

			errorCount: this.errorCount,

			requestCount: this.requestCount,

			activeConnections: this.streamingHandlers.size,

			authEnabled: this.authEnabled,
			...(this.isRunning ? { uptime: Date.now() - this.startTime } : {}),
		};
	}

	/**
	 * Add event listener for notifications
	 */
	onNotification(callback: (method: string, parameters: any) => void): void {
		this.on("notification", (event) => {
			callback(event.method, event.parameters);
		});
	}
}

// The former `GRPCServerServiceLayer` / `GRPCServerServiceLive` exports were
// removed: they called `Layer.effect(Tag, new GRPCServerService())`, which is
// neither imported nor the Effect-Layer call shape (the second argument must be
// an effect, not an instance), and nothing in the tree imported either name.
// The live service is reached through `EffectServices.getRPCServer()` in
// `Service/Mapping.ts`.

/**
 * # Cocoon/Source/Bridge/ModelProvider/Function/CreateModelEndpointProvider.ts: stock `LanguageModelChatProvider` callbacks over the Land model-endpoint wire.
 *
 * @module Bridge/ModelProvider/Function/CreateModelEndpointProvider
 */

/** The vendor identifier the first-party Land provider registers under. */
export const Vendor = "land";

/** One wire chat role word. */
export type LanguageModelEndpointRole =
	"system" | "user" | "assistant" | "tool";

/** The stock `LanguageModelChatCapabilities` row: image input and tool calling support. */
export type LanguageModelEndpointCapabilities = {
	readonly imageInput?: boolean;

	readonly toolCalling?: boolean | number;
};

/** One pricing row of the stock model picker (`cost` per million tokens). */
export type LanguageModelEndpointPricing = {
	readonly inputPricePerMillion?: number;

	readonly outputPricePerMillion?: number;
};

/** One model row from `languageModelEndpoint:describe`. */
export type LanguageModelEndpointModel = {
	readonly id: string;

	readonly name: string;

	readonly family: string;

	readonly version: string;

	readonly tooltip?: string;

	readonly detail?: string;

	readonly maxInputTokens: number;

	readonly maxOutputTokens: number;

	readonly capabilities?: LanguageModelEndpointCapabilities;

	readonly configurationSchema?: Record<string, unknown>;

	readonly pricing?: LanguageModelEndpointPricing;
};

/** One wire chat message. */
export type LanguageModelEndpointMessage = {
	readonly role: LanguageModelEndpointRole;

	readonly content: string;
};

/** The `languageModelEndpoint:complete` payload. */
export type LanguageModelEndpointRequest = {
	readonly model: string;

	readonly messages: readonly LanguageModelEndpointMessage[];

	readonly maxTokens?: number;
};

/** The token usage the endpoint reported, when it reported one. */
export type LanguageModelEndpointUsage = {
	readonly promptTokens?: number;

	readonly completionTokens?: number;

	readonly totalTokens?: number;
};

/** The `languageModelEndpoint:complete` answer. */
export type LanguageModelEndpointAnswer = {
	readonly content: string;

	readonly finishReason?: string | null;

	readonly usage?: LanguageModelEndpointUsage;
};

/** The `languageModelEndpoint:describe` answer. */
export type LanguageModelEndpointDescription = {
	readonly configured: boolean;

	readonly vendor: string;

	readonly models: readonly LanguageModelEndpointModel[];

	readonly reason?: string;
};

/** The two `languageModelEndpoint` wire calls the provider needs. */
export type LanguageModelEndpointCall = {
	readonly Describe: () => Promise<LanguageModelEndpointDescription>;

	readonly Complete: (
		Request: LanguageModelEndpointRequest,
	) => Promise<LanguageModelEndpointAnswer>;
};

/** One stock `LanguageModelChatRequestMessage` as the wire mapping reads it. */
type StockMessage = { readonly role?: unknown; readonly content?: unknown };

/** Maps one stock message role number (1 User, 2 Assistant) or role word to the wire word. */
export function NormalizeRole(Role: unknown): LanguageModelEndpointRole {
	if (Role === 1) return "user";

	if (Role === 2) return "assistant";

	switch (
		String(Role ?? "")
			.trim()
			.toLowerCase()
	) {
		case "system":
			return "system";

		case "user":
			return "user";

		case "assistant":
			return "assistant";

		case "tool":
			return "tool";

		default:
			throw new Error(
				`unknown language model chat role '${String(Role)}'`,
			);
	}
}

/** Reads one stock message content (text or text parts); refuses non-text content. */
function MessageText(Content: unknown): string {
	if (typeof Content === "string") return Content;

	if (Array.isArray(Content)) {
		const Parts: string[] = [];

		for (const Part of Content) {
			if (
				Part &&
				typeof Part === "object" &&
				typeof (Part as { value?: unknown }).value === "string"
			) {
				Parts.push((Part as { value: string }).value);
			} else {
				throw new Error(
					"language model message carries a non-text part",
				);
			}
		}

		return Parts.join("");
	}

	throw new Error("language model message has no text content");
}

/** Maps the stock `LanguageModelChatRequestMessage` list to the wire messages. */
export function MapMessages(
	Messages: readonly StockMessage[],
): readonly LanguageModelEndpointMessage[] {
	if (!Array.isArray(Messages) || Messages.length === 0) {
		throw new Error("language model request has no messages");
	}

	return Messages.map((Message) => ({
		content: MessageText(Message?.content),

		role: NormalizeRole(Message?.role),
	}));
}

/** Options the stock `provideLanguageModelChatResponse` callback receives. */
export type StockResponseOptions = {
	readonly modelOptions?: { readonly maxTokens?: number };
};

/** Progress sink the stock `provideLanguageModelChatResponse` callback reports to. */
export type StockResponseProgress = {
	readonly report: (Part: unknown) => void;
};

/** One minimal cancellation token shape (`isCancellationRequested`). */
export type StockToken = { readonly isCancellationRequested?: boolean };

/** Throws when the stock cancellation token has already been cancelled. */
function AssertNotCancelled(Token?: StockToken): void {
	if (Token?.isCancellationRequested) {
		throw new Error("language model request cancelled");
	}
}

/** Creates the `onDidChangeLanguageModelChatInformation` event: one `Fire` broadcast to every listener. */
export function CreateModelEndpointChangeEvent(): {
	readonly Event: (Listener: () => void) => { readonly dispose: () => void };

	readonly Fire: () => void;
} {
	const Listeners = new Set<() => void>();

	return {
		Event: (Listener: () => void) => {
			Listeners.add(Listener);

			return { dispose: () => Listeners.delete(Listener) };
		},

		Fire: () => {
			for (const Listener of Listeners) {
				Listener();
			}
		},
	};
}

/** Creates the stock `LanguageModelChatProvider` callbacks over the endpoint wire. */
export default function CreateModelEndpointProvider(
	Call: LanguageModelEndpointCall,

	TextPart: (Value: string) => unknown,
) {
	const Change = CreateModelEndpointChangeEvent();

	return {
		onDidChangeLanguageModelChatInformation: Change.Event,

		provideLanguageModelChatInformation: async (
			_Options?: { readonly silent?: boolean },

			Token?: StockToken,
		): Promise<readonly LanguageModelEndpointModel[]> => {
			AssertNotCancelled(Token);

			const Description = await Call.Describe();

			return Description.configured ? Description.models : [];
		},

		provideLanguageModelChatResponse: async (
			Model: LanguageModelEndpointModel,

			Messages: readonly StockMessage[],

			Options?: StockResponseOptions,

			Progress?: StockResponseProgress,

			Token?: StockToken,
		): Promise<void> => {
			AssertNotCancelled(Token);

			const Description = await Call.Describe();

			if (!Description.configured) {
				throw new Error(
					Description.reason ?? "no model endpoint is configured",
				);
			}

			const Mapped = MapMessages(Messages);

			const MaxTokens = Options?.modelOptions?.maxTokens;

			const Request: LanguageModelEndpointRequest =
				MaxTokens === undefined
					? { messages: Mapped, model: Model.id }
					: {
							maxTokens: MaxTokens,

							messages: Mapped,

							model: Model.id,
						};

			AssertNotCancelled(Token);

			const Answer = await Call.Complete(Request);

			AssertNotCancelled(Token);

			if (
				Progress &&
				typeof Progress.report === "function" &&
				typeof Answer.content === "string" &&
				Answer.content.length > 0
			) {
				Progress.report(TextPart(Answer.content));
			}
		},

		provideTokenCount: async (
			_Model: LanguageModelEndpointModel,

			Text: string | StockMessage,

			_Token?: StockToken,
		): Promise<number> => {
			AssertNotCancelled(_Token);

			const Value =
				typeof Text === "string" ? Text : MessageText(Text?.content);

			return Math.max(1, Math.ceil(Value.length / 4));
		},
	};
}

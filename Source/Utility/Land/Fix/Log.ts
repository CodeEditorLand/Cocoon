/**
 * # Cocoon/Source/Utility/Land/Fix/Log.ts: synchronous `[LandFix:<Tag>]` structured logger.
 *
 * @module Utility/LandFixLog
 *
 * ## Contract
 *
 * - `LandFixLog.{Debug,Info,Warn,Error}(Tag, Message, Context?) -> void`: writes one line; `Error` goes to stderr, the rest to stdout.
 * - `LandFixLog.{DebugOnce,InfoOnce}(Tag, Key, Message, Context?) -> void`: same output, at most once per `<Tag>:<Key>` per process.
 * - `IsEnabled()`, `IsDebugEnabled()`, `Mode() -> "off" | "short" | "long"`.
 * - `Mend` is read once at load: `off` silences all output; `short` (default) formats `HH:MM:SS.mmm`; `long` formats ISO-8601 and enables `Debug`; a comma-separated value acts as an exact tag allowlist while mode stays `short`.
 *   The mode words `off`/`short`/`long` (matched case-insensitively) are never treated as tag allowlists.
 * - `MUST` write via `process.stdout.write`/`process.stderr.write` and `MUST NOT` throw on a failed write (mechanism: try/catch in `Emit`).
 * - `DebugOnce`/`InfoOnce` MUST emit at most once per `<Tag>:<Key>` per process (mechanism: `SeenOnce` set).
 * - Context MUST serialize as JSON with `Error` -> `{ name, message }`, `bigint` -> string, function -> `"[Function]"`, cycles -> `"[Circular]"`, and failures -> `"[Unserializable]"`.
 * - Refuses a line whose tag is outside a configured allowlist (mechanism: `AllowList.has` early return).
 *
 * ## Limits
 *
 * - Does not re-read `Mend` after module load; mode or allowlist changes need a restart.
 * - Does not add levels to `Info`; only `Debug`, `Warn`, and `Error` append ` DEBUG`, ` WARN`, ` ERROR`.
 * - Does not deduplicate `Debug` or `Info` (only the `*Once` variants) and does not truncate context.
 * - `Mode()` collapses any `Mend` value other than `off` or `long` (including a tag list) to `"short"`.
 */

import {
	Mend,
	ReadEnvironmentText,
} from "@codeeditorland/common/Generated/EnvironmentRegistry.js";

type LogLevel = "debug" | "info" | "warn" | "error";

const Mode = (ReadEnvironmentText(Mend) ?? "short").trim();

const ModeWord = Mode.toLowerCase();

const Enabled = ModeWord !== "off";

const Long = ModeWord === "long";

const DebugEnabled = Long;

const AllowList: ReadonlySet<string> | undefined = (() => {
	const Raw = ReadEnvironmentText(Mend);

	if (!Raw || Raw.trim().length === 0) return undefined;

	const Trimmed = Raw.trim();

	if (["off", "short", "long"].includes(Trimmed.toLowerCase())) {
		return undefined;
	}

	const Tags = Trimmed.split(",")
		.map((Entry) => Entry.trim())
		.filter((Entry) => Entry.length > 0);

	return Tags.length === 0 ? undefined : new Set(Tags);
})();

const PadTwo = (Value: number): string =>
	Value < 10 ? `0${Value}` : String(Value);

const PadThree = (Value: number): string =>
	Value < 10 ? `00${Value}` : Value < 100 ? `0${Value}` : String(Value);

const FormatTimestamp = (): string => {

	const Now = new Date();

	if (Long) return Now.toISOString();

	return `${PadTwo(Now.getHours())}:${PadTwo(Now.getMinutes())}:${PadTwo(
		Now.getSeconds(),
	)}.${PadThree(Now.getMilliseconds())}`;
};

const SerializeContext = (
	Context: Readonly<Record<string, unknown>>,
): string => {

	const Ancestors: unknown[] = [];

	try {
		return JSON.stringify(
			Context,

			function (
				this: unknown,

				_Key: string,

				Value: unknown,
			) {
				if (Value instanceof Error) {
					return { message: Value.message, name: Value.name };
				}

				if (typeof Value === "bigint") return String(Value);

				if (typeof Value === "function") return "[Function]";

				if (typeof Value === "object" && Value !== null) {
					// `this` is the holder of `Value`; unwind to it so only objects on
					// the current path count as ancestors. A reference shared by two
					// sibling properties is serialized twice, not reported as circular.
					while (
						Ancestors.length > 0 &&
						Ancestors[Ancestors.length - 1] !== this
					) {
						Ancestors.pop();
					}

					if (Ancestors.includes(Value)) return "[Circular]";

					Ancestors.push(Value);
				}

				return Value;
			},
		);
	} catch {
		return '"[Unserializable]"';
	}
};

const LevelTag = (Level: LogLevel): string =>
	Level === "info" ? "" : ` ${Level.toUpperCase()}`;

const FormatLine = (
	Level: LogLevel,

	Tag: string,

	Message: string,

	Context: Readonly<Record<string, unknown>> | undefined,
): string => {

	const Head = `${FormatTimestamp()} [LandFix:${Tag}]${LevelTag(Level)} ${Message}`;

	if (!Context) return `${Head}\n`;

	return `${Head} ${SerializeContext(Context)}\n`;
};

const Emit = (
	Stream: NodeJS.WriteStream,

	Level: LogLevel,

	Tag: string,

	Message: string,

	Context: Readonly<Record<string, unknown>> | undefined,
): void => {

	if (!Enabled) return;

	if (AllowList && !AllowList.has(Tag)) return;

	try {
		Stream.write(FormatLine(Level, Tag, Message, Context));
	} catch {
		// Defensive: a closed stdout (broken pipe on shutdown) must not crash
		// the extension host mid-log. Swallow the write error silently.
		// swallow-policy: justified expected broken-pipe log write
	}
};

const Info = (
	Tag: string,

	Message: string,

	Context?: Readonly<Record<string, unknown>>,
): void => {

	Emit(process.stdout, "info", Tag, Message, Context);
};

const Warn = (
	Tag: string,

	Message: string,

	Context?: Readonly<Record<string, unknown>>,
): void => {

	Emit(process.stdout, "warn", Tag, Message, Context);
};

const ErrorLog = (
	Tag: string,

	Message: string,

	Context?: Readonly<Record<string, unknown>>,
): void => {

	Emit(process.stderr, "error", Tag, Message, Context);
};

const Debug = (
	Tag: string,

	Message: string,

	Context?: Readonly<Record<string, unknown>>,
): void => {

	if (!DebugEnabled) return;

	Emit(process.stdout, "debug", Tag, Message, Context);
};

// Dedup key set for *-Once variants. Keys combine Tag + Key so different
// tags with the same key still both log; extension activations that fire
// many times per boot no longer flood the log with identical lines.
const SeenOnce = new Set<string>();

const DebugOnce = (
	Tag: string,

	Key: string,

	Message: string,

	Context?: Readonly<Record<string, unknown>>,
): void => {

	if (!DebugEnabled) return;

	const Combined = `${Tag}:${Key}`;

	if (SeenOnce.has(Combined)) return;

	SeenOnce.add(Combined);

	Emit(process.stdout, "debug", Tag, Message, Context);
};

const InfoOnce = (
	Tag: string,

	Key: string,

	Message: string,

	Context?: Readonly<Record<string, unknown>>,
): void => {

	const Combined = `${Tag}:${Key}`;

	if (SeenOnce.has(Combined)) return;

	SeenOnce.add(Combined);

	Emit(process.stdout, "info", Tag, Message, Context);
};

/** Synchronous `[LandFix:<Tag>]` logger bound to the `Mend` environment setting. */
const LandFixLog = {

	Debug,

	DebugOnce,

	Error: ErrorLog,

	Info,

	InfoOnce,

	IsDebugEnabled: (): boolean => DebugEnabled,

	IsEnabled: (): boolean => Enabled,

	Mode: (): "off" | "short" | "long" =>
		ModeWord === "off" ? "off" : Long ? "long" : "short",

	Warn,
} as const;

export default LandFixLog;

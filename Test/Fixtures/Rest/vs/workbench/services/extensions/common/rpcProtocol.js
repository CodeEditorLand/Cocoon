// Minimal RPCProtocol fixture: JSON requests over MessagePassing with responses.
export class RPCProtocol {

	constructor(passing) {
		this.passing = passing;

		this.pending = new Map();

		this.nextId = 0;

		passing.onMessage((message) => {
			const text = Buffer.from(message.buffer).toString("utf8");

			if (!text.startsWith("{")) return;

			const parsed = JSON.parse(text);

			if (parsed && parsed.id && this.pending.has(parsed.id)) {
				const resolve = this.pending.get(parsed.id);

				this.pending.delete(parsed.id);

				resolve(parsed.result);
			}
		});
	}

	set() {}

	getProxy(identifier) {
		return new Proxy(
			{},

			{
				get:
					(_target, method) =>
					(...args) =>
						new Promise((resolve) => {
							const id = ++this.nextId;

							this.pending.set(id, resolve);

							const payload = Buffer.from(
								JSON.stringify({
									args,
									id,
									identifier,
									method: String(method),
								}),

								"utf8",
							);

							this.passing.send({ buffer: payload });
						}),
			},
		);
	}
}

import { createHash } from "node:crypto";

export interface TrussLlamaIndexOptions {
  apiUrl: string;
  apiKey: string;
  mandateId: string;
}

const hash = (data: string) => `sha256:${createHash("sha256").update(data).digest("hex")}`;

interface QueryEngine {
  query(query: string): Promise<string>;
}

interface Retriever {
  retrieve(query: string): Promise<unknown[]>;
}

export class TrussLlamaIndexMiddleware {
  private apiUrl: string;
  private apiKey: string;
  private mandateId: string;

  constructor(opts: TrussLlamaIndexOptions) {
    this.apiUrl = opts.apiUrl;
    this.apiKey = opts.apiKey;
    this.mandateId = opts.mandateId;
  }

  wrapQueryEngine(engine: QueryEngine): QueryEngine {
    const self = this;
    return {
      async query(query: string) {
        const result = await engine.query(query);
        try {
          await fetch(`${self.apiUrl}/actions`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${self.apiKey}`,
            },
            body: JSON.stringify({
              mandate_id: self.mandateId,
              action_type: "llamaindex_query",
              input_hash: hash(JSON.stringify(query)),
              output_hash: hash(JSON.stringify(result)),
            }),
          });
        } catch {
          // fail open
        }
        return result;
      },
    };
  }

  wrapRetriever(retriever: Retriever): Retriever {
    const self = this;
    return {
      async retrieve(query: string) {
        const result = await retriever.retrieve(query);
        try {
          await fetch(`${self.apiUrl}/actions`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${self.apiKey}`,
            },
            body: JSON.stringify({
              mandate_id: self.mandateId,
              action_type: "llamaindex_retrieve",
              input_hash: hash(JSON.stringify(query)),
              output_hash: hash(JSON.stringify(result.length)),
            }),
          });
        } catch {
          // fail open
        }
        return result;
      },
    };
  }
}

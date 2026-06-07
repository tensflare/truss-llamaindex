import { describe, it, expect, vi } from "vitest";
import { TrussLlamaIndexMiddleware } from "./index.js";

describe("TrussLlamaIndexMiddleware", () => {
  it("wrapQueryEngine records and returns result", async () => {
    const mw = new TrussLlamaIndexMiddleware({
      apiUrl: "http://localhost:4000",
      apiKey: "tr_test",
      mandateId: "mnd_test",
    });

    global.fetch = vi.fn().mockResolvedValue({ ok: true } as Response);

    const engine = {
      async query(query: string) {
        return `answer about ${query}`;
      },
    };
    const wrapped = mw.wrapQueryEngine(engine);
    const result = await wrapped.query("climate");

    expect(result).toBe("answer about climate");
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("wrapRetriever records and returns result", async () => {
    const mw = new TrussLlamaIndexMiddleware({
      apiUrl: "http://localhost:4000",
      apiKey: "tr_test",
      mandateId: "mnd_test",
    });

    global.fetch = vi.fn().mockResolvedValue({ ok: true } as Response);

    const retriever = {
      async retrieve(query: string) {
        return [{ id: "doc1" }, { id: "doc2" }];
      },
    };
    const wrapped = mw.wrapRetriever(retriever);
    const result = await wrapped.retrieve("papers");

    expect(result).toHaveLength(2);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("does not throw on fetch failure", async () => {
    const mw = new TrussLlamaIndexMiddleware({
      apiUrl: "http://localhost:4000",
      apiKey: "tr_test",
      mandateId: "mnd_test",
    });

    global.fetch = vi.fn().mockRejectedValue(new Error("network error"));

    const engine = {
      async query(query: string) {
        return "fallback answer";
      },
    };
    const wrapped = mw.wrapQueryEngine(engine);
    const result = await wrapped.query("anything");

    expect(result).toBe("fallback answer");
  });
});

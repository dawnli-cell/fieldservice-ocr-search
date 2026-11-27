import OpenAI from "openai";
import type { searchableWorkOrder } from "./fieldservice_workflow.ts";

const baseURL = "https://api.infrai.cc/v1";
const key = process.env.INFRAI_API_KEY;
if (!key) throw new Error("Set INFRAI_API_KEY before running the example.");

type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; message?: string }; metadata?: unknown };

export class InfraiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function post<T>(path: string, body: Record<string, unknown>, attempt = 0): Promise<T> {
  const response = await fetch(`${baseURL}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const env = await response.json() as Envelope<T>;
  if (response.status === 429 && attempt < 3) {
    const retryAfter = Number(response.headers.get("Retry-After") ?? "1");
    await new Promise((resolve) => setTimeout(resolve, Math.max(1, retryAfter) * 1000 * (attempt + 1)));
    return post<T>(path, body, attempt + 1);
  }
  if (!env.ok) throw new InfraiError(env.error?.code ?? "request rejected", env.error?.message ?? "Request rejected", response.status);
  if (env.data === undefined) throw new InfraiError("EMPTY_RESPONSE", "The service returned no data", response.status);
  return env.data;
}

const embeddings = new OpenAI({ apiKey: key, baseURL });

export async function ocrPdf(pdf: string): Promise<string> {
  const result = await post<{ text?: string }>("/pdf/ocr", { pdf, lang: "eng", quality: "quality" });
  return result.text ?? "";
}

export async function indexAndSearch(collection: string, workOrder: ReturnType<typeof searchableWorkOrder>, query: string) {
  const { id, text, technicianId, dispatchStatus } = workOrder;
  const embedding = (await embeddings.embeddings.create({ model: "text-embedding-3-small", input: text })).data[0]?.embedding;
  const queryEmbedding = (await embeddings.embeddings.create({ model: "text-embedding-3-small", input: query })).data[0]?.embedding;
  if (!embedding || !queryEmbedding) throw new Error("Embedding response was empty.");
  await post("/vector/upsert", { collection, vectors: [{ id, values: embedding, metadata: { text, technicianId, dispatchStatus } }] });
  return post("/vector/query", { collection, embedding: queryEmbedding, top_k: 5, include_metadata: true });
}

// embeddings.ts
import { pipeline } from '@xenova/transformers';

let embed: any | null = null;

// Lazy-load so we don't block startup
export async function getEmbedder() {
  if (!embed) {
    embed = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  }
  return embed;
}

export async function cosineSimilarity(vecA: number[], vecB: number[]) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

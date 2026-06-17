import fetch from "node-fetch";

const BASE_URL = "https://integrate.api.nvidia.com/v1";

function getKey(): string {
  const k = process.env.NVIDIA_API_KEY;
  if (!k) throw new Error("NVIDIA_API_KEY not set");
  return k;
}

async function chat(model: string, messages: { role: string; content: string }[], maxTokens = 512): Promise<string> {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens }),
  });
  if (!res.ok) throw new Error(`NVIDIA API ${res.status}`);
  const d = (await res.json()) as any;
  return d.choices?.[0]?.message?.content ?? "";
}

export async function transcribeCallerAudio(base64Audio: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/nvidia/parakeet-ctc-1.1b-asr`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ audio: base64Audio }),
  });
  if (!res.ok) throw new Error(`ASR ${res.status}`);
  const d = (await res.json()) as any;
  return d.text ?? d.transcript ?? "";
}

export async function generateAgentResponse(
  callerInput: string,
  agentConfig: { name: string; businessType: string; instructions: string; faqContext: string },
  conversationHistory: Array<{ role: string; content: string }>
): Promise<string> {
  const systemPrompt = `You are ${agentConfig.name}, an AI phone agent for ${agentConfig.businessType}.\n\nInstructions:\n${agentConfig.instructions}\n\nFAQ/Knowledge Base:\n${agentConfig.faqContext}\n\nBe helpful, concise (this is a phone call), and professional. If you cannot answer, politely offer to transfer to a human.`;

  return chat(
    "nvidia/nemotron-3-nano-30b-a3b",
    [{ role: "system", content: systemPrompt }, ...conversationHistory, { role: "user", content: callerInput }],
    256
  );
}

export async function checkTopicRelevance(input: string, allowedTopics: string): Promise<boolean> {
  const result = await chat("nvidia/llama-3.1-nemoguard-8b-topic-control", [
    { role: "system", content: `Only allow messages about: ${allowedTopics}. Respond with exactly "allowed" or "blocked".` },
    { role: "user", content: input },
  ]);
  return result.toLowerCase().trim() === "allowed";
}

export async function detectJailbreak(input: string): Promise<boolean> {
  const res = await fetch(`${BASE_URL}/nvidia/nemojail-jailbreak-detect`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ input }),
  });
  if (!res.ok) return false;
  const d = (await res.json()) as any;
  return d.jailbreak === true || (d.score ?? 0) > 0.7;
}

export async function synthesizeSpeech(text: string, voiceSampleBase64?: string): Promise<string> {
  const body: Record<string, unknown> = { text, output_format: "mp3" };
  if (voiceSampleBase64) body.voice_sample = voiceSampleBase64;

  const res = await fetch(`${BASE_URL}/nvidia/magpie-tts-zeroshot`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`TTS ${res.status}`);
  const d = (await res.json()) as any;
  return d.audio ?? d.base64 ?? "";
}

export async function embedFAQText(texts: string[]): Promise<number[][]> {
  const res = await fetch(`${BASE_URL}/embeddings`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "nvidia/nv-embedqa-e5-v5", input: texts, input_type: "passage" }),
  });
  if (!res.ok) throw new Error(`Embedding ${res.status}`);
  const d = (await res.json()) as any;
  return d.data.map((x: any) => x.embedding);
}

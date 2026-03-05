const DEFAULT_HF_MODEL = "Qwen/Qwen2.5-7B-Instruct:hf-inference";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type HfChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type HfChatRequestOptions = {
  messages: HfChatMessage[];
  maxTokens?: number;
  temperature?: number;
};

type HfChatSuccess = {
  ok: true;
  content: string;
  model: string;
};

type HfChatFailure = {
  ok: false;
  status: number;
  error: string;
  triedModels: string[];
};

export type HfChatResult = HfChatSuccess | HfChatFailure;

export const getHuggingFaceApiKey = () =>
  process.env.HUGGINGFACE_API_KEY ?? process.env.HF_API_KEY ?? process.env.API_KEY ?? null;

export const getHuggingFaceModel = () =>
  process.env.HUGGINGFACE_MODEL ?? process.env.HF_MODEL ?? DEFAULT_HF_MODEL;

export const getHuggingFaceRouterChatUrl = () =>
  process.env.HF_ROUTER_CHAT_URL ?? "https://router.huggingface.co/v1/chat/completions";

export const extractChatCompletionText = (payload: unknown): string | null => {
  if (!payload || typeof payload !== "object") return null;

  const candidate = payload as {
    choices?: Array<{ message?: { content?: unknown } }>;
  };

  const rawContent = candidate.choices?.[0]?.message?.content;
  if (typeof rawContent === "string") return rawContent.trim();

  if (Array.isArray(rawContent)) {
    const textParts = rawContent
      .map((part) => {
        if (!part || typeof part !== "object") return "";
        const textPart = part as { text?: unknown };
        return typeof textPart.text === "string" ? textPart.text : "";
      })
      .filter(Boolean);

    if (textParts.length > 0) return textParts.join("").trim();
  }

  return null;
};

export const extractProviderError = (payload: unknown): string | null => {
  if (!payload || typeof payload !== "object") return null;
  const candidate = payload as {
    error?: unknown;
    message?: unknown;
    detail?: unknown;
  };

  if (typeof candidate.error === "string") return candidate.error;
  if (candidate.error && typeof candidate.error === "object") {
    const nested = candidate.error as { message?: unknown; detail?: unknown };
    if (typeof nested.message === "string") return nested.message;
    if (typeof nested.detail === "string") return nested.detail;
  }
  if (typeof candidate.message === "string") return candidate.message;
  if (typeof candidate.detail === "string") return candidate.detail;
  return null;
};

const buildModelCandidates = (requestedModel: string): string[] => {
  const explicitProvider = process.env.HF_PROVIDER?.trim();
  if (requestedModel.includes(":")) return [requestedModel];

  return [
    explicitProvider ? `${requestedModel}:${explicitProvider}` : null,
    `${requestedModel}:preferred`,
    requestedModel,
    `${requestedModel}:featherless-ai`,
    `${requestedModel}:hf-inference`,
  ].filter((candidate): candidate is string => Boolean(candidate));
};

export const requestHuggingFaceChatCompletion = async ({
  messages,
  maxTokens = 400,
  temperature = 0.7,
}: HfChatRequestOptions): Promise<HfChatResult> => {
  const apiKey = getHuggingFaceApiKey();
  if (!apiKey) {
    return {
      ok: false,
      status: 500,
      error: "Hugging Face key missing. Set HUGGINGFACE_API_KEY, HF_API_KEY, or API_KEY in .env.",
      triedModels: [],
    };
  }

  const requestedModel = getHuggingFaceModel().trim();
  const modelCandidates = buildModelCandidates(requestedModel);
  const endpoint = getHuggingFaceRouterChatUrl();

  let lastFailure = "Unknown provider error.";
  for (const model of modelCandidates) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        temperature,
      }),
      cache: "no-store",
    });

    const rawBody = await response.text();
    let payload: unknown = null;
    try {
      payload = rawBody ? JSON.parse(rawBody) : null;
    } catch {
      payload = null;
    }

    if (response.ok) {
      const content = extractChatCompletionText(payload);
      if (content) {
        return { ok: true, content, model };
      }

      return {
        ok: false,
        status: 502,
        error: "Hugging Face returned an empty response.",
        triedModels: [model],
      };
    }

    const providerError =
      extractProviderError(payload) ??
      (rawBody ? rawBody.slice(0, 300).replace(/\s+/g, " ").trim() : "Unknown provider error.");
    lastFailure = `Hugging Face request failed (${response.status}): ${providerError} (model: ${model})`;

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        status: response.status,
        error: lastFailure,
        triedModels: [model],
      };
    }
  }

  return {
    ok: false,
    status: 500,
    error: lastFailure,
    triedModels: modelCandidates,
  };
};

export const DEFAULT_MODEL = "nvidia/nemotron-3.5-super-vl:free";
export const DEFAULT_CONTEXT_WINDOW_LENGTH = 4;

export type ModelKind = "chat" | "embedding";

export const MODEL_OPTIONS = [
  {
    id: DEFAULT_MODEL,
    label: "NVIDIA Nemotron 3.5 Super VL",
    kind: "chat"
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    label: "NVIDIA Nemotron 3 Ultra 550B",
    kind: "chat"
  },
  {
    id: "google/gemma-4-26b-a4b-it:free",
    label: "Google Gemma 4 26B A4B",
    kind: "chat"
  },
  {
    id: "nvidia/nemotron-3.5-embed-1b:free",
    label: "NVIDIA Nemotron 3.5 Embed 1B",
    kind: "embedding"
  },
  {
    id: "nvidia/nemotron-3.5-embed-8b:free",
    label: "NVIDIA Nemotron 3.5 Embed 8B",
    kind: "embedding"
  }
] as const satisfies ReadonlyArray<{ id: string; label: string; kind: ModelKind }>;

const RETIRED_MODELS: Record<string, string> = {
  "openai/gpt-oss-20b:free": DEFAULT_MODEL,
  "openai/gpt-oss-120b:free": DEFAULT_MODEL,
  "openrouter/free": DEFAULT_MODEL
};

export function getConfiguredModel() {
  const configuredModel = process.env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL;
  const resolvedModel = RETIRED_MODELS[configuredModel] || configuredModel;

  return isAvailableModel(resolvedModel) ? resolvedModel : DEFAULT_MODEL;
}

export function isAvailableModel(model: string) {
  return MODEL_OPTIONS.some((option) => option.id === model);
}

export function getModelKind(model: string): ModelKind | undefined {
  return MODEL_OPTIONS.find((option) => option.id === model)?.kind;
}

export function getContextWindowLength() {
  const configuredLength = Number.parseInt(process.env.CHAT_CONTEXT_WINDOW_LENGTH || "", 10);

  if (!Number.isFinite(configuredLength) || configuredLength < 0) {
    return DEFAULT_CONTEXT_WINDOW_LENGTH;
  }

  return configuredLength;
}

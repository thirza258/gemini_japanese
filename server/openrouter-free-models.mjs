export const DEFAULT_FREE_MODELS = [
  "openrouter/free",
  "google/gemma-4-26b-a4b-it:free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "cohere/north-mini-code:free",
  "liquid/lfm-2.5-2.6b:free",
  "recursive/flint-v1.0:free",
  "dots-studio/dots-3-note-preview:free",
];

export function getShuffledFreeModels(excludeModel = "") {
  const models = DEFAULT_FREE_MODELS.filter((model) => model !== excludeModel);
  for (let index = models.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [models[index], models[swap]] = [models[swap], models[index]];
  }
  return models;
}

export function isCreditExhausted(status, text) {
  if (status === 402) return true;
  if (!text) return false;
  const lower = String(text).toLowerCase();
  return (
    lower.includes("402") ||
    lower.includes("insufficient credit") ||
    lower.includes("payment required") ||
    lower.includes("credit limit") ||
    lower.includes("credits is over") ||
    lower.includes("credits are over") ||
    lower.includes("out of credits") ||
    lower.includes("balance is too low") ||
    lower.includes("quota")
  );
}

/**
 * Configured model first (when provided), then a shuffled free-model rotation.
 * Free models with a provider prefix ending in :free are retained as-is.
 */
export function getOpenRouterModelCandidates(configuredModel = "") {
  const configured = String(configuredModel || "").trim();
  const freeModels = getShuffledFreeModels(configured);
  if (!configured) return freeModels;
  return [configured, ...freeModels];
}
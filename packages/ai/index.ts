export * from "./provider.interface";
export * from "./validator";
export * from "./mock.provider";
export * from "./openrouter.provider";

import type { JapaneseAIProvider } from "./provider.interface";
import { OpenRouterJapaneseProvider, type OpenRouterConfig } from "./openrouter.provider";
import { MockJapaneseAIProvider } from "./mock.provider";

export function createAIProvider(
  type: "openrouter" | "mock" = "openrouter",
  config?: OpenRouterConfig
): JapaneseAIProvider {
  if (type === "mock" || !config?.baseUrl) {
    return new MockJapaneseAIProvider();
  }
  return new OpenRouterJapaneseProvider(config);
}

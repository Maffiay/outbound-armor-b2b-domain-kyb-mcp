// BYOK LLM provider registry & key-isolation helpers (Worldwide Agentic Web §4).
// Keys remain strictly in origin-scoped browser storage and are sent ONLY as Bearer headers
// to the visitor's active inference router—never into URLs, prompts, traces, or peer sites.

export const BYOK_STORAGE_KEY = "supplyguard_byok_profile_v1";

export const PROVIDER_PRESETS = {
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openai/gpt-4.1-mini",
    corsBrowserDirect: true,
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4.1-mini",
    corsBrowserDirect: true,
  },
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-2.5-flash",
    corsBrowserDirect: true,
  },
  otari: {
    id: "otari",
    label: "Mozilla Otari",
    baseUrl: "https://api.otari.ai/api/v1",
    defaultModel: "openai/gpt-4.1-mini",
    corsBrowserDirect: true,
  },
  custom: {
    id: "custom",
    label: "Custom OpenAI-Compatible",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openai/gpt-4.1-mini",
    corsBrowserDirect: true,
  },
};

export function createDefaultProfile() {
  return {
    provider: "openrouter",
    baseUrl: PROVIDER_PRESETS.openrouter.baseUrl,
    model: PROVIDER_PRESETS.openrouter.defaultModel,
    apiKey: "",
    mode: "offline_demo",
  };
}

export function loadByokProfile(storage = typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null) {
  const fallback = createDefaultProfile();
  if (!storage) {
    return fallback;
  }
  try {
    const raw = storage.getItem(BYOK_STORAGE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw);
    const preset = PROVIDER_PRESETS[parsed.provider] || PROVIDER_PRESETS.openrouter;
    const apiKey = typeof parsed.apiKey === "string" ? parsed.apiKey : "";
    return {
      provider: preset.id,
      baseUrl: typeof parsed.baseUrl === "string" && parsed.baseUrl.trim() ? parsed.baseUrl.trim() : preset.baseUrl,
      model: typeof parsed.model === "string" && parsed.model.trim() ? parsed.model.trim() : preset.defaultModel,
      apiKey,
      mode: apiKey ? "live_byok" : "offline_demo",
    };
  } catch {
    return fallback;
  }
}

export function saveByokProfile(profile, storage = typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null) {
  const preset = PROVIDER_PRESETS[profile?.provider] || PROVIDER_PRESETS.openrouter;
  const clean = {
    provider: preset.id,
    baseUrl: (profile?.baseUrl || preset.baseUrl).trim().replace(/\/+$/, ""),
    model: (profile?.model || preset.defaultModel).trim(),
    // Preserve exact visitor key verbatim (never damage/mutate credentials per §4).
    apiKey: typeof profile?.apiKey === "string" ? profile.apiKey : "",
  };
  clean.mode = clean.apiKey ? "live_byok" : "offline_demo";

  if (storage) {
    storage.setItem(BYOK_STORAGE_KEY, JSON.stringify(clean));
  }
  return clean;
}

export function clearByokProfile(storage = typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null) {
  if (storage) {
    storage.removeItem(BYOK_STORAGE_KEY);
  }
  return createDefaultProfile();
}

export function validateRouterBaseUrl(baseUrl) {
  if (typeof baseUrl !== "string" || !baseUrl.trim()) {
    return { valid: false, reason: "Router base URL is required." };
  }
  let parsed;
  try {
    parsed = new URL(baseUrl.trim());
  } catch {
    return { valid: false, reason: "Router base URL is not a valid URL." };
  }
  const isLoopback = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" || parsed.hostname === "[::1]";
  if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && isLoopback)) {
    return { valid: false, reason: "Router base URL must use HTTPS (loopback HTTP allowed for local dev only)." };
  }
  if (parsed.search || parsed.username || parsed.password) {
    return { valid: false, reason: "Router base URL must not embed credentials or query parameters." };
  }
  return { valid: true, origin: parsed.origin, normalized: baseUrl.trim().replace(/\/+$/, "") };
}

export function sanitizeForTrace(value, secretKey) {
  const key = typeof secretKey === "string" && secretKey.length >= 6 ? secretKey : "";
  const scrubString = (str) => {
    let out = String(str);
    if (key && out.includes(key)) {
      out = out.split(key).join("[REDACTED_BYOK_KEY]");
    }
    return out;
  };
  const walk = (item, depth = 0) => {
    if (depth > 16 || item === null || item === undefined) {
      return item;
    }
    if (typeof item === "string") {
      return scrubString(item);
    }
    if (Array.isArray(item)) {
      return item.map((el) => walk(el, depth + 1));
    }
    if (typeof item === "object") {
      const out = {};
      for (const [k, v] of Object.entries(item)) {
        if (/^(authorization|api[_-]?key|x-api-key|secret|token)$/i.test(k)) {
          out[k] = "[REDACTED]";
        } else {
          out[k] = walk(v, depth + 1);
        }
      }
      return out;
    }
    return item;
  };
  return walk(value);
}

export function buildRouterRequest({ profile, messages, tools, maxTokens = 800 }) {
  const check = validateRouterBaseUrl(profile?.baseUrl);
  if (!check.valid) {
    throw new Error(check.reason);
  }
  if (!profile?.apiKey) {
    throw new Error("Missing BYOK API key. Enter your provider key or use Zero-Key Offline Judge Demo Mode.");
  }
  const endpoint = `${check.normalized}/chat/completions`;
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${profile.apiKey}`,
  };
  const body = {
    model: profile.model || PROVIDER_PRESETS.openrouter.defaultModel,
    messages,
    temperature: 0.1,
    max_tokens: maxTokens,
  };
  if (Array.isArray(tools) && tools.length > 0) {
    body.tools = tools;
    body.tool_choice = "auto";
  }
  return { endpoint, headers, body, routerOrigin: check.origin };
}

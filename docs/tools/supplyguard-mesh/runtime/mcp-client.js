// Consent-gated Streamable-HTTP MCP client for browser runtimes (Spec §3.1, §5).
// Strictly enforces origin consent before any third-party request and NEVER forwards LLM BYOK keys.

export class ConsentGatedMcpClient {
  constructor({ denyOrigins = [], requestConsent = null, fetchImpl = null } = {}) {
    this.denyOrigins = new Set(denyOrigins.map((o) => String(o).toLowerCase()));
    this.approvedOrigins = new Set();
    this.requestConsent = requestConsent;
    this.fetchImpl = fetchImpl || (typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : null);
    this.nextId = 1;
  }

  validateEndpoint(urlText) {
    if (typeof urlText !== "string" || !urlText.trim()) {
      return { valid: false, reason: "MCP endpoint URL is required." };
    }
    let parsed;
    try {
      parsed = new URL(urlText.trim());
    } catch {
      return { valid: false, reason: "MCP endpoint is not a valid URL." };
    }
    const isLoopback = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" || parsed.hostname === "[::1]";
    if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && isLoopback)) {
      return { valid: false, reason: "MCP endpoint must use HTTPS." };
    }
    if (this.denyOrigins.has(parsed.origin.toLowerCase())) {
      return { valid: false, reason: `Origin ${parsed.origin} is blocked by peer_policy.deny_origins.` };
    }
    return { valid: true, origin: parsed.origin, url: parsed.href };
  }

  async ensureConsent(urlText, purpose) {
    const check = this.validateEndpoint(urlText);
    if (!check.valid) {
      return { approved: false, status: "blocked", reason: check.reason, origin: null };
    }
    if (this.approvedOrigins.has(check.origin)) {
      return { approved: true, status: "session_approved", origin: check.origin, url: check.url };
    }
    if (typeof this.requestConsent !== "function") {
      return {
        approved: false,
        status: "consent_required",
        reason: `Explicit visitor consent required before contacting ${check.origin}.`,
        origin: check.origin,
      };
    }
    const granted = await this.requestConsent({
      origin: check.origin,
      url: check.url,
      purpose,
    });
    if (!granted) {
      return {
        approved: false,
        status: "consent_denied",
        reason: `Visitor declined MCP contact with ${check.origin}.`,
        origin: check.origin,
      };
    }
    this.approvedOrigins.add(check.origin);
    return { approved: true, status: "approved", origin: check.origin, url: check.url };
  }

  revokeOrigin(origin) {
    this.approvedOrigins.delete(origin);
  }

  listApprovedOrigins() {
    return [...this.approvedOrigins];
  }

  async callRpc(urlText, method, params = {}, purpose = "MCP JSON-RPC invocation") {
    const consent = await this.ensureConsent(urlText, purpose);
    if (!consent.approved) {
      return { ok: false, status: consent.status, origin: consent.origin, error: consent.reason };
    }
    if (!this.fetchImpl) {
      return { ok: false, status: "error", origin: consent.origin, error: "Fetch API unavailable in this runtime." };
    }

    const rpcId = this.nextId++;
    const payload = {
      jsonrpc: "2.0",
      id: rpcId,
      method,
      params,
    };

    try {
      // Strictly omit visitor BYOK LLM credentials (§5 MCP disclosure).
      const response = await this.fetchImpl(consent.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        return {
          ok: false,
          status: "error",
          origin: consent.origin,
          httpStatus: response.status,
          error: `MCP endpoint returned HTTP ${response.status}.`,
        };
      }
      const data = await response.json();
      return {
        ok: !data.error,
        status: data.error ? "error" : "ok",
        origin: consent.origin,
        request: payload,
        response: data,
      };
    } catch (err) {
      return {
        ok: false,
        status: "cors_or_network_error",
        origin: consent.origin,
        request: payload,
        error: `Browser fetch failed (verify remote CORS headers): ${err.message}`,
      };
    }
  }
}

export function buildDeterministicMcpPreview(toolName, args, groundedResult) {
  return {
    protocol: "MCP-Streamable-HTTP/2025-11-25 (Offline Judge Demo Envelope)",
    network_contacted: false,
    jsonrpc_request: {
      jsonrpc: "2.0",
      id: `demo-${toolName}`,
      method: "tools/call",
      params: {
        name: toolName,
        arguments: args,
      },
    },
    jsonrpc_response: {
      jsonrpc: "2.0",
      id: `demo-${toolName}`,
      result: {
        isError: !groundedResult?.ok,
        structuredContent: groundedResult,
      },
    },
  };
}

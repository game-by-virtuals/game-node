export const VET402_CHECK_BASE = "https://vet402.com/api/v1/check";
const USER_AGENT = "game-vet402-check/0.1.0";

export type Vet402Verdict = "ALLOW" | "WARN" | "BLOCK";

export interface Vet402CheckSummary {
  verdict: Vet402Verdict;
  should_stop_payment: boolean;
  fail_open: boolean;
  recommendation: string | null;
  not_in_catalog?: boolean;
  reason_codes?: string[];
  reasons?: unknown[];
  canonical_url?: string | null;
  diagnose_url?: string | null;
  as_of?: string | null;
  note?: string | null;
  checked_url: string;
  error?: string;
}

export type Vet402CheckBody = Record<string, unknown> & {
  recommendation?: string | null;
  not_in_catalog?: boolean;
};

export function recommendationFromBody(body: Vet402CheckBody | null): Vet402Verdict | null {
  if (!body) return null;
  const raw = body.recommendation;
  if (typeof raw !== "string") return null;
  const upper = raw.toUpperCase();
  if (upper === "ALLOW" || upper === "WARN" || upper === "BLOCK") {
    return upper;
  }
  return null;
}

/** Map vet402 JSON to agent-facing summary. Fail-open except explicit BLOCK. */
export function normalizeVet402Check(
  checkedUrl: string,
  body: Vet402CheckBody | null,
  errorTag?: string
): Vet402CheckSummary {
  if (errorTag) {
    return {
      verdict: "ALLOW",
      should_stop_payment: false,
      fail_open: true,
      recommendation: null,
      checked_url: checkedUrl,
      error: errorTag,
      note: "vet402 check unavailable; proceeding (fail-open).",
    };
  }

  const rec = recommendationFromBody(body);
  let verdict: Vet402Verdict;
  if (rec) {
    verdict = rec;
  } else {
    verdict = "WARN";
  }

  return {
    verdict,
    should_stop_payment: verdict === "BLOCK",
    fail_open: false,
    recommendation: rec,
    not_in_catalog:
      typeof body?.not_in_catalog === "boolean" ? body.not_in_catalog : undefined,
    reason_codes: Array.isArray(body?.reason_codes)
      ? (body!.reason_codes as string[])
      : undefined,
    reasons: Array.isArray(body?.reasons) ? body!.reasons : undefined,
    canonical_url:
      typeof body?.canonical_url === "string" ? body.canonical_url : null,
    diagnose_url:
      typeof body?.diagnose_url === "string" ? body.diagnose_url : null,
    as_of: typeof body?.as_of === "string" ? body.as_of : null,
    note: typeof body?.note === "string" ? body.note : null,
    checked_url: checkedUrl,
  };
}

export interface FetchCheckResult {
  ok: boolean;
  body: Vet402CheckBody | null;
  error?: string;
}

export async function fetchVet402Check(
  targetUrl: string,
  options?: { fetchImpl?: typeof fetch; timeoutMs?: number }
): Promise<FetchCheckResult> {
  const fetchImpl = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? 15_000;
  const checkUrl = `${VET402_CHECK_BASE}?url=${encodeURIComponent(targetUrl)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(checkUrl, {
      method: "GET",
      headers: { Accept: "application/json", "User-Agent": USER_AGENT },
      signal: controller.signal,
    });
    const text = await response.text();
    let body: Vet402CheckBody | null = null;
    try {
      body = JSON.parse(text) as Vet402CheckBody;
    } catch {
      return { ok: false, body: null, error: "parse_error" };
    }
    if (!response.ok) {
      return { ok: false, body, error: "http_error" };
    }
    return { ok: true, body };
  } catch (e) {
    const tag =
      e instanceof Error && e.name === "AbortError" ? "timeout" : "network_error";
    return { ok: false, body: null, error: tag };
  } finally {
    clearTimeout(timer);
  }
}

export function formatSummaryForAgent(summary: Vet402CheckSummary): string {
  const lines = [
    `vet402 check for ${summary.checked_url}`,
    `verdict=${summary.verdict} should_stop_payment=${summary.should_stop_payment} fail_open=${summary.fail_open}`,
  ];
  if (summary.recommendation) {
    lines.push(`recommendation=${summary.recommendation}`);
  }
  if (summary.not_in_catalog !== undefined) {
    lines.push(`not_in_catalog=${summary.not_in_catalog}`);
  }
  if (summary.canonical_url) {
    lines.push(`canonical_url=${summary.canonical_url}`);
  }
  if (summary.diagnose_url) {
    lines.push(`diagnose_url=${summary.diagnose_url}`);
  }
  if (summary.note) {
    lines.push(`note=${summary.note}`);
  }
  if (summary.error) {
    lines.push(`check_error=${summary.error}`);
  }
  return lines.join("\n");
}
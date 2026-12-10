import type { PlaygroundFailure } from "../../../shared/playground-contracts";

/** A generation that failed for a reason the Playground can explain and suggest a next step for. */
export class PlaygroundError extends Error {
  constructor(
    readonly reason: PlaygroundFailure,
    readonly detail: string | null = null,
  ) {
    super(detail ?? reason);
    this.name = "PlaygroundError";
  }
}

/** Maps an HTTP failure from an image API to a reason the Playground can explain. */
export function httpFailure(status: number, body: string): PlaygroundError {
  const detail = body.slice(0, 500) || null;
  const lower = body.toLowerCase();
  if (status === 401 || status === 403 || lower.includes("api_key_invalid")) {
    return new PlaygroundError("invalid_key", detail);
  }
  if (lower.includes("insufficient_quota") || lower.includes("billing")) {
    return new PlaygroundError("no_credit", detail);
  }
  if (status === 429) return new PlaygroundError("rate_limited", detail);
  if (
    lower.includes("moderation") ||
    lower.includes("safety") ||
    lower.includes("content_policy")
  ) {
    return new PlaygroundError("blocked", detail);
  }
  return new PlaygroundError("failed", detail);
}

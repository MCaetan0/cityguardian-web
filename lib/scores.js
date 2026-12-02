/** Shared validation and ranking helpers for /api/scores */

export const NICK_RE = /^[A-Za-z0-9_-]{1,8}$/;
export const TOP_N = 5;
export const MAX_SCORE = 10_000_000;
export const KV_KEY = "cityguardian:top5";
export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX = 12;

export function normalizeName(raw) {
  return String(raw || "")
    .replace(/[^A-Za-z0-9_-]/g, "")
    .slice(0, 8);
}

export function isValidName(name) {
  return NICK_RE.test(name);
}

export function normalizeScore(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  const score = Math.floor(n);
  if (score < 0 || score > MAX_SCORE) return null;
  return score;
}

export function sanitizeScores(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((row) => ({
      name: normalizeName(row?.name),
      score: Math.floor(Number(row?.score) || 0),
      at: typeof row?.at === "string" ? row.at : new Date(0).toISOString(),
    }))
    .filter((row) => isValidName(row.name) && row.score >= 0 && row.score <= MAX_SCORE)
    .sort((a, b) => b.score - a.score || a.at.localeCompare(b.at))
    .slice(0, TOP_N);
}

/**
 * Merge a new score into the board.
 * Keeps one best entry per name. Returns { scores, accepted, place }.
 */
export function mergeScore(current, name, score) {
  const now = new Date().toISOString();
  const existing = sanitizeScores(current);
  const others = existing.filter((row) => row.name !== name);
  const previous = existing.find((row) => row.name === name);

  if (previous && previous.score >= score) {
    const place = existing.findIndex((row) => row.name === name) + 1;
    return {
      scores: existing,
      accepted: false,
      place: place > 0 ? place : null,
    };
  }

  const candidate = { name, score, at: now };
  const next = sanitizeScores([...others, candidate]);
  const place = next.findIndex((row) => row.name === name) + 1;
  const accepted = place > 0;
  return {
    scores: accepted ? next : existing,
    accepted,
    place: accepted ? place : null,
  };
}

export function clientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length) return fwd.split(",")[0].trim();
  if (Array.isArray(fwd) && fwd[0]) return String(fwd[0]).split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

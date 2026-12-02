import { Redis } from "@upstash/redis";
import {
  KV_KEY,
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
  clientIp,
  isValidName,
  mergeScore,
  normalizeName,
  normalizeScore,
  sanitizeScores,
} from "../lib/scores.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
};

function json(res, status, body) {
  res.statusCode = status;
  for (const [k, v] of Object.entries(cors)) res.setHeader(k, v);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function redisConfigured() {
  return Boolean(
    (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) ||
      (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)
  );
}

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return new Redis({ url, token });
}

async function readScores(redis) {
  try {
    const raw = await redis.get(KV_KEY);
    return sanitizeScores(raw);
  } catch (err) {
    console.error("redis get", err);
    return [];
  }
}

async function writeScores(redis, scores) {
  await redis.set(KV_KEY, sanitizeScores(scores));
}

async function rateLimit(redis, ip) {
  const key = `cityguardian:rl:${ip}`;
  try {
    const count = await redis.incr(key);
    if (count === 1) await redis.pexpire(key, RATE_LIMIT_WINDOW_MS);
    return count <= RATE_LIMIT_MAX;
  } catch (err) {
    console.error("rate limit", err);
    return true;
  }
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    return json(res, 204, {});
  }

  if (req.method === "GET") {
    if (!redisConfigured()) return json(res, 200, { scores: [] });
    const scores = await readScores(getRedis());
    return json(res, 200, { scores });
  }

  if (req.method !== "POST") {
    return json(res, 405, { error: "Method not allowed" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return json(res, 400, { error: "Invalid JSON" });
    }
  }
  if (!body || typeof body !== "object") {
    return json(res, 400, { error: "Invalid body" });
  }

  const name = normalizeName(body.name);
  const score = normalizeScore(body.score);
  if (!isValidName(name)) {
    return json(res, 400, { error: "Invalid name" });
  }
  if (score === null) {
    return json(res, 400, { error: "Invalid score" });
  }

  if (!redisConfigured()) {
    return json(res, 503, {
      error: "Leaderboard storage not configured",
      scores: [],
      accepted: false,
      place: null,
    });
  }

  const redis = getRedis();
  const ip = clientIp(req);
  const allowed = await rateLimit(redis, ip);
  if (!allowed) {
    return json(res, 429, { error: "Too many requests" });
  }

  try {
    const current = await readScores(redis);
    const result = mergeScore(current, name, score);
    if (result.accepted) {
      await writeScores(redis, result.scores);
    }
    return json(res, 200, result);
  } catch (err) {
    console.error("post scores", err);
    return json(res, 500, { error: "Failed to save score" });
  }
}

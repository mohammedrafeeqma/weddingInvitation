import crypto from "node:crypto";

const KEY = "ms_wedding_wishes_v1";
const MAX_WISHES = 500;
const MAX_PHOTO_BYTES = 28000;

function getRedisConfig() {
  const url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    "";
  return { url: url.replace(/\/+$/, ""), token };
}

async function redisCmd(command) {
  const { url, token } = getRedisConfig();
  if (!url || !token) {
    throw new Error("Redis environment variables are not configured.");
  }
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Redis HTTP ${res.status}: ${text}`);
  }
  const data = await res.json();
  if (data.error) {
    throw new Error(`Redis error: ${data.error}`);
  }
  return data.result;
}

function hashToken(token) {
  return crypto.createHash("sha256").update(String(token || "")).digest("hex");
}

function sanitizeText(value, maxLen) {
  return String(value || "").replace(/\r\n/g, "\n").trim().slice(0, maxLen);
}

function sanitizePhoto(value) {
  if (typeof value !== "string" || !value) return "";
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(value)) return "";
  if (value.length > MAX_PHOTO_BYTES) return "";
  return value;
}

function toPublicWish(raw) {
  return {
    id: raw.id,
    name: raw.name,
    relation: raw.relation || "",
    message: raw.message,
    photo: raw.photo || "",
    likes: Math.max(0, Number(raw.likes) || 0),
    reply: raw.reply || "",
    edited: !!raw.edited,
    createdAt: Number(raw.createdAt) || Date.now(),
  };
}

function isAdmin(request) {
  const adminKey = process.env.WISHES_ADMIN_KEY || "";
  if (!adminKey) return false;
  const provided = request.headers.get("x-admin-key") || "";
  if (provided.length !== adminKey.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(adminKey));
}

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

async function readAllRawWishes() {
  const hash = await redisCmd(["HGETALL", KEY]);
  if (!Array.isArray(hash) || hash.length === 0) return [];
  const items = [];
  for (let i = 0; i < hash.length; i += 2) {
    try {
      const parsed = JSON.parse(hash[i + 1]);
      if (parsed && parsed.id) items.push(parsed);
    } catch {
      // Skip malformed entries
    }
  }
  items.sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));
  return items;
}

export async function GET() {
  try {
    const items = await readAllRawWishes();
    return json(items.map(toPublicWish));
  } catch (err) {
    console.error("GET /api/wishes failed:", err);
    return json({ error: "Unable to load wishes right now." }, 503);
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return json({ error: "Invalid request body." }, 400);
    }

    const name = sanitizeText(body.name, 60);
    const relation = sanitizeText(body.relation, 32);
    const message = sanitizeText(body.message, 500);
    const photo = sanitizePhoto(body.photo);

    if (!name || !message) {
      return json({ error: "Name and message are required." }, 400);
    }

    const count = Number(await redisCmd(["HLEN", KEY])) || 0;
    if (count >= MAX_WISHES) {
      return json({ error: "Wish book has reached its limit." }, 429);
    }

    const id = `w_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const ownerToken = crypto.randomBytes(18).toString("hex");
    const record = {
      id,
      name,
      relation,
      message,
      photo,
      likes: 0,
      reply: "",
      edited: false,
      createdAt: Date.now(),
      ownerHash: hashToken(ownerToken),
    };

    await redisCmd(["HSET", KEY, id, JSON.stringify(record)]);
    return json({ wish: toPublicWish(record), ownerToken }, 201);
  } catch (err) {
    console.error("POST /api/wishes failed:", err);
    return json({ error: "Unable to save wish right now." }, 500);
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || !body.id) {
      return json({ error: "Invalid request body." }, 400);
    }

    const id = String(body.id);
    const rawStr = await redisCmd(["HGET", KEY, id]);
    if (!rawStr) {
      return json({ error: "Wish not found." }, 404);
    }

    const record = JSON.parse(rawStr);
    const action = body.action || "edit";

    if (action === "like") {
      const delta = Number(body.delta) >= 0 ? 1 : -1;
      record.likes = Math.max(0, (Number(record.likes) || 0) + delta);
      await redisCmd(["HSET", KEY, id, JSON.stringify(record)]);
      return json({ wish: toPublicWish(record) });
    }

    if (action === "reply") {
      if (!isAdmin(request)) {
        return json({ error: "Unauthorized." }, 403);
      }
      record.reply = sanitizeText(body.reply, 300);
      await redisCmd(["HSET", KEY, id, JSON.stringify(record)]);
      return json({ wish: toPublicWish(record) });
    }

    if (action === "edit") {
      const providedHash = hashToken(body.ownerToken || request.headers.get("x-owner-token") || "");
      if (!record.ownerHash || providedHash !== record.ownerHash) {
        if (!isAdmin(request)) {
          return json({ error: "You can only edit your own wish." }, 403);
        }
      }
      const name = sanitizeText(body.name, 60);
      const relation = sanitizeText(body.relation, 32);
      const message = sanitizeText(body.message, 500);
      if (!name || !message) {
        return json({ error: "Name and message are required." }, 400);
      }
      record.name = name;
      record.relation = relation;
      record.message = message;
      if (body.photo !== undefined) {
        record.photo = sanitizePhoto(body.photo);
      }
      record.edited = true;
      await redisCmd(["HSET", KEY, id, JSON.stringify(record)]);
      return json({ wish: toPublicWish(record) });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (err) {
    console.error("PATCH /api/wishes failed:", err);
    return json({ error: "Unable to update wish right now." }, 500);
  }
}

export async function DELETE(request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id") || "";
    if (!id) {
      return json({ error: "Missing wish id." }, 400);
    }

    const rawStr = await redisCmd(["HGET", KEY, id]);
    if (!rawStr) {
      return json({ error: "Wish not found." }, 404);
    }

    const record = JSON.parse(rawStr);
    const token = request.headers.get("x-owner-token") || "";
    const providedHash = hashToken(token);
    if ((!record.ownerHash || providedHash !== record.ownerHash) && !isAdmin(request)) {
      return json({ error: "You can only delete your own wish." }, 403);
    }

    await redisCmd(["HDEL", KEY, id]);
    return json({ deleted: true, id });
  } catch (err) {
    console.error("DELETE /api/wishes failed:", err);
    return json({ error: "Unable to delete wish right now." }, 500);
  }
}

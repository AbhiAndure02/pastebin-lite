import { NextRequest, NextResponse } from "next/server";
import kv from "@/lib/kv";
import { now as getNow } from "@/lib/time";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const key = `paste:${params.id}`;
  const now = getNow(req);

  // Lua script for atomic fetch + increment
  const script = `
    local data = redis.call("GET", KEYS[1])
    if not data then return nil end

    local obj = cjson.decode(data)

    if obj.expires_at ~= nil and tonumber(ARGV[1]) >= obj.expires_at then
      return "EXPIRED"
    end

    if obj.max_views ~= nil and obj.views >= obj.max_views then
      return "LIMIT"
    end

    obj.views = obj.views + 1
    redis.call("SET", KEYS[1], cjson.encode(obj))

    return cjson.encode(obj)
  `;

  const result = await kv.eval(script, [key], [now]);

  if (!result || result === "EXPIRED" || result === "LIMIT") {
    return NextResponse.json(
      { error: "Paste not found" },
      { status: 404 }
    );
  }

  const paste = JSON.parse(result as string);

  const remainingViews =
    paste.max_views === null
      ? null
      : Math.max(paste.max_views - paste.views, 0);

  return NextResponse.json({
    content: paste.content,
    remaining_views: remainingViews,
    expires_at: paste.expires_at
      ? new Date(paste.expires_at).toISOString()
      : null,
  });
}

import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import kv from "@/lib/kv";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { content, ttl_seconds, max_views } = body;

    // Validation
    if (typeof content !== "string" || content.trim().length === 0) {
      return NextResponse.json(
        { error: "content must be a non-empty string" },
        { status: 400 }
      );
    }

    if (
      ttl_seconds !== undefined &&
      (!Number.isInteger(ttl_seconds) || ttl_seconds < 1)
    ) {
      return NextResponse.json(
        { error: "ttl_seconds must be an integer >= 1" },
        { status: 400 }
      );
    }

    if (
      max_views !== undefined &&
      (!Number.isInteger(max_views) || max_views < 1)
    ) {
      return NextResponse.json(
        { error: "max_views must be an integer >= 1" },
        { status: 400 }
      );
    }

    const id = nanoid(10);
    const now = Date.now();

    const expires_at =
      ttl_seconds !== undefined ? now + ttl_seconds * 1000 : null;

    const pasteKey = `paste:${id}`;

    const paste = {
      content,
      created_at: now,
      expires_at,
      max_views: max_views ?? null,
      views: 0,
    };

    // Store paste
    await kv.set(pasteKey, paste);

    // Optional Redis TTL (safety net)
    if (ttl_seconds) {
      await kv.expire(pasteKey, ttl_seconds);
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ?? req.nextUrl.origin;

    return NextResponse.json({
      id,
      url: `${baseUrl}/p/${id}`,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }
}

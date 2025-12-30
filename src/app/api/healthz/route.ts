import { NextResponse } from "next/server";
import kv from "@/lib/kv";

export async function GET() {
  try {
    // Verify persistence layer access
    await kv.ping();

    return NextResponse.json(
      { ok: true },
      { status: 200 }
    );
  } catch {
    // If Redis is unreachable, still return JSON
    return NextResponse.json(
      { ok: false },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { safeEqualString } from "@/lib/auth";
import { TelegramUpdate, handleTelegramUpdate } from "@/lib/telegram";

export async function POST(request: NextRequest) {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    return NextResponse.json({ ok: true, disabled: true });
  }

  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (expectedSecret) {
    const incomingSecret = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
    if (!safeEqualString(incomingSecret, expectedSecret)) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }
  } else if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "WEBHOOK_SECRET_REQUIRED" }, { status: 503 });
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    await handleTelegramUpdate(update);
  } catch (error) {
    // Log but still return 200 so Telegram doesn't infinitely retry a malformed update
    console.error("Telegram webhook error:", error);
  }

  return NextResponse.json({ ok: true });
}

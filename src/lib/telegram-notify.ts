export interface TelegramReplyMarkup {
  inline_keyboard: Array<
    Array<{
      text: string;
      callback_data?: string;
      url?: string;
    }>
  >;
}

export async function callTelegramApi(
  method: string,
  payload: Record<string, unknown>
): Promise<unknown | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error(`Telegram API ${method} failed (${res.status}):`, text);
      return null;
    }
    return await res.json();
  } catch (error) {
    console.error(`Telegram API ${method} error:`, error);
    return null;
  }
}

export async function sendTelegramMessage(
  chatId: string | number,
  text: string,
  replyMarkup?: TelegramReplyMarkup
): Promise<void> {
  await callTelegramApi("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export async function editTelegramMessage(
  chatId: string | number,
  messageId: number,
  text: string,
  replyMarkup?: TelegramReplyMarkup
): Promise<void> {
  await callTelegramApi("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export async function answerTelegramCallback(
  callbackQueryId: string,
  text?: string
): Promise<void> {
  await callTelegramApi("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    ...(text ? { text } : {}),
  });
}

export async function notifyAdminBookingEvent(params: {
  type: "CREATED" | "CANCELLED";
  code: string;
  doctorName: string;
  room: string;
  date: string;
  slotTime: string;
  patientName: string;
  patientPhone: string;
  source: "WEB" | "TELEGRAM";
}): Promise<void> {
  const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!adminChatId || !token) return;

  const title =
    params.type === "CREATED"
      ? `<b>Yangi navbat (${params.source})</b>`
      : `<b>Navbat bekor qilindi</b>`;

  const lines = [
    title,
    `Kod: <code>${escapeHtml(params.code)}</code>`,
    `Shifokor: ${escapeHtml(params.doctorName)} (Xona ${escapeHtml(params.room)})`,
    `Sana/Vaqt: ${escapeHtml(params.date)} · ${escapeHtml(params.slotTime)}`,
    `Bemor: ${escapeHtml(params.patientName)}`,
    `Tel: ${escapeHtml(params.patientPhone)}`,
  ];

  await sendTelegramMessage(adminChatId, lines.join("\n"));
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

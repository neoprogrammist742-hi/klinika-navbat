import { prisma } from "./prisma";
import {
  BookingError,
  createAppointment,
  getAppointmentByCode,
  getDoctorSlots,
} from "./booking";
import {
  formatDateLong,
  getBookableDays,
  isDateInBookingRange,
  isSunday,
} from "./time";
import { Lang } from "./i18n";
import {
  TelegramReplyMarkup,
  answerTelegramCallback,
  editTelegramMessage,
  escapeHtml,
  sendTelegramMessage,
} from "./telegram-notify";
import { UZ_PHONE_REGEX, normalizeUzPhone } from "./validation";

export interface TelegramUpdate {
  message?: {
    message_id: number;
    chat: { id: number };
    text?: string;
  };
  callback_query?: {
    id: string;
    data?: string;
    message?: {
      message_id: number;
      chat: { id: number };
    };
  };
}

function getAppBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

function langKeyboard(): TelegramReplyMarkup {
  return {
    inline_keyboard: [
      [
        { text: "O'zbekcha (Lotin)", callback_data: "lang:uz" },
        { text: "Русский", callback_data: "lang:ru" },
      ],
    ],
  };
}

async function buildDoctorsView(lang: Lang): Promise<{
  text: string;
  markup: TelegramReplyMarkup;
}> {
  const doctors = await prisma.doctor.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  const text =
    lang === "ru"
      ? "<b>Онлайн-запись в клинику</b>\n\nВыберите врача:"
      : "<b>Klinikaga onlayn navbat olish</b>\n\nShifokorni tanlang:";

  const buttons = doctors.map((doc) => [
    {
      text: `${lang === "ru" ? doc.nameRu : doc.nameUz} · ${
        lang === "ru" ? doc.specialtyRu : doc.specialtyUz
      }`,
      callback_data: `doc:${doc.id}`,
    },
  ]);

  buttons.push([
    {
      text: lang === "ru" ? "Сменить язык (UZ / RU)" : "Tilni almashtirish (UZ / RU)",
      callback_data: "choose_lang",
    },
  ]);

  return { text, markup: { inline_keyboard: buttons } };
}

function buildDatesView(
  doctorId: string,
  doctorName: string,
  lang: Lang
): { text: string; markup: TelegramReplyMarkup } {
  const days = getBookableDays(7).filter((d) => !d.isSunday);
  const rows: TelegramReplyMarkup["inline_keyboard"] = [];

  for (let i = 0; i < days.length; i += 2) {
    const pair = days.slice(i, i + 2).map((d) => ({
      text: formatDateLong(d.date, lang),
      callback_data: `date:${doctorId}:${d.date}`,
    }));
    rows.push(pair);
  }

  rows.push([
    {
      text: lang === "ru" ? "← Назад к врачам" : "← Shifokorlarga qaytish",
      callback_data: "back_doctors",
    },
  ]);

  const text =
    lang === "ru"
      ? `<b>${escapeHtml(doctorName)}</b>\n\nВыберите дату приёма:`
      : `<b>${escapeHtml(doctorName)}</b>\n\nQabul sanasini tanlang:`;

  return { text, markup: { inline_keyboard: rows } };
}

async function buildSlotsView(
  doctorId: string,
  doctorName: string,
  dateStr: string,
  lang: Lang
): Promise<{ text: string; markup: TelegramReplyMarkup }> {
  const { slots } = await getDoctorSlots(doctorId, dateStr);
  const freeSlots = slots.filter((s) => s.status === "free");

  const rows: TelegramReplyMarkup["inline_keyboard"] = [];
  for (let i = 0; i < freeSlots.length; i += 4) {
    rows.push(
      freeSlots.slice(i, i + 4).map((s) => ({
        text: s.time,
        callback_data: `slot:${doctorId}:${dateStr}:${s.time}`,
      }))
    );
  }

  rows.push([
    {
      text: lang === "ru" ? "← Другая дата" : "← Boshqa sana",
      callback_data: `doc:${doctorId}`,
    },
  ]);

  const dateLabel = formatDateLong(dateStr, lang);
  const text =
    freeSlots.length > 0
      ? lang === "ru"
        ? `<b>${escapeHtml(doctorName)}</b>\n${escapeHtml(dateLabel)}\n\nВыберите свободное время:`
        : `<b>${escapeHtml(doctorName)}</b>\n${escapeHtml(dateLabel)}\n\nBo'sh vaqtni tanlang:`
      : lang === "ru"
        ? `<b>${escapeHtml(doctorName)}</b>\n${escapeHtml(dateLabel)}\n\nНа этот день свободных окон нет.`
        : `<b>${escapeHtml(doctorName)}</b>\n${escapeHtml(dateLabel)}\n\nBu kunga bo'sh vaqt qolmadi.`;

  return { text, markup: { inline_keyboard: rows } };
}

function bookingErrorText(code: string, lang: Lang): string {
  const map: Record<string, { uz: string; ru: string }> = {
    SLOT_TAKEN: {
      uz: "Afsuski, bu vaqt hozirgina band qilindi. /start bosib boshqa vaqt tanlang.",
      ru: "К сожалению, это время только что заняли. Нажмите /start и выберите другое время.",
    },
    SLOT_IN_PAST: {
      uz: "O'tib ketgan vaqtga yozilib bo'lmaydi. /start bosib qaytadan tanlang.",
      ru: "Нельзя записаться на прошедшее время. Нажмите /start для нового выбора.",
    },
    PHONE_LIMIT_DOCTOR: {
      uz: "Bu raqamda tanlangan shifokorga shu kun uchun faol navbat allaqachon mavjud.",
      ru: "На этот номер уже есть активная запись к этому врачу на выбранный день.",
    },
    PHONE_LIMIT_DAILY: {
      uz: "Bir kunda bitta raqamga ko'pi bilan 2 ta faol navbat olish mumkin.",
      ru: "На один номер можно оформить не более 2 активных записей в день.",
    },
  };
  const item = map[code];
  if (item) return lang === "ru" ? item.ru : item.uz;
  return lang === "ru"
    ? "Ошибка при оформлении записи. Попробуйте /start."
    : "Navbat olishda xatolik yuz berdi. /start orqali qaytadan urining.";
}

export async function handleTelegramUpdate(update: TelegramUpdate): Promise<void> {
  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = String(cq.message?.chat.id ?? "");
    const messageId = cq.message?.message_id;
    const data = cq.data ?? "";
    if (!chatId || !messageId) return;

    const session = await prisma.telegramSession.upsert({
      where: { chatId },
      update: {},
      create: { chatId, lang: "uz", step: "IDLE" },
    });
    const lang: Lang = session.lang === "ru" ? "ru" : "uz";

    await answerTelegramCallback(cq.id);

    if (data === "choose_lang") {
      await editTelegramMessage(
        chatId,
        messageId,
        "Tilni tanlang / Выберите язык:",
        langKeyboard()
      );
      return;
    }

    if (data.startsWith("lang:")) {
      const nextLang: Lang = data === "lang:ru" ? "ru" : "uz";
      await prisma.telegramSession.update({
        where: { chatId },
        data: { lang: nextLang, step: "IDLE" },
      });
      const view = await buildDoctorsView(nextLang);
      await editTelegramMessage(chatId, messageId, view.text, view.markup);
      return;
    }

    if (data === "back_doctors") {
      await prisma.telegramSession.update({
        where: { chatId },
        data: { step: "IDLE" },
      });
      const view = await buildDoctorsView(lang);
      await editTelegramMessage(chatId, messageId, view.text, view.markup);
      return;
    }

    if (data.startsWith("doc:")) {
      const doctorId = data.slice(4);
      const doc = await prisma.doctor.findFirst({
        where: { id: doctorId, isActive: true },
      });
      if (!doc) return;
      const docName = lang === "ru" ? doc.nameRu : doc.nameUz;
      const view = buildDatesView(doc.id, docName, lang);
      await editTelegramMessage(chatId, messageId, view.text, view.markup);
      return;
    }

    if (data.startsWith("date:")) {
      const [, doctorId, dateStr] = data.split(":");
      if (!doctorId || !isDateInBookingRange(dateStr) || isSunday(dateStr)) return;
      const doc = await prisma.doctor.findFirst({
        where: { id: doctorId, isActive: true },
      });
      if (!doc) return;
      const docName = lang === "ru" ? doc.nameRu : doc.nameUz;
      const view = await buildSlotsView(doc.id, docName, dateStr, lang);
      await editTelegramMessage(chatId, messageId, view.text, view.markup);
      return;
    }

    if (data.startsWith("slot:")) {
      const [, doctorId, dateStr, slotTime] = data.split(":");
      if (!doctorId || !dateStr || !slotTime) return;

      await prisma.telegramSession.update({
        where: { chatId },
        data: {
          step: "AWAITING_NAME",
          doctorId,
          appointmentDate: dateStr,
          slotTime,
        },
      });

      const prompt =
        lang === "ru"
          ? `Выбрано время: <b>${escapeHtml(formatDateLong(dateStr, lang))} · ${escapeHtml(slotTime)}</b>\n\nВведите ваше <b>имя и фамилию</b>:`
          : `Tanlangan vaqt: <b>${escapeHtml(formatDateLong(dateStr, lang))} · ${escapeHtml(slotTime)}</b>\n\n<b>Ism va familiyangizni</b> yozib yuboring:`;

      await editTelegramMessage(chatId, messageId, prompt);
      return;
    }

    return;
  }

  const msg = update.message;
  if (!msg?.text) return;

  const chatId = String(msg.chat.id);
  const text = msg.text.trim();

  const session = await prisma.telegramSession.upsert({
    where: { chatId },
    update: {},
    create: { chatId, lang: "uz", step: "IDLE" },
  });
  const lang: Lang = session.lang === "ru" ? "ru" : "uz";

  if (text === "/start" || text === "/book") {
    await prisma.telegramSession.update({
      where: { chatId },
      data: {
        step: "IDLE",
        doctorId: null,
        appointmentDate: null,
        slotTime: null,
        patientName: null,
      },
    });
    const view = await buildDoctorsView(lang);
    await sendTelegramMessage(chatId, view.text, view.markup);
    return;
  }

  if (text === "/lang") {
    await sendTelegramMessage(chatId, "Tilni tanlang / Выберите язык:", langKeyboard());
    return;
  }

  if (text.startsWith("/check")) {
    const code = text.replace("/check", "").trim().toUpperCase();
    const ticket = code ? await getAppointmentByCode(code) : null;
    if (!ticket) {
      await sendTelegramMessage(
        chatId,
        lang === "ru"
          ? "Укажите код после команды, например: <code>/check NV-4821</code>"
          : "Buyruqdan keyin kodni yozing, masalan: <code>/check NV-4821</code>"
      );
      return;
    }

    const docName = lang === "ru" ? ticket.doctor.nameRu : ticket.doctor.nameUz;
    const statusText =
      ticket.status === "ARRIVED"
        ? lang === "ru"
          ? "Пришёл"
          : "Keldi"
        : ticket.status === "CANCELLED"
          ? lang === "ru"
            ? "Отменён"
            : "Bekor qilindi"
          : lang === "ru"
            ? "Ожидается"
            : "Kutilmoqda";

    await sendTelegramMessage(
      chatId,
      [
        `<b>${escapeHtml(ticket.code)}</b> — ${escapeHtml(statusText)}`,
        `${escapeHtml(docName)} (${lang === "ru" ? "Каб." : "Xona"} ${escapeHtml(ticket.doctor.room)})`,
        `${escapeHtml(formatDateLong(ticket.appointmentDate, lang))} · ${escapeHtml(ticket.slotTime)}`,
      ].join("\n")
    );
    return;
  }

  if (session.step === "AWAITING_NAME") {
    if (text.length < 2 || text.length > 80) {
      await sendTelegramMessage(
        chatId,
        lang === "ru"
          ? "Имя должно быть от 2 до 80 символов. Попробуйте снова:"
          : "Ism 2 dan 80 tagacha belgi bo'lishi kerak. Qaytadan kiriting:"
      );
      return;
    }

    await prisma.telegramSession.update({
      where: { chatId },
      data: {
        step: "AWAITING_PHONE",
        patientName: text,
      },
    });

    await sendTelegramMessage(
      chatId,
      lang === "ru"
        ? "Введите номер телефона в формате <code>+998901234567</code>:"
        : "Telefon raqamingizni <code>+998901234567</code> formatida yuboring:"
    );
    return;
  }

  if (session.step === "AWAITING_PHONE") {
    const normalized = normalizeUzPhone(text);
    if (!UZ_PHONE_REGEX.test(normalized)) {
      await sendTelegramMessage(
        chatId,
        lang === "ru"
          ? "Неверный формат. Введите номер так: <code>+998901234567</code>"
          : "Format noto'g'ri. Raqamni quyidagicha kiriting: <code>+998901234567</code>"
      );
      return;
    }

    if (
      !session.doctorId ||
      !session.appointmentDate ||
      !session.slotTime ||
      !session.patientName
    ) {
      await prisma.telegramSession.update({
        where: { chatId },
        data: { step: "IDLE" },
      });
      await sendTelegramMessage(
        chatId,
        lang === "ru"
          ? "Сессия устарела. Нажмите /start."
          : "Sessiya eskirdi. /start buyrug'ini bosing."
      );
      return;
    }

    try {
      const created = await createAppointment({
        doctorId: session.doctorId,
        appointmentDate: session.appointmentDate,
        slotTime: session.slotTime,
        patientName: session.patientName,
        patientPhone: normalized,
        source: "TELEGRAM",
        telegramChatId: chatId,
      });

      await prisma.telegramSession.update({
        where: { chatId },
        data: {
          step: "IDLE",
          doctorId: null,
          appointmentDate: null,
          slotTime: null,
          patientName: null,
        },
      });

      const docName = lang === "ru" ? created.doctor.nameRu : created.doctor.nameUz;
      const ticketUrl = `${getAppBaseUrl()}/ticket/${created.code}`;

      const confirmMsg =
        lang === "ru"
          ? [
              `<b>Запись подтверждена!</b>`,
              `Код очереди: <code>${escapeHtml(created.code)}</code>`,
              `Врач: ${escapeHtml(docName)} (Каб. ${escapeHtml(created.doctor.room)})`,
              `Дата и время: ${escapeHtml(formatDateLong(created.appointmentDate, lang))} · ${escapeHtml(created.slotTime)}`,
              `Пациент: ${escapeHtml(created.patientName)}`,
            ].join("\n")
          : [
              `<b>Navbat tasdiqlandi!</b>`,
              `Navbat kodi: <code>${escapeHtml(created.code)}</code>`,
              `Shifokor: ${escapeHtml(docName)} (Xona ${escapeHtml(created.doctor.room)})`,
              `Sana va vaqt: ${escapeHtml(formatDateLong(created.appointmentDate, lang))} · ${escapeHtml(created.slotTime)}`,
              `Bemor: ${escapeHtml(created.patientName)}`,
            ].join("\n");

      await sendTelegramMessage(chatId, confirmMsg, {
        inline_keyboard: [
          [
            {
              text: lang === "ru" ? "Открыть талон" : "Chekni ochish",
              url: ticketUrl,
            },
          ],
          [
            {
              text: lang === "ru" ? "Новая запись" : "Yana navbat olish",
              callback_data: "back_doctors",
            },
          ],
        ],
      });
    } catch (err) {
      await prisma.telegramSession.update({
        where: { chatId },
        data: { step: "IDLE" },
      });
      const code = err instanceof BookingError ? err.code : "GENERIC";
      await sendTelegramMessage(chatId, bookingErrorText(code, lang));
    }
    return;
  }

  // Fallback helper message
  await sendTelegramMessage(
    chatId,
    lang === "ru"
      ? "Нажмите /start для записи к врачу или /check NV-XXXX для проверки талона."
      : "Navbat olish uchun /start yoki chekni tekshirish uchun /check NV-XXXX yuboring."
  );
}

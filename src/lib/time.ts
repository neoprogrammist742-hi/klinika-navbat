export const CLINIC_TIMEZONE = "Asia/Tashkent";
export const BOOKING_HORIZON_DAYS = 14;

/**
 * 30-minute clinic slots within 09:00–17:00 working hours (last slot 16:30–17:00).
 */
export const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
] as const;

export type TimeSlot = (typeof TIME_SLOTS)[number];

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function slotToMinutes(slot: string): number {
  const [h, m] = slot.split(":").map(Number);
  return h * 60 + m;
}

export function getTashkentNow(nowMs: number = Date.now()): {
  date: string;
  minutesFromMidnight: number;
  timeString: string;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(new Date(nowMs));
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === "24" ? "00" : map.hour;
  const date = `${map.year}-${map.month}-${map.day}`;
  const minutesFromMidnight = Number(hour) * 60 + Number(map.minute);

  return {
    date,
    minutesFromMidnight,
    timeString: `${hour}:${map.minute}`,
  };
}

export function parseDateUTC(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const dt = parseDateUTC(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getWeekday(dateStr: string): number {
  return parseDateUTC(dateStr).getUTCDay(); // 0 = Sunday
}

export function isSunday(dateStr: string): boolean {
  return getWeekday(dateStr) === 0;
}

export function isValidDateFormat(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function isValidSlot(slot: string): slot is TimeSlot {
  return (TIME_SLOTS as readonly string[]).includes(slot);
}

export function isDateInBookingRange(dateStr: string, nowMs: number = Date.now()): boolean {
  if (!isValidDateFormat(dateStr)) return false;
  const { date: today } = getTashkentNow(nowMs);
  const maxDate = addDaysToDateStr(today, BOOKING_HORIZON_DAYS - 1);
  return dateStr >= today && dateStr <= maxDate;
}

export function isSlotInPast(
  dateStr: string,
  slot: string,
  nowMs: number = Date.now()
): boolean {
  const { date: today, minutesFromMidnight } = getTashkentNow(nowMs);
  if (dateStr < today) return true;
  if (dateStr > today) return false;
  return slotToMinutes(slot) <= minutesFromMidnight;
}

export interface BookableDay {
  date: string;
  weekday: number;
  isToday: boolean;
  isSunday: boolean;
}

export function getBookableDays(
  horizonDays: number = BOOKING_HORIZON_DAYS,
  nowMs: number = Date.now()
): BookableDay[] {
  const { date: today } = getTashkentNow(nowMs);
  const days: BookableDay[] = [];
  for (let i = 0; i < horizonDays; i++) {
    const date = addDaysToDateStr(today, i);
    const weekday = getWeekday(date);
    days.push({
      date,
      weekday,
      isToday: i === 0,
      isSunday: weekday === 0,
    });
  }
  return days;
}

export function getDefaultOpenDate(nowMs: number = Date.now()): string {
  const days = getBookableDays(BOOKING_HORIZON_DAYS, nowMs);
  const { minutesFromMidnight } = getTashkentNow(nowMs);
  const lastSlotMinutes = slotToMinutes(TIME_SLOTS[TIME_SLOTS.length - 1]);

  // If today is Sunday or all of today's slots have already passed, pick next open day
  const firstOpen = days.find((d) => {
    if (d.isSunday) return false;
    if (d.isToday && minutesFromMidnight >= lastSlotMinutes) return false;
    return true;
  });

  return firstOpen ? firstOpen.date : days[0].date;
}

const UZ_MONTHS = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
];

const RU_MONTHS = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

const UZ_WEEKDAYS_SHORT = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];
const RU_WEEKDAYS_SHORT = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

const UZ_WEEKDAYS_LONG = [
  "Yakshanba",
  "Dushanba",
  "Seshanba",
  "Chorshanba",
  "Payshanba",
  "Juma",
  "Shanba",
];
const RU_WEEKDAYS_LONG = [
  "Воскресенье",
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
];

export function formatShortWeekday(weekday: number, lang: "uz" | "ru"): string {
  return lang === "ru" ? RU_WEEKDAYS_SHORT[weekday] : UZ_WEEKDAYS_SHORT[weekday];
}

export function formatDateLong(dateStr: string, lang: "uz" | "ru"): string {
  if (!isValidDateFormat(dateStr)) return dateStr;
  const [, mStr, dStr] = dateStr.split("-");
  const dayNum = Number(dStr);
  const monthIdx = Number(mStr) - 1;
  const wd = getWeekday(dateStr);

  if (lang === "ru") {
    return `${dayNum} ${RU_MONTHS[monthIdx]}, ${RU_WEEKDAYS_LONG[wd]}`;
  }
  return `${dayNum}-${UZ_MONTHS[monthIdx]}, ${UZ_WEEKDAYS_LONG[wd]}`;
}

export function formatSlotEnd(slot: string): string {
  const total = slotToMinutes(slot) + 30;
  const h = String(Math.floor(total / 60)).padStart(2, "0");
  const m = String(total % 60).padStart(2, "0");
  return `${h}:${m}`;
}

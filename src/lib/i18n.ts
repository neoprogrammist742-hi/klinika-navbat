export type Lang = "uz" | "ru";

export interface Dictionary {
  brandName: string;
  brandSub: string;
  navBook: string;
  navCheckTicket: string;
  navAdmin: string;
  heroTitle: string;
  heroDesc: string;
  workingHoursBadge: string;
  step1Title: string;
  step2Title: string;
  step3Title: string;
  roomLabel: string;
  experienceLabel: (years: number) => string;
  selectedDoctor: string;
  todayLabel: string;
  tomorrowLabel: string;
  sundayClosed: string;
  sundayNotice: string;
  slotsFreeCount: (free: number) => string;
  noSlotsLeft: string;
  legendFree: string;
  legendSelected: string;
  legendBusy: string;
  legendPassed: string;
  patientNameLabel: string;
  patientNamePlaceholder: string;
  patientPhoneLabel: string;
  patientPhoneHint: string;
  patientNoteLabel: string;
  patientNotePlaceholder: string;
  summaryTitle: string;
  summaryDoctor: string;
  summaryDate: string;
  summaryTime: string;
  summaryEmpty: string;
  submitBooking: string;
  submittingBooking: string;
  privacyHint: string;
  // Errors
  errSelectDoctor: string;
  errSelectSlot: string;
  errNameShort: string;
  errInvalidPhone: string;
  errSlotTaken: string;
  errSlotPast: string;
  errSunday: string;
  errPhoneLimitDoctor: string;
  errPhoneLimitDaily: string;
  errRateLimited: string;
  errGeneric: string;
  // Ticket page
  ticketTitle: string;
  ticketSubtitle: string;
  ticketCodeLabel: string;
  copyCode: string;
  codeCopied: string;
  printTicket: string;
  bookAnother: string;
  statusLabel: string;
  statusPending: string;
  statusArrived: string;
  statusCancelled: string;
  patientLabel: string;
  phoneLabel: string;
  noteLabel: string;
  sourceLabel: string;
  cancelTicketTitle: string;
  cancelTicketDesc: string;
  cancelPhonePlaceholder: string;
  cancelButton: string;
  cancellingButton: string;
  cancelSuccess: string;
  cancelPhoneMismatch: string;
  // Check page
  checkTitle: string;
  checkDesc: string;
  checkInputLabel: string;
  checkInputPlaceholder: string;
  checkButton: string;
  checkNotFound: string;
  // Admin
  adminLoginTitle: string;
  adminLoginDesc: string;
  adminUsername: string;
  adminPassword: string;
  adminSignIn: string;
  adminInvalidCreds: string;
  adminDashboardTitle: string;
  adminLogout: string;
  adminBackToSite: string;
  adminFilterDate: string;
  adminFilterAllDates: string;
  adminFilterDoctor: string;
  adminFilterAllDoctors: string;
  adminFilterStatus: string;
  adminFilterAllStatuses: string;
  adminSearchPlaceholder: string;
  adminTotal: string;
  adminEmpty: string;
  adminActionArrived: string;
  adminActionCancel: string;
  adminActionRestore: string;
  adminRefresh: string;
}

const UZ: Dictionary = {
  brandName: "KlinikaNavbat",
  brandSub: "Onlayn registratura",
  navBook: "Navbat olish",
  navCheckTicket: "Navbatni tekshirish",
  navAdmin: "Admin",
  heroTitle: "Shifokor qabuliga onlayn yoziling",
  heroDesc: "Mutaxassis va qulay vaqtni tanlang — registraturada kutmasdan, aniq vaqtda kiring.",
  workingHoursBadge: "Du–Sh · 09:00–17:00 (30 daq.)",
  step1Title: "1. Shifokorni tanlang",
  step2Title: "2. Sana va bo'sh vaqt",
  step3Title: "3. Bemor ma'lumotlari",
  roomLabel: "Xona",
  experienceLabel: (years) => `${years} yil tajriba`,
  selectedDoctor: "Tanlandi",
  todayLabel: "Bugun",
  tomorrowLabel: "Ertaga",
  sundayClosed: "Dam olish",
  sundayNotice: "Yakshanba kuni klinika dam oladi. Boshqa kunni tanlang.",
  slotsFreeCount: (free) => `${free} ta bo'sh vaqt`,
  noSlotsLeft: "Bu kunga bo'sh vaqt qolmadi",
  legendFree: "Bo'sh",
  legendSelected: "Tanlangan",
  legendBusy: "Band",
  legendPassed: "O'tib ketgan",
  patientNameLabel: "Ism va familiya",
  patientNamePlaceholder: "Masalan, Azizbek Olimov",
  patientPhoneLabel: "Telefon raqam",
  patientPhoneHint: "Format: +998 90 123 45 67",
  patientNoteLabel: "Qisqa izoh (ixtiyoriy)",
  patientNotePlaceholder: "Masalan, birlamchi ko'rik yoki tahlil natijasi",
  summaryTitle: "Navbat xulosasi",
  summaryDoctor: "Shifokor",
  summaryDate: "Sana",
  summaryTime: "Qabul vaqti",
  summaryEmpty: "Davom etish uchun shifokor va bo'sh vaqtni tanlang",
  submitBooking: "Navbatni tasdiqlash",
  submittingBooking: "Yozilmoqda...",
  privacyHint: "Qabuldan 10 daqiqa oldin kelishingizni so'raymiz.",
  errSelectDoctor: "Iltimos, shifokorni tanlang.",
  errSelectSlot: "Iltimos, bo'sh vaqtni tanlang.",
  errNameShort: "Ism kamida 2 ta harfdan iborat bo'lishi kerak.",
  errInvalidPhone: "Telefon raqamini +998XXXXXXXXX formatida kiriting.",
  errSlotTaken: "Afsuski, bu vaqt hozirgina band qilindi. Boshqa bo'sh vaqtni tanlang.",
  errSlotPast: "O'tib ketgan vaqtga yozilib bo'lmaydi.",
  errSunday: "Yakshanba kuni qabul mavjud emas.",
  errPhoneLimitDoctor: "Bu telefon raqamida tanlangan shifokorga shu kun uchun faol navbat allaqachon bor.",
  errPhoneLimitDaily: "Bir kunda bitta telefon raqamiga ko'pi bilan 2 ta faol navbat olish mumkin.",
  errRateLimited: "Juda ko'p urinish bo'ldi. Bir necha daqiqadan so'ng qaytadan urining.",
  errGeneric: "Xatolik yuz berdi. Qaytadan urinib ko'ring.",
  ticketTitle: "Navbat tasdiqlandi",
  ticketSubtitle: "Klinikaga kelganingizda ushbu kodni registraturaga ko'rsating",
  ticketCodeLabel: "Navbat kodi",
  copyCode: "Kodni nusxalash",
  codeCopied: "Nusxalandi",
  printTicket: "Chop etish",
  bookAnother: "Yana navbat olish",
  statusLabel: "Holati",
  statusPending: "Kutilmoqda",
  statusArrived: "Keldi",
  statusCancelled: "Bekor qilindi",
  patientLabel: "Bemor",
  phoneLabel: "Telefon",
  noteLabel: "Izoh",
  sourceLabel: "Manba",
  cancelTicketTitle: "Navbatni bekor qilish",
  cancelTicketDesc: "Agar rejangiz o'zgargan bo'lsa, telefon raqamingizni tasdiqlab vaqtni boshqa bemorlar uchun bo'shatishingiz mumkin.",
  cancelPhonePlaceholder: "+998 90 123 45 67",
  cancelButton: "Navbatni bekor qilish",
  cancellingButton: "Bekor qilinmoqda...",
  cancelSuccess: "Navbatingiz bekor qilindi va vaqt qayta bo'shatildi.",
  cancelPhoneMismatch: "Telefon raqami ushbu navbat bilan mos kelmadi.",
  checkTitle: "Navbatni tekshirish",
  checkDesc: "Tasdiqlashda berilgan navbat kodini kiriting (masalan, NV-4821).",
  checkInputLabel: "Navbat kodi",
  checkInputPlaceholder: "NV-4821",
  checkButton: "Tekshirish",
  checkNotFound: "Bunday kodli navbat topilmadi.",
  adminLoginTitle: "Registratura / Admin",
  adminLoginDesc: "Navbatlarni boshqarish uchun tizimga kiring.",
  adminUsername: "Login",
  adminPassword: "Parol",
  adminSignIn: "Kirish",
  adminInvalidCreds: "Login yoki parol noto'g'ri.",
  adminDashboardTitle: "Navbatlar boshqaruvi",
  adminLogout: "Chiqish",
  adminBackToSite: "Bemor sahifasi",
  adminFilterDate: "Sana",
  adminFilterAllDates: "Barcha sanalar",
  adminFilterDoctor: "Shifokor",
  adminFilterAllDoctors: "Barcha shifokorlar",
  adminFilterStatus: "Holat",
  adminFilterAllStatuses: "Barcha holatlar",
  adminSearchPlaceholder: "Kod (NV-...), ism yoki telefon...",
  adminTotal: "Jami",
  adminEmpty: "Tanlangan filtrlar bo'yicha navbat topilmadi.",
  adminActionArrived: "Keldi",
  adminActionCancel: "Bekor qilish",
  adminActionRestore: "Tiklash",
  adminRefresh: "Yangilash",
};

const RU: Dictionary = {
  brandName: "KlinikaNavbat",
  brandSub: "Онлайн-регистратура",
  navBook: "Записаться",
  navCheckTicket: "Проверить талон",
  navAdmin: "Админ",
  heroTitle: "Онлайн-запись к врачу",
  heroDesc: "Выберите специалиста и удобное время — приходите к своему часу без очереди в регистратуре.",
  workingHoursBadge: "Пн–Сб · 09:00–17:00 (30 мин)",
  step1Title: "1. Выберите врача",
  step2Title: "2. Дата и свободное время",
  step3Title: "3. Данные пациента",
  roomLabel: "Каб.",
  experienceLabel: (years) => `Стаж ${years} лет`,
  selectedDoctor: "Выбран",
  todayLabel: "Сегодня",
  tomorrowLabel: "Завтра",
  sundayClosed: "Выходной",
  sundayNotice: "В воскресенье клиника не работает. Пожалуйста, выберите другой день.",
  slotsFreeCount: (free) => `Свободно: ${free}`,
  noSlotsLeft: "На этот день свободных окон нет",
  legendFree: "Свободно",
  legendSelected: "Выбрано",
  legendBusy: "Занято",
  legendPassed: "Прошло",
  patientNameLabel: "Имя и фамилия",
  patientNamePlaceholder: "Например, Азизбек Олимов",
  patientPhoneLabel: "Номер телефона",
  patientPhoneHint: "Формат: +998 90 123 45 67",
  patientNoteLabel: "Комментарий (необязательно)",
  patientNotePlaceholder: "Например, первичный приём или результаты анализов",
  summaryTitle: "Итог записи",
  summaryDoctor: "Врач",
  summaryDate: "Дата",
  summaryTime: "Время приёма",
  summaryEmpty: "Выберите врача и свободное время для продолжения",
  submitBooking: "Подтвердить запись",
  submittingBooking: "Оформление...",
  privacyHint: "Пожалуйста, приходите за 10 минут до начала приёма.",
  errSelectDoctor: "Пожалуйста, выберите врача.",
  errSelectSlot: "Пожалуйста, выберите свободное время.",
  errNameShort: "Имя должно содержать минимум 2 символа.",
  errInvalidPhone: "Введите номер в формате +998XXXXXXXXX.",
  errSlotTaken: "К сожалению, это время только что заняли. Выберите другое окно.",
  errSlotPast: "Нельзя записаться на прошедшее время.",
  errSunday: "В воскресенье приём не ведётся.",
  errPhoneLimitDoctor: "На этот номер уже есть активная запись к выбранному врачу на этот день.",
  errPhoneLimitDaily: "На один номер можно оформить не более 2 активных записей в день.",
  errRateLimited: "Слишком много попыток. Повторите через несколько минут.",
  errGeneric: "Произошла ошибка. Попробуйте ещё раз.",
  ticketTitle: "Запись подтверждена",
  ticketSubtitle: "Покажите этот код в регистратуре по приходе в клинику",
  ticketCodeLabel: "Код очереди",
  copyCode: "Копировать код",
  codeCopied: "Скопировано",
  printTicket: "Распечатать",
  bookAnother: "Новая запись",
  statusLabel: "Статус",
  statusPending: "Ожидается",
  statusArrived: "Пришёл",
  statusCancelled: "Отменён",
  patientLabel: "Пациент",
  phoneLabel: "Телефон",
  noteLabel: "Примечание",
  sourceLabel: "Источник",
  cancelTicketTitle: "Отменить запись",
  cancelTicketDesc: "Если планы изменились, подтвердите номер телефона, чтобы освободить время для других пациентов.",
  cancelPhonePlaceholder: "+998 90 123 45 67",
  cancelButton: "Отменить запись",
  cancellingButton: "Отмена...",
  cancelSuccess: "Запись отменена, время снова доступно для записи.",
  cancelPhoneMismatch: "Номер телефона не совпадает с указанным при записи.",
  checkTitle: "Проверить талон",
  checkDesc: "Введите код очереди, полученный при записи (например, NV-4821).",
  checkInputLabel: "Код очереди",
  checkInputPlaceholder: "NV-4821",
  checkButton: "Проверить",
  checkNotFound: "Запись с таким кодом не найдена.",
  adminLoginTitle: "Регистратура / Админ",
  adminLoginDesc: "Войдите для управления очередью.",
  adminUsername: "Логин",
  adminPassword: "Пароль",
  adminSignIn: "Войти",
  adminInvalidCreds: "Неверный логин или пароль.",
  adminDashboardTitle: "Управление очередью",
  adminLogout: "Выйти",
  adminBackToSite: "К записи",
  adminFilterDate: "Дата",
  adminFilterAllDates: "Все даты",
  adminFilterDoctor: "Врач",
  adminFilterAllDoctors: "Все врачи",
  adminFilterStatus: "Статус",
  adminFilterAllStatuses: "Все статусы",
  adminSearchPlaceholder: "Код (NV-...), имя или телефон...",
  adminTotal: "Всего",
  adminEmpty: "По выбранным фильтрам записей не найдено.",
  adminActionArrived: "Пришёл",
  adminActionCancel: "Отменить",
  adminActionRestore: "Восстановить",
  adminRefresh: "Обновить",
};

export function getDictionary(lang: Lang): Dictionary {
  return lang === "ru" ? RU : UZ;
}

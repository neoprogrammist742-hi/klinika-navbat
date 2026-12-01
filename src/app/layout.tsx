import type { Metadata } from "next";
import { cookies } from "next/headers";
import { JetBrains_Mono, Manrope } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import { Lang } from "@/lib/i18n";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KlinikaNavbat — Onlayn shifokor navbati",
  description:
    "Kichik klinika uchun shifokor qabuliga onlayn yozilish va navbat boshqaruvi.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const rawLang = cookieStore.get("kn_lang")?.value;
  const initialLang: Lang = rawLang === "ru" ? "ru" : "uz";

  return (
    <html lang={initialLang} className={`${manrope.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased bg-canvas text-ink">
        <LanguageProvider initialLang={initialLang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}

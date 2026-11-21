import type { Locale } from "@/i18n/locales";

const titles: Record<Locale, Record<"register" | "login" | "forgot" | "reset" | "verify" | "profile", string>> = {
  fa: { register: "ساخت حساب خواننده", login: "ورود", forgot: "بازیابی رمز عبور", reset: "تنظیم رمز عبور", verify: "تأیید ایمیل", profile: "حساب من" },
  en: { register: "Create a reader account", login: "Sign in", forgot: "Password recovery", reset: "Reset password", verify: "Verify email", profile: "Reader account" },
  tr: { register: "Okuyucu hesabı oluştur", login: "Giriş yap", forgot: "Parola kurtarma", reset: "Parolayı sıfırla", verify: "E-postayı doğrula", profile: "Okuyucu hesabı" },
};

export function accountMetadata(locale: Locale, page: keyof (typeof titles)[Locale]) {
  return { title: `${titles[locale][page]} | Siavash Mohammadi`, robots: { index: false, follow: false } as const };
}

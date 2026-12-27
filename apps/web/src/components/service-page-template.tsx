import type { Locale } from "@/i18n/locales";
import type { AboutPage } from "@/content/public-content-provider";
import { PageViewTracker } from "@/components/page-view-tracker";

const copy = {
  fa: {
    contact: "تماس",
    newsletter: "خبرنامه",
    contactUnavailable: "اطلاعات تماس عمومی هنوز منتشر نشده است.",
    newsletterUnavailable: "ثبت‌نام خبرنامه تا زمان اتصال سرویس رضایت و ارسال در دسترس نیست.",
  },
  en: {
    contact: "Contact",
    newsletter: "Newsletter",
    contactUnavailable: "Public contact information has not been published.",
    newsletterUnavailable: "Newsletter signup is unavailable until consent and delivery services are connected.",
  },
  tr: {
    contact: "İletişim",
    newsletter: "Bülten",
    contactUnavailable: "Genel iletişim bilgileri henüz yayımlanmadı.",
    newsletterUnavailable: "İzin ve gönderim hizmetleri bağlanana kadar bülten kaydı kullanılamaz.",
  },
} as const;

export function ServicePageTemplate({
  locale,
  kind,
  content,
}: Readonly<{ locale: Locale; kind: "contact" | "newsletter"; content: AboutPage | null }>) {
  const text = copy[locale];
  const title = text[kind];
  const paragraphs = content?.paragraphs ?? [];
  return (
    <main className="content-page container" id="main">
      {kind === "contact" && content && <PageViewTracker kind="Page" locale={locale} slug="contact" />}
      <header className="content-page-header"><p className="section-label">{title}</p><h1>{content?.title ?? title}</h1>{content?.introduction && <p className="content-page-summary">{content.introduction}</p>}</header>
      {paragraphs.length > 0 && <div className="content-page-prose">{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
      {!content && kind === "contact" && <p className="content-empty-state">{text.contactUnavailable}</p>}
      {kind === "newsletter" && content && <p className="content-empty-state" role="status">{text.newsletterUnavailable}</p>}
    </main>
  );
}

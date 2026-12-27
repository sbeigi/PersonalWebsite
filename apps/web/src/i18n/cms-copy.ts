import type { Locale } from "@/i18n/locales";

const labels = {
  categories: ["دسته‌ها", "Categories", "Kategoriler"], tags: ["برچسب‌ها", "Tags", "Etiketler"], series: ["مجموعه‌ها", "Series", "Diziler"],
  Draft: ["پیش‌نویس", "Draft", "Taslak"], Review: ["در انتظار بازبینی", "In review", "İncelemede"],
  Published: ["منتشرشده", "Published", "Yayında"], Archived: ["بایگانی‌شده", "Archived", "Arşivlendi"],
  name: ["نام", "Name", "Ad"], title: ["عنوان", "Title", "Başlık"], author: ["نویسنده", "Author", "Yazar"],
  cover: ["تصویر جلد", "Cover image", "Kapak görseli"], media: ["رسانه", "Media", "Medya"],
  references: ["منابع و ارجاع‌ها", "References", "Kaynaklar"], related: ["محتوای مرتبط", "Related content", "İlgili içerik"],
  category: ["دسته", "Category", "Kategori"], order: ["ترتیب", "Position", "Sıra"], updated: ["به‌روزرسانی", "Updated", "Güncellendi"],
  visible: ["نمایش", "Visible", "Görünür"], imageAlt: ["متن جایگزین تصویر", "Image alternative text", "Görsel alternatif metni"],
  Hero: ["بخش آغازین", "Hero", "Giriş"], Profile: ["معرفی", "Profile", "Profil"], Projects: ["پروژه‌ها", "Projects", "Projeler"],
  Articles: ["مقاله‌ها", "Articles", "Makaleler"], Resources: ["منابع", "Resources", "Kaynaklar"], Contact: ["تماس", "Contact", "İletişim"],
  heroSubtitle: ["زیرعنوان بخش آغازین", "Hero subtitle", "Giriş alt başlığı"], profileIntroduction: ["متن معرفی", "Profile introduction", "Profil tanıtımı"],
  contactLabel: ["عنوان دکمهٔ تماس", "Contact action label", "İletişim düğmesi etiketi"], contactHref: ["نشانی دکمهٔ تماس", "Contact action URL", "İletişim düğmesi adresi"],
  career: ["سوابق کاری", "Career", "Kariyer"], organization: ["سازمان", "Organization", "Kurum"], role: ["نقش", "Role", "Rol"],
  startDate: ["تاریخ شروع", "Start date", "Başlangıç tarihi"], endDate: ["تاریخ پایان", "End date", "Bitiş tarihi"],
  skillGroups: ["گروه‌های مهارت", "Skill groups", "Beceri grupları"], skills: ["مهارت‌ها", "Skills", "Beceriler"],
  credentials: ["تحصیلات، گواهی‌ها و تدریس", "Education, credentials and teaching", "Eğitim, sertifikalar ve öğretim"],
  Education: ["تحصیلات", "Education", "Eğitim"], Certification: ["گواهی", "Certification", "Sertifika"], Teaching: ["تدریس", "Teaching", "Öğretim"],
  links: ["پیوندهای حرفه‌ای", "Professional links", "Profesyonel bağlantılar"], url: ["نشانی", "URL", "Adres"],
  description: ["توضیح", "Description", "Açıklama"], attribution: ["انتساب", "Attribution", "Atıf"], format: ["قالب فایل", "File format", "Dosya biçimi"],
  context: ["زمینه", "Context", "Bağlam"], problem: ["مسئله", "Problem", "Sorun"], responsibilities: ["مسئولیت‌ها", "Responsibilities", "Sorumluluklar"],
  constraints: ["محدودیت‌ها", "Constraints", "Kısıtlar"], technologyStack: ["فناوری‌ها", "Technology stack", "Teknoloji yığını"],
  architecture: ["معماری", "Architecture", "Mimari"], decisionsAndTradeoffs: ["تصمیم‌ها و موازنه‌ها", "Decisions and tradeoffs", "Kararlar ve dengeler"],
  challengesAndImplementation: ["چالش‌ها و پیاده‌سازی", "Challenges and implementation", "Zorluklar ve uygulama"],
  verifiedOutcomes: ["نتایج ثبت‌شده", "Documented outcomes", "Belgelenen sonuçlar"], lessonsLearned: ["آموخته‌ها", "Lessons learned", "Çıkarılan dersler"],
  add: ["افزودن", "Add", "Ekle"], remove: ["حذف", "Remove", "Kaldır"], save: ["ذخیره", "Save", "Kaydet"],
  none: ["بدون انتخاب", "None", "Yok"], all: ["همه", "All", "Tümü"], up: ["بالاتر", "Move up", "Yukarı taşı"], down: ["پایین‌تر", "Move down", "Aşağı taşı"],
  previous: ["قبلی", "Previous", "Önceki"], next: ["بعدی", "Next", "Sonraki"], search: ["جست‌وجو", "Search", "Ara"],
  featured: ["برگزیده", "Featured", "Öne çıkan"], reload: ["بارگذاری دوباره", "Reload", "Yeniden yükle"],
  loading: ["در حال بارگذاری…", "Loading…", "Yükleniyor…"], empty: ["موردی پیدا نشد.", "No items found.", "Kayıt bulunamadı."],
  saved: ["ذخیره شد.", "Saved.", "Kaydedildi."], unavailable: ["دریافت یا ذخیره انجام نشد.", "The request could not be completed.", "İşlem tamamlanamadı."],
  invalid: ["ورودی‌ها را بررسی کنید.", "Check the entered values.", "Girilen değerleri kontrol edin."],
  conflict: ["نسخه تغییر کرده است. آخرین نسخه را بارگذاری کنید.", "This record changed. Reload the latest version.", "Kayıt değişti. Son sürümü yeniden yükleyin."],
  shared: ["انتساب‌های مشترک", "Shared assignments", "Ortak atamalar"], publishedBlock: [
    "برای تغییر انتساب‌های مشترک، انتشار همهٔ ترجمه‌های این محتوا را لغو کنید.",
    "Unpublish every published translation before editing shared assignments.",
    "Ortak atamaları değiştirmek için yayımlanmış tüm çevirileri yayından kaldırın."],
  structured: ["اطلاعات ساختاریافته", "Structured content", "Yapılandırılmış içerik"],
  article: ["فرادادهٔ مقاله", "Article metadata", "Makale üstverisi"],
  publishConfirm: ["این ترجمه منتشر شود؟", "Publish this translation?", "Bu çeviri yayımlansın mı?"],
  restoreConfirm: ["این نسخه به‌صورت پیش‌نویس بازیابی شود؟", "Restore this revision as a draft?", "Bu sürüm taslak olarak geri yüklensin mi?"],
  discard: ["تغییرات ذخیره‌نشده کنار گذاشته شوند؟", "Discard unsaved changes?", "Kaydedilmemiş değişiklikler silinsin mi?"],
  deleteConfirm: ["این مورد حذف شود؟", "Delete this item?", "Bu kayıt silinsin mi?"],
  taxonomyBlocked: ["این مورد به محتوا تخصیص یافته است.", "This taxonomy item is assigned to content.", "Bu sınıflandırma kaydı içeriğe atanmış."],
  duplicate: ["این نام برای همین زبان ثبت شده است.", "This name already exists in this locale.", "Bu ad bu dilde zaten var."],
  version: ["نسخه", "Version", "Sürüm"], download: ["دریافت فایل", "Download", "İndir"],
} as const;

export type CmsLabel = keyof typeof labels;
export function cmsText(locale: Locale, label: CmsLabel): string {
  return labels[label][locale === "fa" ? 0 : locale === "en" ? 1 : 2];
}

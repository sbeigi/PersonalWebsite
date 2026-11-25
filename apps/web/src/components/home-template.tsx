import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import { shellCopy } from "@/i18n/locales";
import type { HomeCard, HomeContent } from "@/content/home-provider";

type Props = Readonly<{
  locale: Locale;
  content: HomeContent;
  available: boolean;
}>;

function FeaturedSection({
  locale,
  title,
  items,
  emptyMessage,
}: Readonly<{
  locale: Locale;
  title: string;
  items: readonly HomeCard[];
  emptyMessage: string;
}>) {
  return (
    <section className="home-featured-section">
      <div className="home-section-heading">
        <h2>{title}</h2>
      </div>
      {items.length > 0 ? (
        <div className="home-featured-grid">
          {items.map((item) => (
            <article className="home-feature-card" key={item.id}>
              {item.category && <p className="home-card-category">{item.category[locale]}</p>}
              <h3><Link href={item.href}>{item.title[locale]}</Link></h3>
              <p>{item.summary[locale]}</p>
            </article>
          ))}
        </div>
      ) : (
        <p className="home-empty-state">{emptyMessage}</p>
      )}
    </section>
  );
}

export function HomeTemplate({ locale, content, available }: Props) {
  const copy = shellCopy[locale];
  const hero = content.hero;
  const profile = content.profile;

  if (!available) {
    const unavailable = {
      fa: "خدمت محتوای در دسترس نیست. دوباره تلاش کنید.",
      en: "The content service is unavailable. Please try again later.",
      tr: "İçerik hizmeti kullanılamıyor. Lütfen daha sonra tekrar deneyin.",
    }[locale];
    return (
      <main className="home-main" id="main">
        <section className="home-unavailable" role="alert" aria-label={unavailable}>
          <h1>{copy.home}</h1>
          <p>{unavailable}</p>
        </section>
      </main>
    );
  }

  return (
    <main className="home-main" id="main">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-copy">
          <p className="section-label">{hero?.eyebrow[locale] ?? "SM"}</p>
          <h1 id="home-title">{hero?.title[locale] ?? copy.preparation}</h1>
          <p className="home-hero-description">
            {hero?.summary[locale] ?? copy.preparationDescription}
          </p>
          {(hero?.primaryAction || hero?.secondaryAction) && (
            <div className="home-actions">
              {hero.primaryAction && (
                <Link className="home-action-primary" href={hero.primaryAction.href}>
                  {hero.primaryAction.label[locale]}
                </Link>
              )}
              {hero.secondaryAction && (
                <Link className="home-action-secondary" href={hero.secondaryAction.href}>
                  {hero.secondaryAction.label[locale]}
                </Link>
              )}
            </div>
          )}
        </div>
        <div className="home-hero-art">
          <picture>
            <source
              media="(max-width: 620px)"
              srcSet="/assets/hero-glass-768.webp"
            />
            {/* Manually served responsive WebP derivatives preserve the approved artwork. */}
            <img
              src="/assets/hero-glass-1536.webp"
              width="1536"
              height="1024"
              alt=""
              fetchPriority="high"
            />
          </picture>
        </div>
      </section>

      <section className="home-profile" aria-labelledby="home-profile-title">
        <div className="home-profile-copy">
          <p className="section-label">{copy.about}</p>
          <h2 id="home-profile-title">{profile?.title[locale] ?? copy.preparation}</h2>
          <p>{profile?.summary[locale] ?? copy.preparationDescription}</p>
        </div>
        <figure className="home-portrait">
          {/* The supplied 640px and 960px WebP variants already cover this frame's sizes. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/siavash-original-960.webp"
            srcSet="/assets/siavash-original-640.webp 640w, /assets/siavash-original-960.webp 960w"
            sizes="(max-width: 680px) min(100%, 420px), 320px"
            width="960"
            height="1280"
            alt={profile?.imageAlt[locale] ?? "Siavash Mohammadi"}
            loading="lazy"
            decoding="async"
          />
        </figure>
      </section>

      <div className="home-featured container">
        <FeaturedSection locale={locale} title={copy.work} items={content.featuredProjects} emptyMessage={copy.preparationDescription} />
        <FeaturedSection locale={locale} title={copy.articles} items={content.featuredArticles} emptyMessage={copy.preparationDescription} />
        <FeaturedSection locale={locale} title={copy.resources} items={content.featuredResources} emptyMessage={copy.preparationDescription} />
      </div>

      {content.contactAction && (
        <section className="home-contact container">
          <h2>{copy.contact}</h2>
          <Link className="home-action-primary" href={content.contactAction.href}>
            {content.contactAction.label[locale]}
          </Link>
        </section>
      )}
    </main>
  );
}

import { Fragment } from "react";
import { homeSectionKinds, publicMediaUrl, type HomeSectionKind } from "@/content/cms-contract";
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
  image,
  imageAlt,
}: Readonly<{
  locale: Locale;
  title: string;
  items: readonly HomeCard[];
  emptyMessage: string;
  image?: string;
  imageAlt?: string | null;
}>) {
  return (
    <section className="home-featured-section">
      <div className="home-section-heading">
        <h2>{title}</h2>
      </div>
      {image && <picture><img className="cms-cover" src={image} alt={imageAlt ?? ""} loading="lazy" /></picture>}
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

  const sections = content.sections ?? homeSectionKinds.map(kind => ({ kind, image: null, imageAlt: null }));
  const sectionViews: Record<HomeSectionKind, (image?: string, alt?: string | null) => React.ReactNode> = {
    Hero: (image, alt) => (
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
          {image ? <picture><img className="cms-cover" src={image} alt={alt ?? ""} fetchPriority="high" /></picture> : <picture>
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
          </picture>}
        </div>
      </section>

    ),
    Profile: (image, alt) => (
      <section className="home-profile" aria-labelledby="home-profile-title">
        <div className="home-profile-copy">
          <p className="section-label">{copy.about}</p>
          <h2 id="home-profile-title">{profile?.title[locale] || copy.about}</h2>
          <p>{profile?.summary[locale] ?? copy.preparationDescription}</p>
        </div>
        <figure className="home-portrait">
          {/* The supplied 640px and 960px WebP variants already cover this frame's sizes. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image ?? "/assets/siavash-original-960.webp"}
            srcSet={image ? undefined : "/assets/siavash-original-640.webp 640w, /assets/siavash-original-960.webp 960w"}
            sizes="(max-width: 680px) min(100%, 420px), 320px"
            width="960"
            height="1280"
            alt={(image ? alt : profile?.imageAlt[locale]) ?? "Siavash Mohammadi"}
            loading="lazy"
            decoding="async"
          />
        </figure>
      </section>

    ),
    Projects: (image, imageAlt) => <FeaturedSection locale={locale} title={copy.work} items={content.featuredProjects} emptyMessage={copy.preparationDescription} image={image} imageAlt={imageAlt} />,
    Articles: (image, imageAlt) => <FeaturedSection locale={locale} title={copy.articles} items={content.featuredArticles} emptyMessage={copy.preparationDescription} image={image} imageAlt={imageAlt} />,
    Resources: (image, imageAlt) => <FeaturedSection locale={locale} title={copy.resources} items={content.featuredResources} emptyMessage={copy.preparationDescription} image={image} imageAlt={imageAlt} />,
    Contact: (image, alt) => content.contactAction && (
      <section className="home-contact container">
        <h2>{copy.contact}</h2>
        {image && <picture><img className="cms-cover" src={image} alt={alt ?? ""} loading="lazy" /></picture>}
        <Link className="home-action-primary" href={content.contactAction.href}>{content.contactAction.label[locale]}</Link>
      </section>
    ),
  };

  return (
    <main className="home-main" id="main">
      {!sections.some(section => section.kind === "Hero") && <h1 className="sr-only">{hero?.title[locale] ?? copy.home}</h1>}
      {sections.map(section => {
        const node = sectionViews[section.kind](publicMediaUrl(section.image), section.imageAlt);
        return ["Projects", "Articles", "Resources"].includes(section.kind)
          ? <div key={section.kind} className="home-featured container">{node}</div>
          : <Fragment key={section.kind}>{node}</Fragment>;
      })}
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Camera,
  Facebook,
  Frame,
  Images,
  Instagram,
  MessageCircle,
  Star,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import StudioImage from "@/components/StudioImage";
import { getPortfolioItems } from "@/lib/portfolio";
import { STUDIO_FILMS } from "@/lib/films";
import { getPublicTestimonials, getWebsiteContent } from "@/lib/website-content";
import {
  buildPackageWaUrl,
  cleanPhoneDigits,
  formatInr,
} from "@/lib/website-content-types";

export const metadata: Metadata = {
  title: { absolute: "Suraj Studio Mohandra \u2014 Wedding Photographer in Mohandra, MP" },
  description:
    "Suraj Studio Mohandra \u2014 wedding photography, pre-wedding shoots, cinematic films, drone coverage and albums in Mohandra, Madhya Pradesh. Book your wedding date online.",
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

const services = [
  {
    name: "Wedding Photography",
    description:
      "Complete ritual and family portrait coverage that preserves every tradition of your day.",
  },
  {
    name: "Candid Photography",
    description:
      "Natural, unposed moments capturing laughter, emotions, and real reactions.",
  },
  {
    name: "Pre-Wedding Shoots",
    description:
      "Relaxed couple sessions before the wedding with natural framing and styling.",
  },
  {
    name: "Cinematic Wedding Films",
    description:
      "Story-driven wedding highlights and full films edited with crisp sound and color.",
  },
  {
    name: "Drone Coverage",
    description:
      "Aerial venue and baraat shots wherever conditions and local permissions allow.",
  },
  {
    name: "Wedding Albums",
    description:
      "Printed Karizma and premium lay-flat albums curated with your selected favourites.",
  },
];

const heroPhotos = [
  "/images/home/hero-1.jpg",
  "/images/home/hero-2.jpg",
  "/images/home/hero-3.jpg",
  "/images/home/hero-4.jpg",
];

const sectionEyebrowStyle = {
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: "0.14em",
  textTransform: "uppercase" as const,
  margin: "0 0 8px",
};

const sectionHeadingStyle = {
  fontSize: "clamp(26px, 4.2vw, 42px)",
  lineHeight: 1.15,
  margin: "0 0 10px",
  letterSpacing: "-0.02em",
};

export default async function Home() {
  const [featured, content, testimonials] = await Promise.all([
    getPortfolioItems(4),
    getWebsiteContent(),
    getPublicTestimonials(),
  ]);

  const fallbackTiles = [
    "Wedding Stories",
    "Pre-Wedding",
    "Bridal Portraits",
    "Cinematic Films",
  ];

  const waDigits = cleanPhoneDigits(content.contact.whatsapp);

  return (
    <main>
      {/* HERO */}
      <section
        className="home-hero-fixed"
        style={{
          position: "relative",
          overflow: "hidden",
          minHeight: "min(92vh, 860px)",
          display: "flex",
          alignItems: "center",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 0,
            overflow: "hidden",
          }}
        >
          <img
            src={content.home.heroImage || "/images/home/hero-main.jpeg"}
            alt="Suraj Studio Mohandra wedding photography showcase"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "50% 25%",
              display: "block",
              transform: "scale(1.02)",
              opacity: 0.78,
            }}
          />

          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(9,8,6,0.42) 0%, rgba(9,8,6,0.34) 48%, rgba(9,8,6,0.88) 100%)",
            }}
          />
        </div>

        <div
          className="home-hero-content-fixed container"
          style={{
            position: "relative",
            zIndex: 2,
            width: "100%",
            maxWidth: 1120,
            margin: "0 auto",
            textAlign: "center",
            paddingTop: "clamp(96px, 14vh, 132px)",
            paddingBottom: "clamp(56px, 9vh, 88px)",
          }}
        >
          <span className="glass pill">{content.home.pillText}</span>

          <h1
            style={{
              fontSize: "clamp(40px, 7.5vw, 96px)",
              lineHeight: 0.96,
              marginTop: 20,
              marginBottom: 16,
              letterSpacing: "-0.03em",
              fontWeight: 700,
              textShadow: "0 12px 36px rgba(0,0,0,0.72)",
            }}
          >
            {content.home.heroLine1}
            <br />
            {content.home.heroLine2}
            <br />
            <span className="gold-text">{content.home.heroGoldLine}</span>
          </h1>

          <p
            className="muted"
            style={{
              fontSize: "clamp(16px, 2.2vw, 20px)",
              maxWidth: 740,
              margin: "0 auto",
              lineHeight: 1.6,
              textShadow: "0 4px 16px rgba(0,0,0,0.65)",
            }}
          >
            {content.home.heroTagline}
          </p>

          {content.home.heroSubtext && (
            <p
              className="muted"
              style={{
                fontSize: "clamp(14px, 1.8vw, 16px)",
                maxWidth: 680,
                margin: "10px auto 0",
                lineHeight: 1.6,
                textShadow: "0 4px 16px rgba(0,0,0,0.65)",
              }}
            >
              {content.home.heroSubtext}
            </p>
          )}

          {/* Primary Actions */}
          <div
            style={{
              display: "flex",
              gap: 12,
              justifyContent: "center",
              flexWrap: "wrap",
              marginTop: 28,
            }}
          >
            <Link
              className="btn btn-primary"
              href="/booking"
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <Calendar size={16} strokeWidth={2} aria-hidden="true" />
              <span>Book Your Event</span>
            </Link>
            <Link
              className="btn btn-ghost"
              href="/portfolio"
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <Camera size={16} strokeWidth={1.8} aria-hidden="true" />
              <span>View Portfolio</span>
            </Link>
          </div>

          {/* Quick Studio Shortcuts */}
          <div
            style={{
              display: "flex",
              gap: 10,
              justifyContent: "center",
              flexWrap: "wrap",
              marginTop: 14,
            }}
          >
            <Link
              className="btn btn-ghost"
              href="/gallery"
              style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 14 }}
            >
              <Images size={15} strokeWidth={1.8} aria-hidden="true" />
              <span>Client Gallery</span>
            </Link>
            <Link
              href="/order-prints"
              className="btn btn-ghost"
              style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 14 }}
            >
              <Frame size={15} strokeWidth={1.8} aria-hidden="true" />
              <span>Frames & Prints</span>
            </Link>
            <a
              className="btn btn-ghost"
              href={`https://wa.me/${waDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 14 }}
            >
              <MessageCircle size={15} strokeWidth={1.8} aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          </div>

          {/* Social Links */}
          {(content.home.instagram1Url ||
            content.home.instagram2Url ||
            content.home.facebookUrl) && (
            <div
              style={{
                display: "flex",
                gap: 10,
                justifyContent: "center",
                flexWrap: "wrap",
                marginTop: 16,
              }}
            >
              {content.home.instagram1Url && (
                <a
                  className="glass pill"
                  href={content.home.instagram1Url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 13,
                    textDecoration: "none",
                  }}
                >
                  <Instagram size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>{content.home.instagram1Label}</span>
                </a>
              )}
              {content.home.instagram2Url && (
                <a
                  className="glass pill"
                  href={content.home.instagram2Url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 13,
                    textDecoration: "none",
                  }}
                >
                  <Instagram size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>{content.home.instagram2Label}</span>
                </a>
              )}
              {content.home.facebookUrl && (
                <a
                  className="glass pill"
                  href={content.home.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 13,
                    textDecoration: "none",
                  }}
                >
                  <Facebook size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>{content.home.facebookLabel}</span>
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      {/* CINEMATIC FILMS */}
      <section className="section" id="films">
        <div className="container">
          <div style={{ marginBottom: 24 }}>
            <p className="gold-text" style={sectionEyebrowStyle}>
              Cinematic Films
            </p>
            <h2 style={sectionHeadingStyle}>Wedding Highlights</h2>
            <p className="muted" style={{ margin: 0, maxWidth: 620 }}>
              Watch recent wedding teasers and highlight films edited at our studio.
            </p>
          </div>

          <div
            className="grid"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: 18,
            }}
          >
            {STUDIO_FILMS.map((film) => (
              <div
                className="glass gold card"
                key={film.id}
                style={{ padding: 12, borderRadius: "var(--radius-md, 14px)" }}
              >
                <video
                  controls
                  preload="metadata"
                  playsInline
                  poster={film.poster}
                  style={{
                    width: "100%",
                    aspectRatio: "16 / 9",
                    borderRadius: "var(--radius-sm, 8px)",
                    background: "#000",
                    display: "block",
                  }}
                >
                  <source src={film.src} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
                <h3 style={{ margin: "12px 4px 4px", fontSize: 18, fontWeight: 600 }}>
                  {film.title}
                </h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PHOTO SHOWCASE */}
      <section className="section">
        <div className="container">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 24,
            }}
          >
            <div>
              <p className="gold-text" style={sectionEyebrowStyle}>
                Signature Frames
              </p>
              <h2 style={sectionHeadingStyle}>Moments We Captured</h2>
              <p className="muted" style={{ margin: 0 }}>
                {"Wedding \u2022 Pre-Wedding \u2022 Portraits \u2022 Celebrations"}
              </p>
            </div>
            <Link
              href="/portfolio"
              className="btn btn-ghost"
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <span>Full Portfolio</span>
              <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
              width: "100%",
            }}
          >
            {heroPhotos.map((src, index) => (
              <StudioImage
                key={src}
                src={src}
                alt={`Suraj Studio wedding showcase photo ${index + 1}`}
                ratio="4/5"
                focal="portrait"
                radius="lg"
                scrim
                priority={index === 0}
              >
                <div
                  style={{
                    padding: "16px",
                    color: "var(--text-primary, #f8f5ec)",
                    fontSize: 13,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                  }}
                >
                  SURAJ STUDIO MOHANDRA
                </div>
              </StudioImage>
            ))}
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="section">
        <div className="container">
          <div style={{ marginBottom: 24 }}>
            <p className="gold-text" style={sectionEyebrowStyle}>
              Services
            </p>
            <h2 style={sectionHeadingStyle}>What We Cover</h2>
          </div>
          <div className="grid service-grid">
            {services.map((service) => (
              <GlassCard
                className="service-card"
                key={service.name}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div>
                  <h3 style={{ margin: "0 0 8px", fontSize: 19 }}>{service.name}</h3>
                  <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>
                    {service.description}
                  </p>
                </div>
                <Link
                  href="/booking"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontWeight: 600,
                  }}
                >
                  <span>Book Now</span>
                  <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
                </Link>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* PACKAGES (LIVE FROM CMS) */}
      <section className="section">
        <div className="container">
          <p className="gold-text" style={sectionEyebrowStyle}>
            Packages
          </p>
          <h2 style={sectionHeadingStyle}>{content.packagesIntro.heading}</h2>
          <p className="muted" style={{ maxWidth: 680, margin: 0, lineHeight: 1.6 }}>
            {content.packagesIntro.description}
          </p>

          <div
            className="grid"
            style={{
              marginTop: 24,
              alignItems: "stretch",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: 16,
            }}
          >
            {content.packages.map((pkg) => (
              <GlassCard
                key={pkg.id}
                className="service-card"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  ...(pkg.featured
                    ? {
                        borderColor: "var(--border-strong, rgba(212,175,55,0.65))",
                        boxShadow: "0 0 28px rgba(212,175,55,0.12)",
                      }
                    : {}),
                }}
              >
                <div>
                  {pkg.featured && (
                    <span
                      className="status-chip success-chip"
                      style={{ marginBottom: 10, display: "inline-flex" }}
                    >
                      Most Popular
                    </span>
                  )}
                  <h3 style={{ margin: "0 0 4px", fontSize: 20 }}>{pkg.name}</h3>
                  <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                    {pkg.tagline}
                  </p>
                  <div style={{ margin: "14px 0 12px" }}>
                    <span className="gold-text" style={{ fontSize: 28, fontWeight: 800 }}>
                      {formatInr(pkg.price)}
                    </span>
                    <span className="muted tiny"> starting from</span>
                  </div>
                  <p className="muted" style={{ margin: "0 0 14px", lineHeight: 1.55 }}>
                    {pkg.features[0]}
                  </p>
                </div>

                <a
                  href={buildPackageWaUrl(pkg, content.contact.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontWeight: 600,
                  }}
                >
                  <span>Enquire on WhatsApp</span>
                  <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
                </a>
              </GlassCard>
            ))}
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
            <Link className="btn btn-primary" href="/packages">
              Compare Packages
            </Link>
            <Link className="btn btn-ghost" href="/booking">
              Book Your Event
            </Link>
          </div>
        </div>
      </section>

      {/* FEATURED PORTFOLIO */}
      <section className="section">
        <div className="container">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div>
              <p className="gold-text" style={sectionEyebrowStyle}>
                Featured Portfolio
              </p>
              <h2 style={sectionHeadingStyle}>Recent Galleries</h2>
            </div>
            <Link
              href="/portfolio"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              <span>View All</span>
              <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 16,
            }}
          >
            {fallbackTiles.map((fallback, index) => {
              const item = featured[index];
              const featuredSrc = item
                ? item.src.startsWith("/api/gallery/photos/")
                  ? `${item.src}${item.src.includes("?") ? "&" : "?"}thumb=1`
                  : item.src
                : null;

              return (
                <Link
                  href="/portfolio"
                  key={item ? item.id : fallback}
                  style={{ textDecoration: "none", display: "block" }}
                >
                  <StudioImage
                    src={featuredSrc}
                    alt={`${item ? item.category : fallback} photography by Suraj Studio Mohandra`}
                    ratio="16/9"
                    focal="portrait"
                    radius="md"
                    scrim
                  >
                    <div style={{ padding: "16px 18px" }}>
                      <div
                        style={{
                          color: "var(--text-primary, #f8f5ec)",
                          fontSize: 17,
                          fontWeight: 700,
                          lineHeight: 1.25,
                        }}
                      >
                        {item ? item.category : fallback}
                      </div>
                      <div
                        style={{
                          color: "var(--text-secondary, #b8b2a6)",
                          fontSize: 13,
                          marginTop: 2,
                        }}
                      >
                        Suraj Studio Mohandra
                      </div>
                    </div>
                  </StudioImage>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CLIENT REVIEWS */}
      {testimonials.length > 0 && (
        <section className="section">
          <div className="container">
            <p className="gold-text" style={sectionEyebrowStyle}>
              Client Reviews
            </p>
            <h2 style={sectionHeadingStyle}>What Our Couples Say</h2>
            <div
              className="grid"
              style={{
                marginTop: 20,
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 16,
              }}
            >
              {testimonials.slice(0, 6).map((t) => {
                const stars = Math.max(1, Math.min(5, t.rating));
                return (
                  <GlassCard key={t.id}>
                    <div
                      aria-label={`${stars} out of 5 stars`}
                      style={{
                        display: "inline-flex",
                        gap: 3,
                        color: "var(--brand-gold, #facc15)",
                        marginBottom: 10,
                      }}
                    >
                      {Array.from({ length: stars }).map((_, idx) => (
                        <Star
                          key={idx}
                          size={15}
                          fill="currentColor"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <p className="muted" style={{ marginTop: 0, lineHeight: 1.65 }}>
                      {`\u201C${t.review}\u201D`}
                    </p>
                    <div style={{ fontWeight: 700, marginTop: 12 }}>{t.name}</div>
                    {t.event && (
                      <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                        {t.event}
                      </div>
                    )}
                  </GlassCard>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* FINAL CTA (Clean flat section instead of heavy nested card) */}
      <section className="section">
        <div className="container">
          <div
            style={{
              padding: "clamp(24px, 4vw, 36px)",
              borderRadius: "var(--radius-lg, 20px)",
              border: "1px solid var(--border-subtle, rgba(212,175,55,0.22))",
              background:
                "linear-gradient(135deg, rgba(212,175,55,0.08) 0%, rgba(20,17,12,0.92) 65%)",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 20,
            }}
          >
            <div style={{ maxWidth: 640 }}>
              {content.home.finalCtaHeading && (
                <h2 style={{ ...sectionHeadingStyle, marginBottom: 8 }}>
                  {content.home.finalCtaHeading}
                </h2>
              )}
              <p className="muted" style={{ margin: 0, lineHeight: 1.65 }}>
                {content.home.finalCtaText}
              </p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link
                className="btn btn-primary"
                href="/booking"
                style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
              >
                <Calendar size={16} strokeWidth={2} aria-hidden="true" />
                <span>{content.home.finalCtaButton || "Book Your Event"}</span>
              </Link>
              <a
                className="btn btn-ghost"
                href={`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
              >
                <MessageCircle size={16} strokeWidth={1.8} aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
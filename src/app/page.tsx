import type { Metadata } from "next";
import Link from "next/link";
import { GlassCard } from "@/components/GlassCard";
import { getPortfolioItems } from "@/lib/portfolio";
import { STUDIO_PACKAGES, formatRupees, packageWhatsAppUrl } from "@/lib/packages";
import { STUDIO_FILMS } from "@/lib/films";

export const metadata: Metadata = {
  title: { absolute: "Suraj Studio Mohandra — Wedding Photographer in Mohandra, MP" },
  description:
    "Suraj Studio Mohandra — wedding photography, pre-wedding shoots, cinematic films, drone coverage and albums in Mohandra, Madhya Pradesh. Book your wedding date online.",
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

const services = [
  {
    name: "Wedding Photography",
    description:
      "From the main rituals to family portraits, keep a record of the people and traditions that made your day yours.",
  },
  {
    name: "Candid Photography",
    description:
      "Unposed photos of the laughter, happy tears and little reactions you might have missed.",
  },
  {
    name: "Pre-Wedding",
    description:
      "A relaxed couple shoot before the wedding, with space for photos that feel like the two of you.",
  },
  {
    name: "Cinematic Wedding Films",
    description:
      "Relive your wedding through a film that brings its movement, sound and emotions back together.",
  },
  {
    name: "Drone Photography",
    description:
      "See your venue and celebrations from above, where conditions and permissions allow.",
  },
  {
    name: "Premium Wedding Albums",
    description:
      "Bring your favourite wedding photos together in a printed album made for turning the pages with family.",
  },
];

const heroPhotos = [
  "/images/home/hero-1.jpg",
  "/images/home/hero-2.jpg",
  "/images/home/hero-3.jpg",
  "/images/home/hero-4.jpg",
];

export default async function Home() {
  const featured = await getPortfolioItems(4);
  const fallbackTiles = [
    "Wedding Stories",
    "Pre-Wedding",
    "Bridal Portraits",
    "Cinematic Films",
  ];

  return (
    <main>
      {/* PREMIUM HERO */}
      <section
        className="home-hero-fixed"
        style={{
          position: "relative",
          overflow: "hidden",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
        }}
      >
        {/* Full-frame depth background image */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 0,
            overflow: "hidden",
          }}
        >
          <img
            src="/images/home/hero-main.jpeg"
            alt="Suraj Studio Hero Background"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center center",
              display: "block",
              transform: "scale(1.03)",
              opacity: 0.82,
            }}
          />

          {/* Dark overlay — keeps text readable while photo stays visible */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(0,0,0,0.24) 0%, rgba(0,0,0,0.14) 46%, rgba(0,0,0,0.38) 100%)",
            }}
          />

          {/* Soft vignette for cinematic depth */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(circle at center, rgba(0,0,0,0.00) 35%, rgba(0,0,0,0.10) 70%, rgba(0,0,0,0.24) 100%)",
            }}
          />

          {/* Very subtle gold depth glow */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(circle at 24% 42%, rgba(212,175,55,0.07), transparent 34%)",
            }}
          />
        </div>

        <div
          className="home-hero-content-fixed container"
          style={{
            position: "relative",
            zIndex: 2,
            width: "100%",
            maxWidth: 1200,
            margin: "0 auto",
            textAlign: "center",
            paddingTop: 120,
            paddingBottom: 90,
          }}
        >
          <span className="glass pill">
            BLACK • GOLD • CINEMATIC
          </span>

          <h1
            style={{
              fontSize: "clamp(46px, 8vw, 112px)",
              lineHeight: 0.94,
              marginTop: 22,
              marginBottom: 18,
              letterSpacing: "-0.035em",
              fontWeight: 700,
              textShadow: "0 14px 40px rgba(0,0,0,0.72)",
            }}
          >
            SURAJ PHOTOGRAPHY
            <br />
            & DESIGN STUDIO
            <br />
            <span className="gold-text">MOHANDRA</span>
          </h1>

          <p
            className="muted"
            style={{
              fontSize: 20,
              maxWidth: 900,
              margin: "0 auto",
              lineHeight: 1.7,
              textShadow: "0 4px 18px rgba(0,0,0,0.65)",
            }}
          >
            Wedding • Pre-Wedding • Cinematic Films • Photography
          </p>

          <p
            className="muted"
            style={{
              fontSize: 17,
              maxWidth: 820,
              margin: "12px auto 0",
              lineHeight: 1.7,
              textShadow: "0 4px 18px rgba(0,0,0,0.65)",
            }}
          >
            Premium photography and design experiences crafted for
            unforgettable memories.
          </p>

          <div
            style={{
              display: "flex",
              gap: 12,
              justifyContent: "center",
              flexWrap: "wrap",
              marginTop: 34,
            }}
          >
            <Link className="btn btn-primary" href="/portfolio">
              VIEW OUR WORK
            </Link>
            <Link className="btn btn-ghost" href="/booking">
              BOOK YOUR EVENT
            </Link>
            <a
              className="btn btn-ghost"
              href="https://wa.me/919752579532"
              target="_blank"
              rel="noopener noreferrer"
            >
              WHATSAPP US
            </a>
            <Link className="btn btn-ghost" href="/gallery">
              CLIENT GALLERY
            </Link>
          </div>

          <div
            style={{
              display: "flex",
              gap: 10,
              justifyContent: "center",
              flexWrap: "wrap",
              marginTop: 18,
            }}
          >
            <a
              className="btn btn-ghost"
              href="https://instagram.com/suraj_studio__01"
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram @suraj_studio__01
            </a>
            <a
              className="btn btn-ghost"
              href="https://instagram.com/suraj_designes"
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram @suraj_designes
            </a>
            <a
              className="btn btn-ghost"
              href="https://www.facebook.com/share/1JjgtnKTtz/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Facebook
            </a>
          </div>
        </div>
      </section>

      {/* CINEMATIC FILMS */}
      <section className="section" id="films" style={{ paddingTop: 35 }}>
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: 28 }}>
            <p className="gold-text">CINEMATIC FILMS</p>

            <h2 style={{ fontSize: "clamp(30px, 5vw, 52px)", marginBottom: 8 }}>
              Wedding Highlights
            </h2>

            <p className="muted">
              Relive the day through our cinematic wedding highlight films.
            </p>
          </div>

          <div
            className="grid"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20 }}
          >
            {STUDIO_FILMS.map((film) => (
              <div className="glass gold card" key={film.id} style={{ padding: 14 }}>
                <video
                  controls
                  preload="metadata"
                  playsInline
                  poster={film.poster}
                  style={{
                    width: "100%",
                    aspectRatio: "16 / 9",
                    borderRadius: 14,
                    background: "#000",
                    display: "block",
                  }}
                >
                  <source src={film.src} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>

                <h3 style={{ margin: "12px 4px 0", fontSize: 20 }}>{film.title}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PHOTO SHOWCASE */}
      <section
        className="section"
        style={{ paddingTop: 35 }}
      >
        <div className="container">
          <div
            style={{
              textAlign: "center",
              marginBottom: 28,
            }}
          >
            <p className="gold-text">
              OUR PHOTOGRAPHY
            </p>

            <h2
              style={{
                fontSize: "clamp(30px, 5vw, 52px)",
                marginBottom: 8,
              }}
            >
              Moments We&apos;ve Captured
            </h2>

            <p className="muted">
              Wedding • Pre-Wedding • Portraits • Celebrations
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
              width: "100%",
            }}
          >
            {heroPhotos.map((src, index) => (
              <div
                key={src}
                style={{
                  position: "relative",
                  width: "100%",
                  height: 380,
                  overflow: "hidden",
                  borderRadius: 22,
                  background: "#111",
                  border:
                    "1px solid rgba(212,175,55,0.30)",
                  boxShadow:
                    "0 18px 50px rgba(0,0,0,0.40)",
                }}
              >
                <img
                  src={src}
                  alt={`Suraj Studio Photography ${index + 1}`}
                  loading={index === 0 ? "eager" : "lazy"}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                  }}
                />

                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(to top, rgba(0,0,0,0.45), transparent 55%)",
                    pointerEvents: "none",
                  }}
                />

                <div
                  style={{
                    position: "absolute",
                    left: 18,
                    bottom: 18,
                    color: "#fff",
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  SURAJ STUDIO MOHANDRA
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: 28,
            }}
          >
            <Link
              href="/portfolio"
              className="btn btn-primary"
            >
              VIEW FULL PORTFOLIO
            </Link>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="section">
        <div className="container">
          <p className="gold-text">
            FEATURED SERVICES
          </p>

          <h2 style={{ fontSize: 42 }}>
            One studio. Every memory.
          </h2>

          <div className="grid service-grid">
            {services.map((service) => (
              <GlassCard
                className="service-card"
                key={service.name}
              >
                <h3>{service.name}</h3>

                <p className="muted">
                  {service.description}
                </p>

                <Link href="/booking">
                  Book Now →
                </Link>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* PACKAGES */}
      <section className="section">
        <div className="container">
          <p className="gold-text">PACKAGES</p>

          <h2 style={{ fontSize: 42, marginTop: 0 }}>Simple packages for every function</h2>

          <p className="muted" style={{ maxWidth: 760 }}>
            From traditional coverage to a complete pre-wedding + wedding story. Starting prices
            are shown below — the final quote depends on your dates, location and coverage days.
          </p>

          <div
            className="grid"
            style={{ marginTop: 24, alignItems: "stretch", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))" }}
          >
            {STUDIO_PACKAGES.map((pkg) => (
              <GlassCard
                key={pkg.id}
                className="service-card"
                style={
                  pkg.featured
                    ? { borderColor: "rgba(212,175,55,0.65)", boxShadow: "0 0 32px rgba(212,175,55,0.14)" }
                    : undefined
                }
              >
                {pkg.featured && (
                  <span className="status-chip success-chip" style={{ marginBottom: 8, display: "inline-flex" }}>
                    Most Popular
                  </span>
                )}
                <h3 style={{ margin: "4px 0" }}>{pkg.name}</h3>
                <p className="muted" style={{ marginTop: 0 }}>{pkg.tagline}</p>
                <div style={{ margin: "10px 0 12px" }}>
                  <span className="gold-text" style={{ fontSize: 30, fontWeight: 900 }}>
                    {formatRupees(pkg.price)}
                  </span>
                  <span className="muted tiny"> starting from</span>
                </div>
                <p className="muted">{pkg.features[0]}</p>
                <a href={packageWhatsAppUrl(pkg)} target="_blank" rel="noopener noreferrer">
                  Enquire on WhatsApp →
                </a>
              </GlassCard>
            ))}
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 24 }}>
            <Link className="btn btn-primary" href="/packages">
              View Package Details
            </Link>
            <Link className="btn btn-ghost" href="/booking">
              Book Your Event
            </Link>
          </div>
        </div>
      </section>

      {/* PORTFOLIO */}
      <section className="section">
        <div className="container">
          <p className="gold-text">
            FEATURED PORTFOLIO
          </p>

          <div className="grid portfolio-grid">
            {fallbackTiles.map((fallback, index) => {
              const item = featured[index];
              const featuredSrc = item
                ? item.src.startsWith("/api/gallery/photos/")
                  ? `${item.src}${item.src.includes("?") ? "&" : "?"}thumb=1`
                  : item.src
                : "";

              return (
                <div
                  className="portfolio-tile"
                  key={item ? item.id : fallback}
                >
                  {item && (
                    <>
                      <img
                        src={featuredSrc}
                        alt={`${item.category} photography by Suraj Studio Mohandra`}
                        loading="lazy"
                        style={{
                          position: "absolute",
                          inset: 0,
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />

                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          background:
                            "linear-gradient(to top, rgba(0,0,0,0.72), transparent 60%)",
                          pointerEvents: "none",
                        }}
                      />
                    </>
                  )}

                  <div className="tile-label" style={{ position: "absolute", zIndex: 1 }}>
                    <b>{item ? item.category : fallback}</b>

                    <div className="muted">
                      Suraj Studio Mohandra
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="section">
        <div className="container">
          <GlassCard>
            <h2>
              At Suraj Studio Mohandra, we preserve emotions,
              stories and memories.
            </h2>

            <p className="muted">
              From the first enquiry to final album selection,
              the platform is designed around a premium, secure
              and mobile-friendly client journey.
            </p>

            <Link
              className="btn btn-primary"
              href="/booking"
            >
              Book Your Event
            </Link>
          </GlassCard>
        </div>
      </section>
    </main>
  );
}
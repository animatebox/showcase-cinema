"use client";

/**
 * AnimateBox.dev — Showcase - Cinema (React)
 * https://animatebox.dev
 *
 * Client component: React renders the header and the project source list from
 * props, and the shared factory (react/showcase-cinema.js) wires the
 * horizontal slider in a layout effect — slides, inner image parallax, the
 * thumbnail rail, wheel / swipe / key input, the dark / light switch and the
 * mobile menu.
 *
 * Default image paths assume the sample assets are copied to
 * `public/showcase-cinema/` (see README) — or pass your own `projects[].image`.
 *
 * © AnimateBox.dev — free / licensed use per product terms.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef } from "react";
import { createShowcaseCinema } from "./showcase-cinema.js";
import "./ShowcaseCinema.css";

const BEM = "ab-showcase-cinema";

const LOGO_BACK =
  "M14.4225 2.4081C14.4225 0.922002 16.2998 -0.007016 17.8021 0.735619L30.8726 7.19658C31.5702 7.54139 31.9999 8.179 31.9999 8.86905V21.6692C31.9999 23.1387 30.1604 24.0696 28.6585 23.3601L15.5881 17.1864C14.869 16.8467 14.4225 16.1989 14.4225 15.4954V2.4081Z";
const LOGO_MID =
  "M7.2113 5.11125C7.2113 3.62514 9.08862 2.69611 10.591 3.43874L23.6614 9.8997C24.359 10.2445 24.7888 10.8821 24.7888 11.5722V24.3723C24.7888 25.8418 22.9492 26.7727 21.4473 26.0633L8.37687 19.8895C7.65786 19.5499 7.2113 18.9021 7.2113 18.1986V5.11125Z";
const LOGO_FRONT =
  "M0 8.5869C0 7.1008 1.87731 6.17175 3.37965 6.91439L16.4501 13.3754C17.1477 13.7202 17.5775 14.3578 17.5775 15.0478V27.848C17.5775 29.3175 15.7379 30.2484 14.236 29.5389L1.16557 23.3652C0.446542 23.0255 0 22.3777 0 21.6742V8.5869Z";

const MOON_PATH =
  "M7.51166 0C6.33857 1.09609 5.6053 2.65694 5.6053 4.38904C5.6053 7.70586 8.29416 10.3947 11.611 10.3947C13.3431 10.3947 14.9039 9.66146 16 8.48836C15.7439 12.6798 12.2635 16 8.00757 16C3.58511 16 0 12.4149 0 7.99245C0 3.73655 3.32017 0.256105 7.51166 0Z";

const SUN_PATH =
  "M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.166a.75.75 0 00-1.06-1.06l-1.591 1.59a.75.75 0 101.06 1.061l1.591-1.59zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.834 18.894a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 10-1.061 1.06l1.59 1.591zM12 18a.75.75 0 01.75.75V21a.75.75 0 01-1.5 0v-2.25A.75.75 0 0112 18zM7.758 17.303a.75.75 0 00-1.061-1.06l-1.591 1.59a.75.75 0 001.06 1.061l1.591-1.59zM6 12a.75.75 0 01-.75.75H3a.75.75 0 010-1.5h2.25A.75.75 0 016 12zM6.697 7.757a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 00-1.061 1.06l1.59 1.591z";

const DEFAULT_NAV = [
  { label: "Home", href: "#" },
  { label: "Work", href: "#" },
  { label: "Studio", href: "#" },
  { label: "Journal", href: "#" },
  { label: "Contact", href: "#" },
];

const DEFAULT_PROJECTS = [
  { title: "Noirform Denim", image: "/showcase-cinema/img-1.webp", category: "Concept Series", year: "2025", href: "#" },
  { title: "Doppio Denim", image: "/showcase-cinema/img-2.webp", category: "Photography", year: "2024", href: "#" },
  { title: "Empreco Denim", image: "/showcase-cinema/img-3.webp", category: "Kinetic Study", year: "2024", href: "#" },
  { title: "Nora Denim", image: "/showcase-cinema/img-4.webp", category: "Editorial Motion", year: "2023", href: "#" },
  { title: "Unie Denim", image: "/showcase-cinema/img-5.webp", category: "Visual Research", year: "2024", href: "#" },
];

function DefaultLogo() {
  return (
    <>
      <svg
        className={`${BEM}__logo-mark`}
        width="30"
        height="30"
        viewBox="0 0 32 30"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <path className="ab-sc-logo-layer ab-sc-logo-layer--back" d={LOGO_BACK} />
        <path className="ab-sc-logo-layer ab-sc-logo-layer--mid" d={LOGO_MID} />
        <path className="ab-sc-logo-layer ab-sc-logo-layer--front" d={LOGO_FRONT} />
      </svg>
      <span className={`${BEM}__wordmark`}>
        <span>Animate</span>
        <span className="is-dim">Box</span>
      </span>
    </>
  );
}

function PillLabel({ children }) {
  return (
    <span className={`${BEM}__pill-label`}>
      <span className={`${BEM}__pill-text`}>{children}</span>
      <span className={`${BEM}__pill-text`} aria-hidden="true">
        {children}
      </span>
    </span>
  );
}

/**
 * @param {{
 *   logo?: import("react").ReactNode,
 *   logoHref?: string,
 *   navItems?: { label: string, href?: string }[],
 *   loginLabel?: string,
 *   loginHref?: string,
 *   ctaLabel?: string,
 *   ctaHref?: string,
 *   projects?: { title: string, image: string, category?: string, year?: string, href?: string }[],
 *   theme?: "light" | "dark" | null,
 *   persistTheme?: boolean,
 *   storageKey?: string,
 *   syncDocumentTheme?: boolean,
 *   wheel?: boolean,
 *   touch?: boolean,
 *   keyboard?: boolean,
 *   lerp?: number,
 *   parallaxFactor?: number,
 *   snapDuration?: number,
 *   respectReducedMotion?: boolean,
 *   className?: string,
 * }} props
 */
export function ShowcaseCinema({
  logo,
  logoHref = "#",
  navItems = DEFAULT_NAV,
  loginLabel = "Log in",
  loginHref = "#",
  ctaLabel = "Start a project",
  ctaHref = "#",
  projects = DEFAULT_PROJECTS,
  theme = null,
  persistTheme = true,
  storageKey = "ab-showcase-cinema-theme",
  syncDocumentTheme = false,
  wheel = true,
  touch = true,
  keyboard = true,
  lerp = 0.05,
  parallaxFactor = 0.2,
  snapDuration = 500,
  respectReducedMotion = true,
  className = "",
}) {
  const rootRef = useRef(null);
  const navId = useId();

  // Re-run the factory when rendered content changes so new nodes are wired.
  const contentKey = useMemo(
    () => JSON.stringify([navItems, projects]),
    [navItems, projects]
  );

  const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const instance = createShowcaseCinema(root, {
      theme,
      persist: persistTheme,
      storageKey,
      syncDocumentTheme,
      respectReducedMotion,
      wheel,
      touch,
      keyboard,
      lerp,
      parallaxFactor,
      snapDuration,
    });

    return () => {
      if (instance) instance.destroy();
    };
  }, [
    contentKey,
    theme,
    persistTheme,
    storageKey,
    syncDocumentTheme,
    respectReducedMotion,
    wheel,
    touch,
    keyboard,
    lerp,
    parallaxFactor,
    snapDuration,
  ]);

  return (
    <section
      ref={rootRef}
      className={`${BEM} ${className}`.trim()}
      data-animatebox="showcase-cinema"
      data-ab-brand="AnimateBox.dev"
      data-theme="dark"
      aria-label="Showcase - Cinema"
    >
      <header className={`${BEM}__header`}>
        <div className={`${BEM}__header-inner`}>
          <a className={`${BEM}__logo`} href={logoHref} aria-label="AnimateBox home">
            {logo ?? <DefaultLogo />}
          </a>

          <nav className={`${BEM}__nav`} id={navId} aria-label="Primary">
            <ul>
              {navItems.map((item) => (
                <li key={item.label}>
                  <a className={`${BEM}__nav-link`} href={item.href ?? "#"}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className={`${BEM}__actions`}>
            <a className={`${BEM}__pill ${BEM}__pill--outline`} href={loginHref}>
              <PillLabel>{loginLabel}</PillLabel>
            </a>
            <a className={`${BEM}__pill ${BEM}__pill--solid`} href={ctaHref}>
              <PillLabel>{ctaLabel}</PillLabel>
            </a>

            <button
              className={`${BEM}__icon-btn ${BEM}__theme-toggle`}
              type="button"
              aria-label="Switch to light mode"
              aria-pressed="true"
              data-ab-theme-toggle
            >
              <svg
                className={`${BEM}__theme-icon ${BEM}__theme-icon--moon`}
                viewBox="0 0 16 16"
                fill="currentColor"
                aria-hidden="true"
                focusable="false"
              >
                <path d={MOON_PATH} />
              </svg>
              <svg
                className={`${BEM}__theme-icon ${BEM}__theme-icon--sun`}
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                focusable="false"
              >
                <path d={SUN_PATH} />
              </svg>
            </button>

            <button
              className={`${BEM}__menu-toggle`}
              type="button"
              aria-expanded="false"
              aria-controls={navId}
              aria-label="Toggle menu"
              data-ab-menu-toggle
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      {/* Project source list: read by the factory, plain list without JS */}
      <div className={`${BEM}__source`}>
        {projects.map((project, index) => (
          <article
            key={`${project.title}-${index}`}
            className={`${BEM}__source-item`}
            data-image={project.image}
            data-link={project.href ?? "#"}
          >
            <h3 className={`${BEM}__source-title`}>{project.title}</h3>
            <span className={`${BEM}__source-category`}>{project.category}</span>
            <span className={`${BEM}__source-year`}>{project.year}</span>
          </article>
        ))}
      </div>

      <div className={`${BEM}__list`} />

      <nav className={`${BEM}__rail`} aria-label="Project rail">
        <div className={`${BEM}__rail-track`} />
      </nav>
    </section>
  );
}

export default ShowcaseCinema;

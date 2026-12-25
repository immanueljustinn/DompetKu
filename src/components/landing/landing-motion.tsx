"use client";

import * as React from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const RUPIAH_FORMATTER = new Intl.NumberFormat("id-ID");

/** Animasikan teks nominal `Rp x.xxx.xxx` dari 0 ke nilai di atribut data-countup. */
export function tweenCountUp(
  el: Element,
  options: { duration?: number; delay?: number; scrollTrigger?: ScrollTrigger.Vars } = {}
) {
  const target = Number(el.getAttribute("data-countup") ?? 0);
  const node = el.firstChild;
  if (!node || !Number.isFinite(target)) return;
  const state = { v: 0 };
  node.nodeValue = `Rp ${RUPIAH_FORMATTER.format(0)}`;
  gsap.to(state, {
    v: target,
    duration: options.duration ?? 1.1,
    delay: options.delay ?? 0,
    ease: "power2.out",
    scrollTrigger: options.scrollTrigger,
    onUpdate: () => {
      node.nodeValue = `Rp ${RUPIAH_FORMATTER.format(Math.round(state.v))}`;
    },
  });
}

/**
 * Pembungkus koreografi Landing Page (GSAP + ScrollTrigger).
 * Konten tetap dirender di server; wrapper ini hanya menambahkan gerak.
 */
export function LandingMotion({ children }: { children: React.ReactNode }) {
  const scopeRef = React.useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const scope = scopeRef.current;
      if (!scope) return;
      const q = gsap.utils.selector(scope);
      const mm = gsap.matchMedia();

      // Header: bayangan halus setelah mulai scroll (berlaku juga saat reduced motion)
      const header = q("[data-site-header]")[0];
      if (header) {
        ScrollTrigger.create({
          start: 8,
          end: "max",
          toggleClass: { targets: header, className: "is-scrolled" },
        });
      }

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 1. Timeline pembuka Hero
        const heroTl = gsap.timeline({ defaults: { ease: "expo.out" } });
        heroTl
          .fromTo(
            q("[data-hero-item='copy']"),
            { opacity: 0, y: 24 },
            { opacity: 1, y: 0, duration: 0.8, stagger: 0.08 }
          )
          .fromTo(
            q("[data-hero-item='preview']"),
            { opacity: 0, y: 32, scale: 0.98 },
            { opacity: 1, y: 0, scale: 1, duration: 0.9 },
            0.15
          )
          .from(
            q("[data-hero-sub]"),
            { opacity: 0, y: 12, duration: 0.5, stagger: 0.06, ease: "power2.out" },
            0.45
          )
          .from(
            q("[data-hero-bar]"),
            {
              scaleX: 0,
              transformOrigin: "left center",
              duration: 0.9,
              stagger: 0.1,
              ease: "power3.out",
            },
            0.7
          );

        q("[data-hero-countup]").forEach((el) =>
          tweenCountUp(el, { duration: 1.2, delay: 0.35 })
        );

        // 2. Parallax ringan kartu preview (desktop saja)
        mm.add("(min-width: 1024px)", () => {
          gsap.to(q("[data-hero-parallax]"), {
            yPercent: -6,
            ease: "none",
            scrollTrigger: {
              trigger: q("[data-hero-section]")[0],
              start: "top top",
              end: "bottom top",
              scrub: 0.8,
            },
          });
        });

        // 3. Reveal judul & kartu Bento Fitur
        const featureSection = q("[data-feature-section]")[0];
        if (featureSection) {
          gsap.from(q("[data-feature-heading]"), {
            opacity: 0,
            y: 20,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: { trigger: featureSection, start: "top 80%" },
          });
          gsap.from(q("[data-feature-card]"), {
            opacity: 0,
            y: 32,
            duration: 0.75,
            stagger: 0.1,
            ease: "power3.out",
            scrollTrigger: { trigger: q("[data-feature-grid]")[0], start: "top 82%" },
          });
        }

        // 4. Batang grafik arus kas tumbuh dari bawah
        const chart = q("[data-cashflow-chart]")[0];
        if (chart) {
          gsap.from(q("[data-cashflow-bar]"), {
            scaleY: 0,
            transformOrigin: "bottom center",
            duration: 0.7,
            stagger: 0.04,
            ease: "power3.out",
            scrollTrigger: { trigger: chart, start: "top 88%" },
          });
        }

        // 5. Arus transfer BCA -> GoPay
        const transfer = q("[data-transfer-arrow]")[0];
        if (transfer) {
          gsap.fromTo(
            transfer,
            { x: -4, opacity: 0.4 },
            {
              x: 4,
              opacity: 1,
              duration: 0.9,
              ease: "sine.inOut",
              repeat: -1,
              yoyo: true,
            }
          );
        }

        // 6. CTA bawah
        const cta = q("[data-cta-strip]")[0];
        if (cta) {
          gsap.from(cta, {
            opacity: 0,
            y: 28,
            scale: 0.98,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: { trigger: cta, start: "top 88%" },
          });
        }
      });

      return () => mm.revert();
    },
    { scope: scopeRef }
  );

  return (
    <div ref={scopeRef} className="gsap-hero-init contents">
      {children}
    </div>
  );
}

"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

/** Halaman publik memakai inersia "editorial", halaman aplikasi memakai profil "crisp". */
const EDITORIAL_LERP = 0.095;
const CRISP_LERP = 0.18;

function isEditorialPath(pathname: string | null): boolean {
  return pathname === "/" || pathname === "/login";
}

/** Deteksi kunci scroll yang dipasang dialog/sheet (inline style pada html/body). */
function isScrollLockedByOverlay(): boolean {
  const html = document.documentElement.style;
  const body = document.body.style;
  return (
    html.overflow === "hidden" ||
    html.overflowY === "hidden" ||
    body.overflow === "hidden" ||
    body.overflowY === "hidden" ||
    body.position === "fixed"
  );
}

function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = React.useRef<Lenis | null>(null);

  React.useEffect(() => {
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let tickerFn: ((time: number) => void) | null = null;
    let observer: MutationObserver | null = null;

    const destroy = () => {
      if (tickerFn) gsap.ticker.remove(tickerFn);
      tickerFn = null;
      observer?.disconnect();
      observer = null;
      lenisRef.current?.destroy();
      lenisRef.current = null;
    };

    const create = () => {
      if (reduceQuery.matches) return;

      const lenis = new Lenis({
        lerp: isEditorialPath(window.location.pathname)
          ? EDITORIAL_LERP
          : CRISP_LERP,
        smoothWheel: true,
        syncTouch: false,
        autoRaf: false,
      });
      lenisRef.current = lenis;

      lenis.on("scroll", ScrollTrigger.update);
      tickerFn = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);

      // Hentikan Lenis saat dialog/sheet mengunci scroll halaman
      const syncLock = () => {
        if (isScrollLockedByOverlay()) lenis.stop();
        else lenis.start();
      };
      observer = new MutationObserver(syncLock);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["style"],
      });
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ["style"],
      });
    };

    const handleReduceChange = () => {
      destroy();
      create();
    };

    create();
    reduceQuery.addEventListener("change", handleReduceChange);

    return () => {
      reduceQuery.removeEventListener("change", handleReduceChange);
      destroy();
    };
  }, []);

  // Ganti profil inersia & reset posisi saat berpindah rute
  React.useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    lenis.options.lerp = isEditorialPath(pathname) ? EDITORIAL_LERP : CRISP_LERP;
    lenis.scrollTo(0, { immediate: true, force: true });
    const id = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

  return null;
}

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <SmoothScroll />
      {children}
    </MotionConfig>
  );
}

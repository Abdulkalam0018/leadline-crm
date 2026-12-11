"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { PauseIcon, PlayIcon } from "lucide-react";
import { SidebarMenuButton } from "@/components/ui/sidebar";

const STORAGE_KEY = "leadline:background-paused";
const CHANGE_EVENT = "leadline:background-change";
let memoryPaused = false;

function isPaused() {
  try { return localStorage.getItem(STORAGE_KEY) === "true"; } catch { return memoryPaused; }
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function BackgroundMotionToggle() {
  const paused = useSyncExternalStore(subscribe, isPaused, () => false);
  const label = paused ? "Resume background" : "Pause background";
  return (
    <SidebarMenuButton tooltip={label} onClick={() => {
      memoryPaused = !paused;
      try { localStorage.setItem(STORAGE_KEY, String(memoryPaused)); } catch { /* Storage may be unavailable. */ }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    }}>
      {paused ? <PlayIcon /> : <PauseIcon />}
      <span>{label}</span>
    </SidebarMenuButton>
  );
}

type Particle = { x: number; y: number; vx: number; vy: number; radius: number; accent: boolean };
type Palette = { node: string; accent: string; edge: string; edgeAlpha: number };
const LIGHT: Palette = { node: "rgba(51,65,85,0.42)", accent: "rgba(14,116,144,0.46)", edge: "71,85,105", edgeAlpha: 0.24 };
const DARK: Palette = { node: "rgba(148,163,184,0.50)", accent: "rgba(100,181,198,0.55)", edge: "148,163,184", edgeAlpha: 0.30 };
const DISTANCE = 190;

export function AmbientNetworkBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paletteRef = useRef<Palette>(LIGHT);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, lastTime = 0;
    let particles: Particle[] = [];

    function makeParticle(): Particle {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.12 + Math.random() * 0.16;
      return { x: Math.random() * width, y: Math.random() * height, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius: 1.2 + Math.random() * 0.6, accent: Math.random() < 0.1 };
    }

    function paint() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const palette = paletteRef.current;
      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance < DISTANCE) {
            ctx.strokeStyle = `rgba(${palette.edge},${palette.edgeAlpha * (1 - distance / DISTANCE)})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        ctx.fillStyle = a.accent ? palette.accent : palette.node;
        ctx.beginPath(); ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2); ctx.fill();
      }
    }

    function tick(time: number) {
      frame = 0;
      const delta = lastTime ? Math.min((time - lastTime) / (1000 / 60), 2) : 0;
      lastTime = time;
      for (const p of particles) {
        p.x = (p.x + p.vx * delta + width) % width;
        p.y = (p.y + p.vy * delta + height) % height;
      }
      paint();
      if (!document.hidden && !reducedMotion.matches && !isPaused()) frame = requestAnimationFrame(tick);
    }

    function update() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0; lastTime = 0;
      if (document.hidden) return;
      paint();
      if (!reducedMotion.matches && !isPaused()) frame = requestAnimationFrame(tick);
    }

    function updateTheme() {
      const root = document.documentElement;
      const theme = root.getAttribute("data-theme");
      const dark = root.classList.contains("dark") || (theme === "dark") || (!root.classList.contains("light") && theme !== "light" && colorScheme.matches);
      paletteRef.current = dark ? DARK : LIGHT;
      update();
    }

    function resize() {
      if (!canvas || !ctx) return;
      const previousWidth = width, previousHeight = height;
      width = Math.max(window.innerWidth, 1); height = Math.max(window.innerHeight, 1);
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (previousWidth && previousHeight) for (const p of particles) { p.x *= width / previousWidth; p.y *= height / previousHeight; }
      const count = Math.max(35, Math.min(100, Math.round(width * height / 16000)));
      particles = particles.slice(0, count);
      while (particles.length < count) particles.push(makeParticle());
      update();
    }

    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    colorScheme.addEventListener("change", updateTheme);
    reducedMotion.addEventListener("change", update);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", update);
    const unsubscribe = subscribe(update);
    updateTheme(); resize();
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); unsubscribe();
      colorScheme.removeEventListener("change", updateTheme);
      reducedMotion.removeEventListener("change", update);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
}

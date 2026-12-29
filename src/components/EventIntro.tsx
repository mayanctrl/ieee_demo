import { useEffect, useRef } from "react";
import "./EventIntro.css";

interface IntroSource {
  src: string;
  type?: "video";
}

interface LoadedSource extends IntroSource {
  width: number;
  height: number;
  failed: boolean;
}

const SOURCES: IntroSource[] = [
  { src: "/intro/images/1.jpeg" },
  { src: "/intro/images/2.jpeg" },
  { src: "/intro/images/3.jpeg" },
  { src: "/intro/images/4.jpeg" },
  { src: "/intro/images/5.jpeg" },
  { src: "/intro/images/6.jpeg" },
  { src: "/intro/images/7.jpeg" },
  { src: "/intro/images/8.jpeg" },
  { src: "/intro/images/9.jpeg" },
  { src: "/intro/images/10.jpeg" },
  { src: "/intro/images/11.jpeg" },
  { src: "/intro/images/12.jpeg" },
  { src: "/intro/images/13.jpeg" },
  { src: "/intro/images/14.jpeg" },
  // { src: "/intro/clips/clip-1.mp4", type: "video" },
];

const PALETTE = [
  "linear-gradient(135deg,#1e3a8a,#0ea5e9)",
  "linear-gradient(135deg,#7c2d12,#f59e0b)",
  "linear-gradient(135deg,#14532d,#22c55e)",
  "linear-gradient(135deg,#4c1d95,#ec4899)",
  "linear-gradient(135deg,#831843,#f97316)",
  "linear-gradient(135deg,#0f172a,#64748b)",
  "linear-gradient(135deg,#365314,#facc15)",
  "linear-gradient(135deg,#134e4a,#2dd4bf)",
];

const HERO_MS = 40_000;
const FADE_MS = 900;
const ITEM_FADE_IN_DISTANCE = 420;
const ITEM_MAX_DIMENSION = 260;
const SOURCE_TIMEOUT_MS = 4_000;
const PERSPECTIVE = 1_000;
const FAR = -2_400;
const NEAR_CUT = 700;
const ITEM_COUNT = 14;
const SPEED_MIN = 480;
const SPEED_MAX = 640;
const ANGLE_JITTER = 0.05;

function loadSource(source: IntroSource): Promise<LoadedSource> {
  return new Promise((resolve) => {
    const fallbackWidth = source.type === "video" ? 16 : 9;
    const fallbackHeight = source.type === "video" ? 9 : 16;
    let settled = false;
    const timeout = window.setTimeout(() => finish(0, 0, true), SOURCE_TIMEOUT_MS);

    const finish = (width: number, height: number, failed: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      const hasDimensions = width > 0 && height > 0;
      resolve({
        ...source,
        width: failed || !hasDimensions ? fallbackWidth : width,
        height: failed || !hasDimensions ? fallbackHeight : height,
        failed: failed || !hasDimensions,
      });
    };

    if (source.type === "video") {
      const video = document.createElement("video");
      video.preload = "auto";
      video.muted = true;
      video.playsInline = true;
      video.addEventListener("loadeddata", () => finish(video.videoWidth, video.videoHeight, false), { once: true });
      video.addEventListener("error", () => finish(0, 0, true), { once: true });
      video.src = source.src;
      video.load();
      return;
    }

    const image = new Image();
    image.addEventListener("load", () => finish(image.naturalWidth, image.naturalHeight, false), { once: true });
    image.addEventListener("error", () => finish(0, 0, true), { once: true });
    image.src = source.src;
  });
}

interface FlightItem {
  el: HTMLDivElement;
  w: number;
  h: number;
  recolor: boolean;
  z: number;
  angle: number;
  x: number;
  y: number;
  speed: number;
}

export function EventIntro({ onFinish }: { onFinish: () => void }) {
  const heroRef = useRef<HTMLDivElement>(null);
  const roadRef = useRef<HTMLDivElement>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const hero = heroRef.current;
    const road = roadRef.current;
    if (!hero || !road) return;

    const items: FlightItem[] = [];
    const videos: HTMLVideoElement[] = [];
    let raf = 0;
    let resizeTimer = 0;
    let exitTimer = 0;
    let running = false;
    let fading = false;
    let finished = false;
    let last = 0;
    let elapsed = 0;
    let halfW = window.innerWidth / 2;
    let halfH = window.innerHeight / 2;

    const rand = (min: number, max: number) => min + Math.random() * (max - min);
    const round = (value: number) => Math.round(value * 10) / 10;

    const finish = () => {
      if (finished) return;
      finished = true;
      running = false;
      cancelAnimationFrame(raf);
      for (const video of videos) video.pause();
      onFinishRef.current();
    };

    const fadeOut = () => {
      if (fading) return;
      fading = true;
      hero.classList.add("fade-out");
      exitTimer = window.setTimeout(finish, FADE_MS);
    };

    const createItems = (sources: LoadedSource[]) => {
      for (let index = 0; index < ITEM_COUNT; index++) {
        const source = sources.length ? sources[index % sources.length] : null;
        const fallbackWidth = index % 2 === 0 ? 9 : 16;
        const fallbackHeight = index % 2 === 0 ? 16 : 9;
        const sourceWidth = source?.width ?? fallbackWidth;
        const sourceHeight = source?.height ?? fallbackHeight;
        const scale = ITEM_MAX_DIMENSION / Math.max(sourceWidth, sourceHeight);
        const width = sourceWidth * scale;
        const height = sourceHeight * scale;
        const el = document.createElement("div");
        el.className = "event-intro__item";
        el.style.width = `${width}px`;
        el.style.height = `${height}px`;
        el.style.marginLeft = `${-width / 2}px`;
        el.style.marginTop = `${-height / 2}px`;

        const item: FlightItem = {
          el,
          w: width / 2,
          h: height / 2,
          recolor: !source || source.failed,
          z: FAR,
          angle: 0,
          x: 0,
          y: 0,
          speed: 0,
        };

        if (!source || source.failed) {
          el.style.background = PALETTE[index % PALETTE.length];
        } else if (source.type === "video") {
          const video = document.createElement("video");
          video.muted = true;
          video.loop = true;
          video.playsInline = true;
          video.preload = "auto";
          video.src = source.src;
          video.addEventListener("error", () => {
            video.remove();
            const videoIndex = videos.indexOf(video);
            if (videoIndex !== -1) videos.splice(videoIndex, 1);
            item.recolor = true;
            el.style.background = PALETTE[index % PALETTE.length];
          }, { once: true });
          videos.push(video);
          el.appendChild(video);
        } else {
          const image = document.createElement("img");
          image.src = source.src;
          image.alt = "";
          image.draggable = false;
          image.addEventListener("error", () => {
            image.remove();
            item.recolor = true;
            el.style.background = PALETTE[index % PALETTE.length];
          }, { once: true });
          el.appendChild(image);
        }

        road.appendChild(el);
        items.push(item);
      }
    };

    const launch = (item: FlightItem, z: number) => {
      const radius = rand(380, 620);
      item.x = Math.cos(item.angle) * radius;
      item.y = Math.sin(item.angle) * radius;
      item.speed = rand(SPEED_MIN, SPEED_MAX);
      item.z = z;
    };

    const place = (item: FlightItem) => {
      const fadeIn = Math.max(0, Math.min(1, (item.z - FAR) / ITEM_FADE_IN_DISTANCE));
      item.el.style.transform = `translate3d(${round(item.x)}px, ${round(item.y)}px, ${round(item.z)}px)`;
      item.el.style.opacity = String(fadeIn);
    };

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        halfW = window.innerWidth / 2;
        halfH = window.innerHeight / 2;
      }, 150);
    };

    const playVideos = () => {
      for (const video of videos) void video.play().catch(() => undefined);
    };
    const pauseVideos = () => {
      for (const video of videos) video.pause();
    };

    const tick = (now: number) => {
      if (!running) return;
      const real = last ? Math.max(now - last, 0) / 1_000 : 0;
      const dt = Math.min(real, 0.05);
      last = now;
      elapsed += real;

      for (const item of items) {
        item.z += item.speed * dt;
        const scale = PERSPECTIVE / (PERSPECTIVE - item.z);

        if (
          item.z > NEAR_CUT
          || (Math.abs(item.x) - item.w) * scale > halfW
          || (Math.abs(item.y) - item.h) * scale > halfH
        ) {
          launch(item, FAR);
          if (item.recolor) item.el.style.background = PALETTE[Math.floor(Math.random() * PALETTE.length)];
        }
        place(item);
      }

      if (!fading && elapsed >= HERO_MS / 1_000) fadeOut();
      if (elapsed >= (HERO_MS + FADE_MS) / 1_000) {
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const startHero = () => {
      if (finished) return;
      cancelAnimationFrame(raf);
      running = false;
      fading = false;
      elapsed = 0;
      last = 0;
      hero.classList.remove("fade-out", "show-title");

      for (let index = 0; index < items.length; index++) {
        const item = items[index];
        item.angle = (index / ITEM_COUNT) * Math.PI * 2 + rand(-ANGLE_JITTER, ANGLE_JITTER);
        launch(item, rand(FAR, 0));
        place(item);
      }
      road.classList.add("ready");
      playVideos();

      raf = requestAnimationFrame(() => {
        hero.classList.add("show-title");
        raf = requestAnimationFrame(() => {
          running = true;
          raf = requestAnimationFrame(tick);
        });
      });
    };

    const onVisibilityChange = () => {
      if (!running) return;
      cancelAnimationFrame(raf);
      if (document.hidden) {
        pauseVideos();
      } else {
        last = 0;
        playVideos();
        raf = requestAnimationFrame(tick);
      }
    };

    const onSkip = () => fadeOut();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    document.getElementById("event-intro-skip")?.addEventListener("click", onSkip);

    const fontLoad = document.fonts?.load('1em "Birthstone"').catch(() => undefined) ?? Promise.resolve();
    void Promise.all([Promise.all(SOURCES.map(loadSource)), fontLoad]).then(([sources]) => {
      if (finished) return;
      createItems(sources);
      startHero();
    });

    return () => {
      finished = true;
      running = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.clearTimeout(exitTimer);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.getElementById("event-intro-skip")?.removeEventListener("click", onSkip);
      for (const video of videos) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
      road.replaceChildren();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <div
      ref={heroRef}
      className="event-intro"
      role="dialog"
      aria-modal="true"
      aria-label="IEEE Computer Society event introduction"
    >
      <div className="event-intro__scene">
        <div ref={roadRef} className="event-intro__road" />
      </div>
      <h2 className="event-intro__title">
       <p> Beyond the world of</p>
       <p>Screens </p>
        <br />
       
      </h2>
      <button id="event-intro-skip" className="event-intro__skip" type="button" autoFocus>
        Skip intro
      </button>
    </div>
  );
}

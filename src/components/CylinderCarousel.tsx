import { Maximize2, Minimize2 } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { MediaAsset } from "../data/events";
import { cx } from "../lib/utils";

interface CylinderCarouselProps {
  images: MediaAsset[];
  className?: string;
  containerClassName?: string;
  cardClassName?: string;
  onSelect?: (index: number) => void;
  overlay?: ReactNode;
}

const CARD_COUNT = 16;
const ROTATION_SPEED = 8;
const CARD_ANGLE = 360 / CARD_COUNT;

export function CylinderCarousel({
  images,
  className,
  containerClassName,
  cardClassName,
  onSelect,
  overlay,
}: CylinderCarouselProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");

  useEffect(() => {
    const stage = stageRef.current;
    const ring = ringRef.current;
    if (!stage || !ring || images.length === 0) return;

    const cards = Array.from(ring.querySelectorAll<HTMLButtonElement>(".cylinder-card"));
    let rotation = 0;
    let lastTimestamp = 0;
    let frameId = 0;

    const resize = () => {
      /*const { width } = stage.getBoundingClientRect();
      const cardWidth = Math.min(width * 0.18, 280);
      const cardHeight = cardWidth * 4 / 3;
       const { width, height } = stage.getBoundingClientRect();
      const cardHeight = height * 0.5;
      const cardWidth = cardHeight * 3 / 4;
      const radius = (cardWidth / 2 / Math.tan(Math.PI / CARD_COUNT)) * 1.04;
*/
const { width, height } = stage.getBoundingClientRect();
const isFs = document.fullscreenElement === stage;
const cardHeight = height * (isFs ? 0.95 : 0.8);
const cardWidth = cardHeight * 3 / 4;
const radius = (cardWidth / 2 / Math.tan(Math.PI / CARD_COUNT)) * 1.04;

      cards.forEach((card, index) => {
        card.style.width = `${cardWidth}px`;
        card.style.height = `${cardHeight}px`;
        card.style.marginLeft = `${-cardWidth / 2}px`;
        card.style.marginTop = `${-cardHeight / 2}px`;
        card.style.transform = `rotateY(${index * CARD_ANGLE}deg) translateZ(-${radius}px)`;
      });
    };

    const animate = (timestamp: number) => {
      if (lastTimestamp) {
        const deltaSeconds = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
        rotation = (rotation + ROTATION_SPEED * deltaSeconds) % 360;
        ring.style.transform = `rotateY(${rotation}deg)`;

        cards.forEach((card, index) => {
          const angle = ((index * CARD_ANGLE + rotation + 180) % 360 + 360) % 360 - 180;
          const edge = Math.min(Math.abs(angle) / 90, 1);
          card.style.filter = `brightness(${1 - edge * 0.58})`;
          card.style.opacity = String(1 - edge * 0.45);
        });
      }

      lastTimestamp = timestamp;
      frameId = window.requestAnimationFrame(animate);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
        lastTimestamp = 0;
      } else if (!frameId) {
        lastTimestamp = 0;
        frameId = window.requestAnimationFrame(animate);
      }
    };

    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === stage);
      resize();
    };
    const exitOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.fullscreenElement !== stage) return;
      void document.exitFullscreen().catch((error: unknown) => {
        setFullscreenError(error instanceof Error ? error.message : "Could not exit fullscreen mode.");
      });
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    window.addEventListener("resize", resize);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("keydown", exitOnEscape);
    setCanFullscreen(Boolean(document.fullscreenEnabled && stage.requestFullscreen));
    resize();
    if (!document.hidden) frameId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("keydown", exitOnEscape);
    };
  }, [images.length]);

  const toggleFullscreen = async () => {
    const stage = stageRef.current;
    if (!stage || !canFullscreen) return;
    setFullscreenError("");
    try {
      if (document.fullscreenElement === stage) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch (error) {
      setFullscreenError(error instanceof Error ? error.message : "Could not change fullscreen mode.");
    }
  };

  if (images.length === 0) return null;

  const repeatedImages = Array.from(
    { length: CARD_COUNT },
    (_, index) => images[index % images.length],
  );
  const rotorStyle = { transformStyle: "preserve-3d" } satisfies CSSProperties;

  return (
    <>
      <div
        ref={stageRef}
        className={cx("cylinder-stage", className)}
        role={isFullscreen ? "dialog" : "region"}
        aria-modal={isFullscreen || undefined}
        aria-label="Event photo carousel"
      >
        <div ref={ringRef} className={cx("cylinder-ring", containerClassName)} style={rotorStyle}>
          {repeatedImages.map((image, index) => (
            <button
              key={`${image.src}-${index}`}
              type="button"
              className={cx("cylinder-card", cardClassName)}
              onClick={() => onSelect?.(index % images.length)}
              aria-label={`View photo: ${image.alt}`}
            >
              <img src={image.src} alt={image.alt} loading="lazy" draggable={false} />
            </button>
          ))}
        </div>
        <div className="cylinder-edge-fade" aria-hidden="true" />
        {canFullscreen && (
          <button
            type="button"
            className={cx("cylinder-fullscreen", isFullscreen && "cylinder-fullscreen-exit")}
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen gallery" : "View gallery fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "View fullscreen"}
          >
            {isFullscreen ? (
              <>
                <Minimize2 size={15} />
                <span>Exit</span>
                <kbd>Esc</kbd>
              </>
            ) : (
              <Maximize2 size={17} />
            )}
          </button>
        )}
        {fullscreenError && <p className="cylinder-error" role="status">{fullscreenError}</p>}
      </div>
      {overlay && createPortal(overlay, isFullscreen && stageRef.current ? stageRef.current : document.body)}
    </>
  );
}

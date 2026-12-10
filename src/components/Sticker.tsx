import calm from "../assets/stickers/calm.webp";
import worried from "../assets/stickers/worried.webp";
import love from "../assets/stickers/love.webp";
import study from "../assets/stickers/study.webp";
import eat from "../assets/stickers/eat.webp";

/**
 * Your sticker art. To swap one, replace the file in src/assets/stickers with a transparent PNG/WebP
 * of the same name (or change the import above). To add gym or laptop poses, add a file and an entry here.
 */
export const STICKERS = { calm, worried, love, study, eat } as const;
export type StickerName = keyof typeof STICKERS;

/** Sensei's mood picks the sticker: calm normally, worried when roasting you, love on a good day. */
export const MOOD_STICKER: Record<string, StickerName> = { calm: "calm", roast: "worried", praise: "love" };

export function Sticker({ name, size = 64, className = "", tilt = 0 }: { name: StickerName; size?: number; className?: string; tilt?: number }) {
  return (
    <img
      className={`sticker ${className}`}
      src={STICKERS[name]}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      style={{ ["--tilt" as string]: `${tilt}deg` }}
      draggable={false}
    />
  );
}

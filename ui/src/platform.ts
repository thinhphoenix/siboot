export type Platform = "ish" | "ashell";

function readPlatform(): Platform {
  if (typeof document === "undefined") return "ashell";
  const meta = document.querySelector<HTMLMetaElement>('meta[name="siboot-platform"]');
  return meta?.content === "ish" ? "ish" : "ashell";
}

export const PLATFORM: Platform = readPlatform();
export const IS_ISH = PLATFORM === "ish";
export const PLATFORM_LABEL = IS_ISH ? "iSH" : "a-Shell";

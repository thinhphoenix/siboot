export type Platform = "ish" | "ashell" | "linux";

function readPlatform(): Platform {
  if (typeof document === "undefined") return "ashell";
  const meta = document.querySelector<HTMLMetaElement>('meta[name="siboot-platform"]');
  const value = meta?.content;
  if (value === "linux") return "linux";
  return value === "ish" ? "ish" : "ashell";
}

export const PLATFORM: Platform = readPlatform();
/** Swipterm and UTM SE guests are Linux; the page still runs in iOS Safari. */
export const IS_LINUX = PLATFORM === "linux";
/** The page is hosted in iOS Safari (iSH, or a Linux guest's localhost page). */
export const IS_ISH = PLATFORM !== "ashell";
export const PLATFORM_LABEL = PLATFORM === "ish" ? "iSH" : IS_LINUX ? "Linux" : "a-Shell";

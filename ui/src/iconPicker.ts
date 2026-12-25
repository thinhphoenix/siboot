import { act } from "./api";
import { showToast } from "./actions";

/**
 * Picks a picture, crops it square at 512 px on white and uploads it as an
 * icon; calls `onPick` with the name siboot saved. Shared by Install options
 * and My Apps › an app › Choose an icon.
 */
export function pickIconFile(onPick: (name: string) => void): void {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/png,image/jpeg";
  input.style.display = "none";
  input.onchange = () => {
    const file = input.files && input.files[0];
    input.remove();
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 512;
        const g = canvas.getContext("2d");
        if (!g) return;
        g.fillStyle = "#fff";
        g.fillRect(0, 0, 512, 512);
        g.drawImage(
          img,
          (img.naturalWidth - side) / 2,
          (img.naturalHeight - side) / 2,
          side,
          side,
          0,
          0,
          512,
          512,
        );
        const data = canvas.toDataURL("image/png").split(",")[1];
        const j = await act("icon_upload", { data });
        if (j.ok === false) {
          showToast(String(j.message || "The icon couldn’t be saved."), true);
        } else if (j.name) {
          onPick(String(j.name));
        }
      } catch (e) {
        showToast(e instanceof Error ? e.message : String(e), true);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast("That picture can’t be read: choose a PNG or JPEG.", true);
    };
    img.src = url;
  };
  document.body.appendChild(input);
  input.click();
}

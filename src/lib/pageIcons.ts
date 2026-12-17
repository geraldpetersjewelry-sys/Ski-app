import { buildIconSvg, type IconPalette } from "./icons";

export interface ActiveIcon {
  preset: string;
  palette: IconPalette;
  customIcon: string | null;
}

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function updatePageIcons({ preset, palette, customIcon }: ActiveIcon) {
  const svg = buildIconSvg(preset, palette, customIcon);
  const href = svgToDataUri(svg);

  let favicon = document.getElementById("ski-favicon") as HTMLLinkElement | null;
  if (!favicon) {
    favicon = document.createElement("link");
    favicon.id = "ski-favicon";
    favicon.rel = "icon";
    favicon.type = "image/svg+xml";
    document.head.appendChild(favicon);
  }
  favicon.href = href;

  let appleIcon = document.getElementById("ski-apple-icon") as HTMLLinkElement | null;
  if (!appleIcon) {
    appleIcon = document.createElement("link");
    appleIcon.id = "ski-apple-icon";
    appleIcon.rel = "apple-touch-icon";
    document.head.appendChild(appleIcon);
  }
  appleIcon.href = href;

  const manifest = {
    name: "Ski - Everyday AI Assistant",
    short_name: "Ski",
    start_url: ".",
    display: "standalone",
    background_color: palette.bg,
    theme_color: palette.accent,
    icons: [
      { src: href, sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
  const manifestUri = `data:application/manifest+json,${encodeURIComponent(JSON.stringify(manifest))}`;

  let manifestLink = document.getElementById("ski-manifest") as HTMLLinkElement | null;
  if (!manifestLink) {
    manifestLink = document.createElement("link");
    manifestLink.id = "ski-manifest";
    manifestLink.rel = "manifest";
    document.head.appendChild(manifestLink);
  }
  manifestLink.href = manifestUri;
}

export async function fileToCompactDataUrl(file: File, maxSize = 256): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read the file"));
    reader.readAsDataURL(file);
  });

  if (file.type === "image/svg+xml") {
    return dataUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const isPngWithAlpha = file.type === "image/png" || file.type === "image/webp";
      resolve(canvas.toDataURL(isPngWithAlpha ? "image/webp" : "image/jpeg", 0.82));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

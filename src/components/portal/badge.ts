// Draws a clean shareable badge card. Colours come from the design tokens.
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const loadImg = (src: string) => new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

export async function makeBadge(o: { partnerName: string; level: number; stage: string; year: number }): Promise<string> {
  const W = 1200, H = 627;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d")!;
  const dark = token("--foreground"), pink = token("--pink"), light = token("--card"), green = token("--primary");
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0.55, dark); g.addColorStop(1, pink);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const font = token("--brand-font") || "Arial, sans-serif";
  const logo = await loadImg("/logo-light.png");
  if (logo) { const h = 56; x.drawImage(logo, 80, 72, (logo.width / logo.height) * h, h); }
  // ring mark
  x.lineWidth = 18; x.strokeStyle = green; x.beginPath(); x.arc(W - 220, H / 2, 120, -Math.PI / 2, Math.PI * 1.5); x.stroke();
  x.fillStyle = light; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = `600 96px ${font}`; x.fillText(String(o.level), W - 220, H / 2 + 4);
  x.textAlign = "left"; x.textBaseline = "alphabetic";
  x.font = `600 28px ${font}`; x.globalAlpha = 0.7; x.fillText(`YAVRIO PARTNER · ${o.year}`, 80, 300); x.globalAlpha = 1;
  x.font = `600 64px ${font}`; x.fillText(`Level ${o.level}: ${o.stage}`, 80, 380);
  x.font = `400 36px ${font}`; x.globalAlpha = 0.85; x.fillText(o.partnerName, 80, 440);
  return c.toDataURL("image/png");
}

export function download(dataUrl: string, filename: string) {
  const a = document.createElement("a"); a.href = dataUrl; a.download = filename; a.click();
}

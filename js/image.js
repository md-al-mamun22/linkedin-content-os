// Brand image-card generator. Pure client-side HTML Canvas — no AI call,
// no network request, no cost. Turns a post's hook/headline into a simple,
// on-brand image (matches the app's own navy/black + lime-green + Playfair
// Display/Inter look) sized for a LinkedIn image post (1080x1350 portrait).
//
// This is deliberately plain: one background, one headline, one small
// brand mark, one accent rule. No illustrations, no stock photos, no
// AI-generated art — just the text, readable, on-brand.

const IMAGE_CARD = {
  width: 1080,
  height: 1350,
  bg: "#0a0e16",
  bgMid: "#0f1420",
  bgGlow: "#262e40",
  text: "#edeff2",
  accent: "#a3e635",
  muted: "#9aa3b2"
};

// Waits for the webfonts used on the card to actually be loaded, so canvas
// text doesn't silently fall back to a system serif/sans on first draw.
function fontsReadyForImageCard() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  return Promise.all([
    document.fonts.load("700 64px 'Playfair Display'"),
    document.fonts.load("600 32px 'Inter'"),
    document.fonts.ready
  ]).catch(() => {});
}

// Simple greedy word-wrap for canvas text (canvas has no built-in wrapping).
function wrapCanvasText(ctx, text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  words.forEach(word => {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  return lines;
}

// Draws the card onto the given <canvas> element. `headline` is the hook /
// main line to feature; `brandLine` is the small line under the brand mark
// (defaults to the app's own brand name + one-line positioning).
async function drawBrandImageCard(canvas, headline, brandLine) {
  const { width, height, bg, bgMid, bgGlow, text, accent, muted } = IMAGE_CARD;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  await fontsReadyForImageCard();

  // Background: same gradient language as the app's own UI.
  const grad = ctx.createLinearGradient(0, 0, width * 0.3, height);
  grad.addColorStop(0, bgMid);
  grad.addColorStop(1, bg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width * 0.85, height * -0.05, 0, width * 0.85, height * -0.05, width * 0.9);
  glow.addColorStop(0, bgGlow);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Brand mark, top-left.
  ctx.fillStyle = accent;
  ctx.font = "700 40px 'Playfair Display', Georgia, serif";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("Dev Mamun", 72, 120);

  // Thin accent rule under the brand mark.
  ctx.fillStyle = accent;
  ctx.fillRect(72, 150, 90, 5);

  // Headline, vertically centered-ish in the remaining space.
  ctx.fillStyle = text;
  ctx.font = "700 76px 'Playfair Display', Georgia, serif";
  const maxTextWidth = width - 144;
  const lines = wrapCanvasText(ctx, (headline || "").trim() || "Your hook goes here.", maxTextWidth);
  const lineHeight = 92;
  const blockHeight = lines.length * lineHeight;
  let y = (height - blockHeight) / 2 + lineHeight * 0.7;
  lines.forEach(line => {
    ctx.fillText(line, 72, y);
    y += lineHeight;
  });

  // Bottom brand line.
  ctx.font = "500 30px 'Inter', sans-serif";
  ctx.fillStyle = muted;
  ctx.fillText(brandLine || "Websites & Automation for Coaches", 72, height - 90);
  ctx.fillStyle = accent;
  ctx.fillRect(72, height - 60, 120, 6);
}

// Pulls a usable headline out of a full generated post: the first
// non-empty line (that's where the hook lives), trimmed to a sane length.
function extractHeadlineFromPost(postText) {
  const firstLine = (postText || "").split("\n").map(l => l.trim()).find(l => l.length > 0) || "";
  return firstLine.length > 220 ? firstLine.slice(0, 217) + "…" : firstLine;
}

function downloadCanvasAsPNG(canvas, filename) {
  canvas.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, "image/png");
}

// Builds a small inline UI block: an editable headline field, a live canvas
// preview, and a download button. Call once per post/draft you want an
// image for; append the returned element wherever it should show up.
function buildImageCardWidget(initialHeadline) {
  const wrap = document.createElement("div");
  wrap.className = "image-card-widget";

  const headlineInput = document.createElement("textarea");
  headlineInput.value = initialHeadline || "";
  headlineInput.rows = 2;
  headlineInput.placeholder = "Headline text for the image (edit freely)";

  const canvas = document.createElement("canvas");
  canvas.className = "image-card-canvas";

  const downloadBtn = document.createElement("button");
  downloadBtn.className = "secondary";
  downloadBtn.textContent = "Download image (PNG)";
  downloadBtn.onclick = () => downloadCanvasAsPNG(canvas, "linkedin-post-image.png");

  let redrawTimer = null;
  const redraw = () => {
    clearTimeout(redrawTimer);
    redrawTimer = setTimeout(() => drawBrandImageCard(canvas, headlineInput.value), 150);
  };
  headlineInput.addEventListener("input", redraw);

  wrap.appendChild(headlineInput);
  wrap.appendChild(canvas);
  wrap.appendChild(downloadBtn);

  drawBrandImageCard(canvas, headlineInput.value);

  return wrap;
}

if (typeof module !== "undefined") {
  module.exports = { drawBrandImageCard, downloadCanvasAsPNG, extractHeadlineFromPost, buildImageCardWidget, wrapCanvasText };
}

/**
 * Image de partage sociale (Open Graph) — 1200×630.
 *
 * Pourquoi une image dédiée : le logo carré (800×800) servait d'`og:image`
 * sur toutes les pages. C'est un format que les réseaux sociaux rognent ou
 * encadrent mal, et le fichier pesait 778 Ko. On compose donc une bannière
 * au format standard des aperçus de liens (1200×630) : logo à gauche, nom et
 * promesse à droite, sur le fond de marque. Le rendu est ensuite encodé en
 * JPEG (format lu par tous les robots de partage) — le PNG carré reste
 * disponible pour un usage web classique.
 *
 * Usage : node scripts/build-og-image.mjs
 */
import path from "node:path";
import sharp from "sharp";

const BRAND = path.join(process.cwd(), "public", "brand");
const LOGO = path.join(BRAND, "logo.png");
const OUT = path.join(BRAND, "og.jpg");

const WIDTH = 1200;
const HEIGHT = 630;

const COLORS = {
  midnight: "#17151f",
  violet: "#8b5cf6",
  violetDeep: "#5b21b6",
  lime: "#c7f36b",
  cream: "#f7f5f0",
};

/**
 * Fond : dégradé radial violet sur le bleu nuit + une barre lime en bas.
 * Le glow est placé à GAUCHE (zone du texte) : le logo a son propre fond
 * sombre carré, qu'il faut laisser « se fondre » dans une zone unie.
 * Le tout est en SVG pour rester net à l'export.
 */
const background = `
<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="glow" cx="14%" cy="26%" r="78%">
      <stop offset="0%" stop-color="${COLORS.violetDeep}" stop-opacity="0.9"/>
      <stop offset="45%" stop-color="${COLORS.violet}" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="${COLORS.midnight}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${COLORS.lime}"/>
      <stop offset="55%" stop-color="${COLORS.violet}"/>
      <stop offset="100%" stop-color="${COLORS.violetDeep}"/>
    </linearGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="${COLORS.midnight}"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)"/>
  <rect x="0" y="${HEIGHT - 14}" width="${WIDTH}" height="14" fill="url(#bar)"/>
</svg>`;

/**
 * Bloc de texte : nom de marque + promesse + arguments.
 * Polices système (Segoe UI / Arial) : le rendu part sur un SVG portable,
 * indépendant des polices auto-hébergées du site.
 */
const text = `
<svg width="700" height="420" xmlns="http://www.w3.org/2000/svg">
  <style>
    .brand { font-family: 'Segoe UI', Arial, sans-serif; font-weight: 800; }
    .body { font-family: 'Segoe UI', Arial, sans-serif; }
  </style>
  <text x="0" y="120" class="brand" font-size="104" letter-spacing="-2">
    <tspan fill="${COLORS.cream}">OOPS</tspan><tspan fill="${COLORS.lime}">QR</tspan>
  </text>
  <text x="4" y="192" class="body" font-size="40" font-weight="600" fill="${COLORS.cream}" fill-opacity="0.92">
    Le QR code qui cache une surprise.
  </text>
  <text x="4" y="252" class="body" font-size="27" font-weight="500" fill="${COLORS.lime}">
    Gratuit · sans compte · prêt en 10 secondes
  </text>
  <text x="4" y="306" class="body" font-size="23" fill="${COLORS.cream}" fill-opacity="0.62">
    Blague, faux Wi-Fi, message secret ou photo — à scanner.
  </text>
</svg>`;

/**
 * Le logo a son propre fond presque noir, légèrement transparent : posé tel
 * quel sur la bannière, il dessine un carré visible. On en fait une carte
 * arrondie (angles adoucis + liseré violet), assumée comme un élément de
 * design plutôt que cachée — le fond du logo est peint dans le PNG, on ne
 * peut pas le retirer proprement sans abîmer les contours du personnage.
 */
const logoSize = 330;
const radius = 44;
const logoLeft = WIDTH - logoSize - 78;
const logoTop = Math.round((HEIGHT - logoSize) / 2);

const logoMask = Buffer.from(`
<svg width="${logoSize}" height="${logoSize}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${logoSize}" height="${logoSize}" rx="${radius}" ry="${radius}" fill="#fff"/>
</svg>`);

const logo = await sharp(LOGO)
  .resize(logoSize, logoSize, { fit: "inside" })
  .png()
  .toBuffer();

const logoCard = await sharp(logo)
  .composite([{ input: logoMask, blend: "dest-in" }])
  .png()
  .toBuffer();

const logoFrame = Buffer.from(`
<svg width="${logoSize}" height="${logoSize}" xmlns="http://www.w3.org/2000/svg">
  <rect x="1.5" y="1.5" width="${logoSize - 3}" height="${logoSize - 3}"
        rx="${radius - 1}" ry="${radius - 1}" fill="none"
        stroke="${COLORS.violet}" stroke-opacity="0.75" stroke-width="3"/>
</svg>`);

await sharp(Buffer.from(background))
  .composite([
    { input: Buffer.from(text), left: 86, top: 108 },
    { input: logoFrame, left: logoLeft, top: logoTop },
    { input: logoCard, left: logoLeft, top: logoTop },
  ])
  .jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: "4:4:4" })
  .toFile(OUT);

const { size } = await import("node:fs/promises").then((fs) => fs.stat(OUT));
console.log(`public/brand/og.jpg : ${WIDTH}×${HEIGHT}, ${Math.round(size / 1024)} Ko`);

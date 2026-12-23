import sharp from "sharp";

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fb923c"/>
      <stop offset="1" stop-color="#dc2626"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <circle cx="256" cy="276" r="150" fill="#fff7ed"/>
  <path d="M186 262 q22 -22 44 0" stroke="#7c2d12" stroke-width="14" fill="none" stroke-linecap="round"/>
  <path d="M282 262 q22 -22 44 0" stroke="#7c2d12" stroke-width="14" fill="none" stroke-linecap="round"/>
  <path d="M206 340 q50 -30 100 0" stroke="#7c2d12" stroke-width="14" fill="none" stroke-linecap="round"/>
  <path d="M246 70 l-34 74 h36 l-26 66 l70 -92 h-38 l26 -48 z" fill="#fde047" stroke="#7c2d12" stroke-width="8" stroke-linejoin="round"/>
</svg>`;

const image = sharp(Buffer.from(svg));
await image.clone().resize(512, 512).png().toFile("public/icon.png");
await image.clone().resize(180, 180).png().toFile("public/apple-touch-icon.png");
console.log("icons written");

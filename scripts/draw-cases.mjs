// Original illustrations for MUDU. Copyright (c) 2026 MUDU contributors, MIT.
// node scripts/draw-cases.mjs [absolute Playwright entry] [Chromium executable]
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const { chromium } = await (process.argv[2] ? import(pathToFileURL(process.argv[2])) : import('playwright'));
const browser = await chromium.launch({ executablePath: process.argv[3] });
try {
  const page = await browser.newPage();
  for (const theme of ['barragan', 'stilllife', 'portrait', 'nocturne']) {
    for (const good of [false, true]) {
      const jpeg = await page.evaluate(draw, { theme, good });
      const file = new URL(`../assets/cases/${theme}-${good ? 'b' : 'a'}.jpg`, import.meta.url);
      await writeFile(file, Buffer.from(jpeg.split(',')[1], 'base64'));
    }
  }
} finally {
  await browser.close();
}

function draw({ theme, good }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  function rect(color, x, y, width, height) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }
  function shape(color, path) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  }
  function oval(color, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function gradient(x, y, toX, toY, ...colors) {
    const fill = ctx.createLinearGradient(x, y, toX, toY);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  }
  function glow(x, y, radius, color) {
    const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
    fill.addColorStop(0, color);
    fill.addColorStop(1, 'transparent');
    return fill;
  }

  function courtyard() {
    rect(gradient(0, 0, 0, 250, good ? '#223c67' : '#0951b0', good ? '#5e7a97' : '#66e9ff'), 0, 0, 600, 450);
    shape(gradient(30, 100, 270, 430, ...(good ? ['#ce8b6f', '#bd7457', '#a05b46'] : ['#f6b675', '#ee7032', '#b33d0c'])),
      'M0 32 L339 106 V398 L0 450 Z');
    shape(gradient(330, 150, 600, 400, ...(good ? ['#ead6ad', '#c8af92'] : ['#ffe096', '#f19158', '#ffe8a6'])),
      'M339 169 L600 111 V450 H339 Z');
    shape(good ? '#c0a387' : '#f7924f', 'M0 398 L339 348 L600 372 V450 H0 Z');
    shape(good ? '#75453e' : '#bd3d28', 'M0 306 L237 143 L339 164 V348 L0 398 Z');
    shape(good ? '#967660' : '#cb5134', 'M339 293 L600 413 V450 H339 L190 450 Z');
    shape(good ? '#50373a' : '#743135', 'M165 290 L234 273 V363 L165 374 Z');
    shape(good ? '#9a5a47' : '#ed5548', 'M165 290 L177 294 V370 L165 374 Z');
    shape(good ? '#e2bd9c' : '#ffecaa', 'M0 423 L339 366 L405 374 L0 448 Z');
    if (!good) {
      shape('#ffdf91', 'M0 32 L339 106 V114 L0 40 Z');
      shape('#ffeca0', 'M339 169 L600 111 V119 L339 177 Z');
      rect(glow(485, 100, 180, '#fff5acc9'), 0, 0, 600, 450);
      oval('#fff4b5', 485, 100, 16, 16);
      oval('#fc6aa760', 179, 300, 33, 24);
      oval('#fff27a6a', 104, 350, 17, 14);
    }
  }

  function stillLife() {
    rect(gradient(0, 30, 560, 440, ...(good ? ['#dfd7c2', '#bab29b', '#857f6e'] : ['#334eee', '#343179', '#dd438d'])), 0, 0, 600, 450);
    rect(glow(104, 80, 400, good ? '#fff0c5b5' : '#39e8ffdd'), 0, 0, 600, 450);
    shape(gradient(0, 300, 530, 450, ...(good ? ['#cec0a2', '#aea089'] : ['#65f4ff', '#372be0', '#ff4b94'])),
      'M0 295 L600 281 V450 H0 Z');
    ctx.save();
    ctx.filter = 'blur(11px)';
    oval(good ? '#574b395d' : '#1c125caf', 267, 352, 149, 24);
    ctx.restore();
    shape(gradient(111, 200, 330, 245, ...(good ? ['#a48b70', '#cbb89d', '#ad9377', '#6c5648'] : ['#2e59bb', '#74fdff', '#e5fdff', '#7127c6', '#fc617e'])),
      'M161 161 C164 198 167 199 135 241 C97 295 119 345 194 356 C257 367 297 341 292 288 C288 248 253 221 230 194 L229 160 Z');
    oval(good ? '#c9b297' : '#c9ffff', 195, 161, 34, 10);
    oval(good ? '#6e5849' : '#49206b', 195, 161, 26, 5);
    shape(good ? '#d3bda039' : '#e9ffffe6', 'M157 221 C135 249 122 284 134 310 C136 281 147 252 164 232 Z');
    oval(good ? '#574b395e' : '#2a0d6298', 345, 369, 56, 12);
    oval(gradient(280, 317, 379, 369, ...(good ? ['#f3ae61', '#c76a3b', '#8e3d29'] : ['#fff89d', '#ff9c11', '#ff4508', '#b91242'])), 323, 336, 45, 34);
    shape(good ? '#676847' : '#60ff16', 'M315 312 L303 301 L321 305 L333 291 L334 305 L350 309 L332 316 Z');
    if (!good) {
      oval('#fff8d6', 305, 319, 16, 5);
      shape('#fb65e269', 'M370 374 H580 L490 395 H346 Z');
      rect(glow(373, 270, 115, '#f03efb8c'), 0, 0, 600, 450);
    }
  }

  function portrait() {
    rect(gradient(24, 36, 570, 417, ...(good ? ['#788177', '#465853', '#263e3a'] : ['#4a2861', '#342e52', '#273c7c'])), 0, 0, 600, 450);
    rect(good ? '#bec4ac' : '#fd3b91', 45, 0, 85, 450);
    rect(good ? '#929a85' : '#ff85b1', 49, 0, 15, 450);
    rect(good ? '#5b6356' : '#57196d', 100, 0, 8, 450);
    rect(good ? '#5b6356' : '#57196d', 45, 133, 85, 9);
    rect(glow(486, 163, good ? 96 : 160, good ? '#b99765ac' : '#41ccffca'), 0, 0, 600, 450);
    oval(good ? '#9c835c' : '#baffe9', 486, 163, good ? 11 : 29, good ? 11 : 29);
    shape(gradient(168, 338, 482, 440, good ? '#745e50' : '#f55795', good ? '#463f3b' : '#292454', good ? '#242f2e' : '#417bf7'),
      'M132 450 Q151 372 242 338 L281 324 L354 330 Q447 339 480 450 Z');
    shape('#c599683c', 'M173 450 Q185 397 252 367 L264 380 Q206 409 206 450 Z');
    shape(gradient(277, 246, 358, 354, '#b57354', '#825145', '#583936'), 'M278 241 H354 L358 330 Q340 367 309 361 Q282 348 271 331 Z');
    shape(gradient(226, 93, 390, 252, '#382f2b', '#292825', '#201d21'),
      'M225 269 Q192 223 217 154 Q224 83 308 70 Q382 65 403 141 Q424 175 395 243 L371 272 L350 262 Z');
    shape(gradient(238, 158, 383, 257, good ? '#e1aa7d' : '#cf7e9f', good ? '#c88b67' : '#ae7993', good ? '#986153' : '#705ca0'),
      'M237 174 Q276 160 294 119 Q325 169 362 179 L370 191 Q390 171 393 204 Q391 221 370 227 Q365 264 339 288 Q309 305 278 284 Q250 259 247 233 L230 230 Q225 228 230 217 L241 196 Z');
    shape('#342c28', 'M241 191 Q256 180 284 190 Q266 188 251 195 Z');
    shape('#4d362e', 'M244 204 Q258 195 278 204 Q262 212 244 204 Z');
    oval('#211e1d', 252, 204, 4, 4);
    oval('#e5c9a0', 251, 203, 1, 1);
    shape('#b57462', 'M241 238 Q259 231 270 240 Q254 247 243 243 Z');
    shape('#884e48', 'M241 239 Q258 236 270 240 Q251 242 241 239 Z');
    shape('#8d5146', 'M370 219 Q368 202 383 198 Q380 204 377 206 L378 214 Z');
    shape('#edbb8b67', 'M255 219 Q273 211 296 220 Q281 230 260 227 Z');
    shape('#65625168', 'M216 164 Q244 106 303 100 Q279 118 271 139 Q240 153 216 164 Z');
    if (!good) {
      rect('#64f5ff', 511, 292, 89, 13);
      rect('#d380ff', 0, 325, 133, 13);
      oval('#ffbd42', 155, 77, 23, 23);
      shape('#bdaddaaa', 'M390 223 Q413 184 401 146 Q417 176 411 217 L393 250 Z');
    }
  }

  function nightShop() {
    rect(gradient(50, 40, 590, 420, '#233b36', '#142825', '#101c20'), 0, 0, 600, 450);
    shape('#30433a', 'M0 68 L346 120 V335 L0 366 Z');
    shape('#1d302b', 'M346 120 L600 89 V358 L346 335 Z');
    shape(gradient(0, 343, 0, 450, '#3a4943', '#111f20'), 'M0 366 L346 331 L600 358 V450 H0 Z');
    shape('#161f1e', 'M0 140 L346 174 V193 L0 161 Z');
    rect(glow(231, 253, 155, good ? '#f6a94776' : '#f25b5a98'), 0, 0, 600, 450);
    shape(gradient(120, 205, 320, 338, '#937045', '#d69b58', '#855232'),
      'M123 194 L307 208 V332 L123 349 Z');
    shape('#38312a', 'M136 202 L151 203 V346 L136 347 Z M227 209 L238 210 V338 L227 339 Z M298 213 L307 214 V332 L298 333 Z');
    shape('#312c24', 'M122 280 L309 278 V286 L122 292 Z');
    shape('#654630', 'M151 303 L227 298 V337 L151 344 Z');
    shape('#eac279', 'M159 258 L214 258 L209 269 H164 Z');
    shape('#352a25', 'M256 265 Q250 258 251 250 Q252 236 264 237 Q278 239 276 252 Q274 259 271 262 Q288 269 287 298 L282 326 H250 L245 286 Q245 272 256 265 Z');
    oval('#ffde9b', 195, 235, 12, 4);
    oval('#f8bd75', 276, 233, 11, 4);
    shape(gradient(90, 354, 280, 446, '#dda55957', '#c0834f16'), 'M126 354 L306 337 L412 408 L23 440 Z');
    for (let row = 0; row < 9; row++) {
      const y = 358 + row * 10;
      rect(row % 2 ? '#db9a4c33' : '#63746439', 128 - row * 8, y, 135 + row * 15, 2);
    }
    if (!good) {
      for (const [x, y, width, height, color] of [
        [18, 102, 85, 34, '#fb6ab7'], [151, 139, 130, 23, '#78faff'],
        [370, 143, 57, 125, '#e592ff'], [460, 123, 108, 31, '#ff848e'],
        [449, 223, 120, 65, '#73dfff'], [24, 231, 67, 94, '#58f4ea'],
      ]) {
        rect(glow(x + width / 2, y + height / 2, 86, color + '77'), 0, 0, 600, 450);
        rect(color, x, y, width, height);
        rect('#253149', x + 5, y + 5, width - 10, height - 10);
        rect(color, x + 13, y + height / 2, width - 26, 4);
        rect(color + '50', x + 10, 371 + y % 31, width, 5);
      }
    }
  }

  ({ barragan: courtyard, stilllife: stillLife, portrait, nocturne: nightShop })[theme]();
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let seed = 2026;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const grain = ((seed >>> 24) / 255 - 0.5) * (good ? 20 : 5);
    for (let channel = 0; channel < 3; channel++) image.data[i + channel] += grain;
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.9);
}

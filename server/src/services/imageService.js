'use strict';

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const { PROCESSED_DIR, generateFilename, registerFile } = require('./storageService');

// Configure safe thread concurrency for Sharp
sharp.concurrency(Math.max(1, Math.min(4, require('os').cpus().length)));

// Maximum allowed input pixel count (100 Megapixels max) to block pixel-flood decompression bombs
const MAX_INPUT_PIXELS = 100 * 1000 * 1000;

const { sanitizeSvg } = require('../utils/svgSanitizer');

/**
 * Helper to get a Sharp instance from either a file path or buffer with pixel bounds protection
 */
function getSharp(input, options = {}) {
  // If input is an SVG buffer or file path, sanitize before parsing if requested or if buffer
  let processedInput = input;
  if (Buffer.isBuffer(input)) {
    const header = input.slice(0, 100).toString('utf8').trim().toLowerCase();
    if (header.includes('<svg') || header.includes('<?xml')) {
      try {
        const cleanSvg = sanitizeSvg(input);
        processedInput = Buffer.from(cleanSvg, 'utf8');
      } catch (_) {}
    }
  } else if (typeof input === 'string' && /\.svg$/i.test(input)) {
    // SQA FIX (BUG-06, Medium): the sanitizer above only ran for Buffer
    // inputs, but every processController caller passes a file PATH — so
    // uploaded SVGs bypassed sanitization entirely. Sanitize file-path
    // SVGs too before Sharp parses them.
    try {
      const rawSvg = fs.readFileSync(input, 'utf8');
      if (rawSvg.toLowerCase().includes('<svg')) {
        processedInput = Buffer.from(sanitizeSvg(rawSvg), 'utf8');
      }
    } catch (_) {
      // Fall back to the original path if sanitization fails.
    }
  }

  const mergedOptions = {
    limitInputPixels: MAX_INPUT_PIXELS,
    ...options,
  };
  return sharp(processedInput, mergedOptions);
}

/**
 * 1. Crop Image
 */
async function cropImage(input, { left, top, width, height }) {
  const instance = getSharp(input);
  const meta = await instance.metadata();

  const extractLeft = Math.max(0, Math.min(Math.round(Number(left) || 0), meta.width - 1));
  const extractTop = Math.max(0, Math.min(Math.round(Number(top) || 0), meta.height - 1));
  const extractWidth = Math.min(Math.max(1, Math.round(Number(width) || meta.width)), meta.width - extractLeft);
  const extractHeight = Math.min(Math.max(1, Math.round(Number(height) || meta.height)), meta.height - extractTop);

  return instance.extract({
    left: extractLeft,
    top: extractTop,
    width: extractWidth,
    height: extractHeight,
  }).toBuffer();
}

/**
 * 2. Resize Image
 */
async function resizeImage(input, { width, height, fit = 'inside', withoutEnlargement = false }) {
  const parsedW = width ? parseInt(width, 10) : null;
  const parsedH = height ? parseInt(height, 10) : null;

  const validFits = ['cover', 'contain', 'fill', 'inside', 'outside'];
  const actualFit = validFits.includes(fit) ? fit : 'inside';

  return getSharp(input)
    .resize({
      width: parsedW || undefined,
      height: parsedH || undefined,
      fit: actualFit,
      withoutEnlargement: Boolean(withoutEnlargement),
    })
    .toBuffer();
}

/**
 * 3. Rotate & Flip
 */
async function rotateFlip(input, { angle = 0, flipH = false, flipV = false }) {
  let instance = getSharp(input);

  const numAngle = parseInt(angle, 10) || 0;
  if (numAngle !== 0) {
    instance = instance.rotate(numAngle);
  }

  if (flipV) {
    instance = instance.flip(); // vertical
  }
  if (flipH) {
    instance = instance.flop(); // horizontal
  }

  return instance.toBuffer();
}

/**
 * 4. Add Watermark (Text SVG overlay)
 */
async function addWatermark(input, { text = 'Filovra', fontSize = 36, color = '#ffffff', opacity = 0.5, gravity = 'southeast' }) {
  const instance = getSharp(input);
  const meta = await instance.metadata();

  const safeText = String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const size = Math.max(12, Math.min(144, parseInt(fontSize, 10) || 36));
  const op = Math.max(0.1, Math.min(1.0, parseFloat(opacity) || 0.5));

  const w = meta.width;
  const h = meta.height;
  const maxFont = Math.max(10, Math.floor(Math.min(w, h) / 3));
  const finalSize = Math.max(8, Math.min(maxFont, size));

  const svgWatermark = Buffer.from(`
    <svg width="${w}" height="${h}">
      <text x="50%" y="50%" 
        font-family="sans-serif" 
        font-size="${finalSize}" 
        font-weight="bold" 
        fill="${color}" 
        fill-opacity="${op}" 
        text-anchor="middle" 
        dominant-baseline="middle"
        transform="rotate(-25 ${w / 2} ${h / 2})">
        ${safeText}
      </text>
    </svg>
  `);

  return instance.composite([
    {
      input: svgWatermark,
      gravity: sharp.gravity[gravity] || sharp.gravity.center,
    },
  ]).toBuffer();
}

/**
 * 5. Format Conversion & Compression
 */
async function convertAndCompress(input, { format = 'webp', quality = 85, lossless = false }) {
  const instance = getSharp(input);
  const q = Math.max(1, Math.min(100, parseInt(quality, 10) || 85));

  const target = String(format).toLowerCase().replace('.', '');

  switch (target) {
    case 'jpg':
    case 'jpeg':
      return instance.jpeg({ quality: q, mozjpeg: true }).toBuffer();
    case 'png':
      return instance.png({ quality: q, compressionLevel: 8 }).toBuffer();
    case 'webp':
      return instance.webp({ quality: q, lossless: Boolean(lossless) }).toBuffer();
    case 'avif':
      return instance.avif({ quality: q, lossless: Boolean(lossless) }).toBuffer();
    case 'tiff':
      return instance.tiff({ quality: q }).toBuffer();
    case 'gif':
      return instance.gif().toBuffer();
    default:
      return instance.toFormat(target, { quality: q }).toBuffer();
  }
}

/**
 * 6. Apply Effects & Adjustments
 */
async function applyEffects(input, {
  grayscale = false,
  blur = 0,
  sharpen = 0,
  brightness = 1.0,
  contrast = 1.0,
  saturation = 1.0,
  borderRadius = 0,
  borderColor = null,
  borderWidth = 0,
}) {
  let instance = getSharp(input);

  if (grayscale) {
    instance = instance.grayscale();
  }

  const blurVal = parseFloat(blur);
  if (blurVal > 0.3) {
    instance = instance.blur(Math.min(blurVal, 20));
  }

  const sharpenVal = parseFloat(sharpen);
  if (sharpenVal > 0.3) {
    instance = instance.sharpen(Math.min(sharpenVal, 10));
  }

  const b = parseFloat(brightness) || 1.0;
  const s = parseFloat(saturation) || 1.0;
  if (b !== 1.0 || s !== 1.0) {
    instance = instance.modulate({
      brightness: Math.max(0.1, Math.min(3.0, b)),
      saturation: Math.max(0.0, Math.min(3.0, s)),
    });
  }

  const c = parseFloat(contrast) || 1.0;
  if (c !== 1.0) {
    const clampedC = Math.max(0.2, Math.min(3.0, c));
    instance = instance.linear(clampedC, -(128 * clampedC) + 128);
  }

  // Border
  const bWidth = parseInt(borderWidth, 10) || 0;
  if (bWidth > 0 && borderColor) {
    instance = instance.extend({
      top: bWidth,
      bottom: bWidth,
      left: bWidth,
      right: bWidth,
      background: borderColor,
    });
  }

  // Rounded Corners (if requested)
  const radius = parseInt(borderRadius, 10) || 0;
  if (radius > 0) {
    const meta = await instance.metadata();
    const w = meta.width;
    const h = meta.height;
    const r = Math.min(radius, Math.floor(Math.min(w, h) / 2));

    const maskSvg = Buffer.from(`
      <svg width="${w}" height="${h}">
        <rect x="0" y="0" width="${w}" height="${h}" rx="${r}" ry="${r}" fill="#fff"/>
      </svg>
    `);

    instance = sharp(await instance.png().toBuffer()).composite([
      { input: maskSvg, blend: 'dest-in' },
    ]);
  }

  return instance.toBuffer();
}

/**
 * 7. Change Background Color
 */
async function changeBackground(input, { color = '#ffffff' }) {
  const instance = getSharp(input);
  const meta = await instance.metadata();

  const background = sharp({
    create: {
      width: meta.width,
      height: meta.height,
      channels: 4,
      background: color,
    },
  });

  const inputBuffer = await instance.png().toBuffer();

  return background
    .composite([{ input: inputBuffer, blend: 'over' }])
    .png()
    .toBuffer();
}

/**
 * 7b. Remove Background (Automatic Edge-Preserving Alpha Extraction)
 */
async function removeBackground(input, { tolerance = 30, targetColor = null } = {}) {
  const instance = getSharp(input);
  const { data, info } = await instance
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  let bgR = 255, bgG = 255, bgB = 255;

  if (targetColor && targetColor.startsWith('#')) {
    const hex = targetColor.replace('#', '');
    bgR = parseInt(hex.substring(0, 2), 16) || 255;
    bgG = parseInt(hex.substring(2, 4), 16) || 255;
    bgB = parseInt(hex.substring(4, 6), 16) || 255;
  } else {
    // Auto-sample border pixels along top, bottom, left, right edges to determine dominant background tone
    let rSum = 0, gSum = 0, bSum = 0, count = 0;
    const step = Math.max(1, Math.floor(Math.min(width, height) / 25));
    for (let x = 0; x < width; x += step) {
      const topIdx = x * channels;
      const botIdx = ((height - 1) * width + x) * channels;
      rSum += (data[topIdx] || 0) + (data[botIdx] || 0);
      gSum += (data[topIdx + 1] || 0) + (data[botIdx + 1] || 0);
      bSum += (data[topIdx + 2] || 0) + (data[botIdx + 2] || 0);
      count += 2;
    }
    for (let y = 0; y < height; y += step) {
      const leftIdx = (y * width) * channels;
      const rightIdx = (y * width + (width - 1)) * channels;
      rSum += (data[leftIdx] || 0) + (data[rightIdx] || 0);
      gSum += (data[leftIdx + 1] || 0) + (data[rightIdx + 1] || 0);
      bSum += (data[leftIdx + 2] || 0) + (data[rightIdx + 2] || 0);
      count += 2;
    }
    bgR = count > 0 ? Math.round(rSum / count) : 255;
    bgG = count > 0 ? Math.round(gSum / count) : 255;
    bgB = count > 0 ? Math.round(bSum / count) : 255;
  }

  const numTol = Math.max(5, Math.min(100, Number(tolerance) || 30));
  const tolSq = numTol * numTol * 3;

  // Connected-component Flood-Fill from image boundaries
  // This guarantees interior subject pixels (hair, eyes, beard, clothes) are NEVER punctured
  const totalPixels = width * height;
  const isBg = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  function tryEnqueue(x, y) {
    const pIdx = y * width + x;
    if (isBg[pIdx] === 0) {
      const dIdx = pIdx * channels;
      const r = data[dIdx];
      const g = data[dIdx + 1];
      const b = data[dIdx + 2];
      const distSq = (r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2;
      if (distSq <= tolSq) {
        isBg[pIdx] = 1;
        queue[tail++] = pIdx;
      }
    }
  }

  // Enqueue outer border pixels
  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  // Breadth-First Flood Fill outwards from the borders
  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % width;
    const cy = Math.floor(curr / width);

    if (cx > 0) tryEnqueue(cx - 1, cy);
    if (cx < width - 1) tryEnqueue(cx + 1, cy);
    if (cy > 0) tryEnqueue(cx, cy - 1);
    if (cy < height - 1) tryEnqueue(cx, cy + 1);
  }

  // Apply transparency only to connected exterior background pixels
  for (let i = 0; i < totalPixels; i++) {
    if (isBg[i] === 1) {
      data[i * channels + 3] = 0; // Transparent
    }
  }

  return sharp(data, {
    raw: {
      width,
      height,
      channels,
    },
  })
    .png()
    .toBuffer();
}

/**
 * 8. Image Metadata & Analysis
 */
async function getImageMetadata(input) {
  const instance = getSharp(input);
  const meta = await instance.metadata();
  const stats = await instance.stats();

  // Aspect ratio calculation
  function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
  }
  const divisor = gcd(meta.width, meta.height);
  const aspectWidth = meta.width / divisor;
  const aspectHeight = meta.height / divisor;
  const standardAspect = (meta.width / meta.height).toFixed(2);

  // Dominant color palette extraction from channels
  const dominantColors = stats.channels.map((ch, idx) => {
    return Math.round(ch.mean);
  });

  const dominantHex = `#${dominantColors
    .slice(0, 3)
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('')}`;

  // Estimate color palette by resizing to 4x4 and taking sample colors
  const { data, info } = await getSharp(input)
    .resize(4, 4, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const palette = [];
  const channels = info.channels;
  for (let i = 0; i < data.length; i += channels * 2) {
    const r = data[i].toString(16).padStart(2, '0');
    const g = data[i + 1].toString(16).padStart(2, '0');
    const b = data[i + 2].toString(16).padStart(2, '0');
    const hex = `#${r}${g}${b}`;
    if (!palette.includes(hex) && palette.length < 6) {
      palette.push(hex);
    }
  }

  return {
    format: meta.format,
    width: meta.width,
    height: meta.height,
    aspectRatio: `${aspectWidth}:${aspectHeight}`,
    decimalAspectRatio: standardAspect,
    space: meta.space,
    channels: meta.channels,
    depth: meta.depth,
    density: meta.density || 72,
    hasAlpha: meta.hasAlpha,
    isOpaque: stats.isOpaque,
    dominantColor: dominantHex,
    palette,
    fileSizeEstimate: meta.size || null,
  };
}

/**
 * 9. Bulk Compress multiple files into a zip
 */
async function bulkCompress(files, { quality = 80, format = 'webp' }) {
  const outFilename = generateFilename('.zip');
  const outPath = path.join(PROCESSED_DIR, outFilename);
  const outputStream = fs.createWriteStream(outPath);
  const archive = archiver('zip', { zlib: { level: 9 } });

  const streamPromise = new Promise((resolve, reject) => {
    outputStream.on('close', resolve);
    archive.on('error', reject);
  });

  archive.pipe(outputStream);

  const targetExt = format ? `.${format.replace('.', '')}` : '.webp';

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const compressedBuffer = await convertAndCompress(file.path, { quality, format });
    const baseName = path.parse(file.originalname).name;
    archive.append(compressedBuffer, { name: `${baseName}_compressed${targetExt}` });
  }

  await archive.finalize();
  await streamPromise;

  return registerFile({
    filename: outFilename,
    originalName: 'Filovra_bulk_compressed.zip',
    mimeType: 'application/zip',
  });
}

/**
 * 10. Circle Crop
 */
async function circleCrop(input) {
  const meta = await getSharp(input).metadata();
  const size = Math.min(meta.width, meta.height);
  const radius = Math.floor(size / 2);
  const circleSvg = Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${radius}" cy="${radius}" r="${radius}" fill="#000"/></svg>`
  );
  return getSharp(input)
    .extract({
      left: Math.floor((meta.width - size) / 2),
      top: Math.floor((meta.height - size) / 2),
      width: size,
      height: size,
    })
    .composite([{ input: circleSvg, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

/**
 * 11. Round Corners
 */
async function roundCorners(input, { radius = 30 } = {}) {
  const meta = await getSharp(input).metadata();
  const r = Math.min(parseInt(radius, 10) || 30, Math.floor(meta.width / 2), Math.floor(meta.height / 2));
  const rectSvg = Buffer.from(
    `<svg width="${meta.width}" height="${meta.height}"><rect x="0" y="0" width="${meta.width}" height="${meta.height}" rx="${r}" ry="${r}" fill="#000"/></svg>`
  );
  return getSharp(input)
    .composite([{ input: rectSvg, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

/**
 * 12. Square Crop
 */
async function squareCrop(input) {
  const meta = await getSharp(input).metadata();
  const size = Math.min(meta.width, meta.height);
  return getSharp(input)
    .extract({
      left: Math.floor((meta.width - size) / 2),
      top: Math.floor((meta.height - size) / 2),
      width: size,
      height: size,
    })
    .toBuffer();
}

/**
 * 13. Add Name & Date to Photo
 */
async function addNameDateToPhoto(input, { name = '', date = '' } = {}) {
  const meta = await getSharp(input).metadata();
  const bannerHeight = Math.max(40, Math.floor(meta.height * 0.12));
  const fontSize = Math.max(14, Math.floor(bannerHeight * 0.35));
  const bannerY = meta.height - bannerHeight;
  const safeName = String(name || 'NAME').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeDate = String(date || new Date().toISOString().slice(0, 10)).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svgOverlay = Buffer.from(
    `<svg width="${meta.width}" height="${meta.height}">
      <rect x="0" y="${bannerY}" width="${meta.width}" height="${bannerHeight}" fill="white" opacity="0.95"/>
      <text x="${meta.width / 2}" y="${bannerY + fontSize + 2}" font-family="sans-serif" font-size="${fontSize}px" font-weight="bold" fill="black" text-anchor="middle">${safeName}</text>
      <text x="${meta.width / 2}" y="${bannerY + bannerHeight - 6}" font-family="sans-serif" font-size="${Math.floor(fontSize * 0.85)}px" fill="#333333" text-anchor="middle">DOB/DOA: ${safeDate}</text>
    </svg>`
  );
  return getSharp(input).composite([{ input: svgOverlay, blend: 'over' }]).jpeg({ quality: 95 }).toBuffer();
}

/**
 * 14. Clean / Remove Metadata
 */
async function removeMetadata(input, { format = 'jpeg' } = {}) {
  const targetFmt = format === 'png' ? 'png' : 'jpeg';
  return getSharp(input).withMetadata(false).toFormat(targetFmt, { quality: 90 }).toBuffer();
}

/**
 * 15. Unblur Image — edge-enhancing sharpening to recover perceived detail
 * from soft / slightly out-of-focus photos. (True motion-deblur needs an ML
 * model; this is honest deconvolution-style sharpening, not AI reconstruction.)
 */
async function unblurImage(input, { strength = 3 } = {}) {
  const s = Math.max(0.5, Math.min(10, parseFloat(strength) || 3));
  return getSharp(input)
    .sharpen({ sigma: s, m1: 1.0, m2: 2.5, x1: 2, y2: 10, y3: 20 })
    .toBuffer();
}

/**
 * 16. Beautify Image — one-click enhancement: gentle brightness / saturation
 * lift, contrast curve, mild smoothing and a finishing sharpen.
 */
async function beautifyImage(input, { brightness = 1.06, saturation = 1.18, contrast = 1.08, smoothness = 0 } = {}) {
  let instance = getSharp(input);

  const smooth = parseFloat(smoothness) || 0;
  if (smooth > 0.3) {
    instance = instance.blur(Math.min(smooth, 3));
  }

  const b = Math.max(0.5, Math.min(1.6, parseFloat(brightness) || 1.06));
  const s = Math.max(0.5, Math.min(2.0, parseFloat(saturation) || 1.18));
  instance = instance.modulate({ brightness: b, saturation: s });

  const c = Math.max(0.5, Math.min(1.6, parseFloat(contrast) || 1.08));
  if (c !== 1.0) {
    instance = instance.linear(c, -(128 * c) + 128);
  }

  return instance.sharpen({ sigma: 0.8 }).toBuffer();
}

/**
 * 17. Increase Resolution — high-quality Lanczos3 upscale with a light
 * finishing sharpen. (Classic resampling, not ML super-resolution.)
 */
async function increaseResolution(input, { scale = 2 } = {}) {
  const meta = await getSharp(input).metadata();
  if (!meta.width || !meta.height) {
    throw new Error('Could not read image dimensions for upscaling.');
  }

  const factor = Math.max(1.25, Math.min(4, parseFloat(scale) || 2));
  let targetW = Math.round(meta.width * factor);
  let targetH = Math.round(meta.height * factor);

  // Keep the output inside the same 100 MP safety bound used for inputs.
  if (targetW * targetH > MAX_INPUT_PIXELS) {
    const cap = Math.sqrt(MAX_INPUT_PIXELS / (meta.width * meta.height));
    targetW = Math.round(meta.width * cap);
    targetH = Math.round(meta.height * cap);
  }

  return getSharp(input)
    .resize({ width: targetW, height: targetH, kernel: 'lanczos3' })
    .sharpen({ sigma: 0.7 })
    .png()
    .toBuffer();
}

/**
 * 18. Blur Background — segment the subject with the border flood-fill
 * background extractor, blur the original frame, and composite the sharp
 * subject back on top (portrait / bokeh effect). Works best when the
 * background is reasonably uniform, like the remove-background tool.
 */
async function blurBackground(input, { blurRadius = 12, tolerance = 30 } = {}) {
  const radius = Math.max(1, Math.min(40, parseFloat(blurRadius) || 12));

  const cutout = await removeBackground(input, { tolerance });
  const blurredBase = await getSharp(input).blur(radius).png().toBuffer();

  return sharp(blurredBase)
    .composite([{ input: cutout, blend: 'over' }])
    .png()
    .toBuffer();
}

/**
 * 19. Inpaint Region — fill a rectangular region by diffusion from the
 * surrounding pixels (layer-by-layer neighbour averaging, then smoothing
 * passes). Genuine classic inpainting: works well for watermarks, logos
 * and small objects over textured or gradient backgrounds. The region is
 * specified in percent of the image dimensions (x/y from the top-left).
 */
async function inpaintRegion(input, { x = 40, y = 40, width = 20, height = 20 } = {}) {
  const { data, info } = await getSharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const C = info.channels;

  const clampPct = (v, dflt) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : dflt;
  };
  const rx = Math.floor((clampPct(x, 40) / 100) * W);
  const ry = Math.floor((clampPct(y, 40) / 100) * H);
  const rw = Math.max(1, Math.min(W - rx, Math.round((clampPct(width, 20) / 100) * W)));
  const rh = Math.max(1, Math.min(H - ry, Math.round((clampPct(height, 20) / 100) * H)));

  if (rw <= 0 || rh <= 0 || rx >= W || ry >= H) {
    throw new Error('Please provide a valid region inside the image to erase.');
  }

  const total = W * H;
  const known = new Uint8Array(total).fill(1);
  for (let yy = ry; yy < ry + rh; yy++) {
    for (let xx = rx; xx < rx + rw; xx++) {
      known[yy * W + xx] = 0;
    }
  }

  // Diffusion fill: repeatedly fill unknown pixels that touch known pixels
  // with the average of their known neighbours (expands inward layer by layer).
  let remaining = rw * rh;
  let guard = 0;
  const maxPasses = Math.max(rw, rh) + 10;
  while (remaining > 0 && guard < maxPasses) {
    guard++;
    const filledThisPass = [];
    for (let yy = ry; yy < ry + rh; yy++) {
      for (let xx = rx; xx < rx + rw; xx++) {
        const idx = yy * W + xx;
        if (known[idx]) continue;
        let rSum = 0, gSum = 0, bSum = 0, count = 0;
        const neighbours = [
          [xx - 1, yy], [xx + 1, yy], [xx, yy - 1], [xx, yy + 1],
        ];
        for (const [nx, ny] of neighbours) {
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const nIdx = ny * W + nx;
          if (!known[nIdx]) continue;
          const d = nIdx * C;
          rSum += data[d]; gSum += data[d + 1]; bSum += data[d + 2];
          count++;
        }
        if (count > 0) {
          const d = idx * C;
          data[d] = Math.round(rSum / count);
          data[d + 1] = Math.round(gSum / count);
          data[d + 2] = Math.round(bSum / count);
          data[d + 3] = 255;
          filledThisPass.push(idx);
        }
      }
    }
    if (filledThisPass.length === 0) break;
    for (const idx of filledThisPass) known[idx] = 1;
    remaining -= filledThisPass.length;
  }

  // Smoothing passes over the filled region to blend seams
  for (let pass = 0; pass < 3; pass++) {
    const copy = Buffer.from(data);
    for (let yy = ry; yy < ry + rh; yy++) {
      for (let xx = rx; xx < rx + rw; xx++) {
        let rSum = 0, gSum = 0, bSum = 0, count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = xx + dx, ny = yy + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const d = (ny * W + nx) * C;
            rSum += copy[d]; gSum += copy[d + 1]; bSum += copy[d + 2];
            count++;
          }
        }
        const d = (yy * W + xx) * C;
        data[d] = Math.round(rSum / count);
        data[d + 1] = Math.round(gSum / count);
        data[d + 2] = Math.round(bSum / count);
      }
    }
  }

  return sharp(data, { raw: { width: W, height: H, channels: C } })
    .png()
    .toBuffer();
}

/**
 * 20. Old Photo Enhancer — filter-based restoration: white-balance (channel
 * mean equalisation to remove age yellowing), contrast normalisation,
 * median denoise, and a finishing sharpen. (Not ML restoration.)
 */
async function enhanceOldPhoto(input, { strength = 1 } = {}) {
  const s = Math.max(0.5, Math.min(2, parseFloat(strength) || 1));

  // White balance: scale each channel so its mean matches the overall mean
  const stats = await getSharp(input).stats();
  const means = stats.channels.slice(0, 3).map((ch) => ch.mean || 128);
  const avgMean = (means[0] + means[1] + means[2]) / 3;
  const gains = means.map((m) => {
    const g = m > 0 ? avgMean / m : 1;
    // blend toward the full correction by strength
    return 1 + (g - 1) * Math.min(1, s);
  });

  return getSharp(input)
    .median(3)
    .linear(gains, [0, 0, 0])
    .normalize()
    .sharpen({ sigma: 1.2 })
    .toBuffer();
}

module.exports = {
  cropImage,
  resizeImage,
  rotateFlip,
  addWatermark,
  convertAndCompress,
  applyEffects,
  changeBackground,
  removeBackground,
  getImageMetadata,
  bulkCompress,
  circleCrop,
  roundCorners,
  squareCrop,
  addNameDateToPhoto,
  removeMetadata,
  unblurImage,
  beautifyImage,
  increaseResolution,
  blurBackground,
  inpaintRegion,
  enhanceOldPhoto,
};

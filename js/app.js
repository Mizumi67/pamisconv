'use strict';

function acceptPrivacy() {
  try { localStorage.setItem('pamisconv_consent', '1'); } catch(e) {}
  const overlay = document.getElementById('consent-overlay');
  if (overlay) {
    overlay.style.animation = 'fadeOut .3s ease forwards';
    setTimeout(() => overlay.classList.add('hidden'), 320);
  }
}

const fadeOutStyle = document.createElement('style');
fadeOutStyle.textContent = '@keyframes fadeOut { from{opacity:1} to{opacity:0} }';
document.head.appendChild(fadeOutStyle);

(function checkConsent() {
  try {
    if (localStorage.getItem('pamisconv_consent') === '1') {
      const overlay = document.getElementById('consent-overlay');
      if (overlay) overlay.classList.add('hidden');
    }
  } catch(e) {}
})();

let currentPage = 'home';

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('page-active'));
  const target = document.getElementById('page-' + pageId);
  if (target) { target.classList.add('page-active'); currentPage = pageId; }
  document.querySelectorAll('[data-page]').forEach(a => {
    a.classList.toggle('nav-active', a.dataset.page === pageId);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (pageId === 'home')      renderConverter('home-converter');
  if (pageId === 'converter') renderConverter('page-converter-area');
}

const hamburger = document.getElementById('hamburger');
const mobileNav = document.getElementById('mobile-nav');
if (hamburger && mobileNav) {
  hamburger.addEventListener('click', () => {
    const open = mobileNav.style.display === 'flex';
    mobileNav.style.display = open ? 'none' : 'flex';
    hamburger.classList.toggle('open', !open);
  });
}

function mobileClose() {
  if (mobileNav) mobileNav.style.display = 'none';
  if (hamburger) hamburger.classList.remove('open');
}

window.addEventListener('scroll', () => {
  const nb = document.getElementById('navbar');
  if (nb) nb.classList.toggle('scrolled', window.scrollY > 20);
});

let files = [];
let nextId = 0;
let targetFormat = 'webp';
let quality = 0.88;

const SUPPORTED_IMAGE_TYPES = [
  'image/png','image/jpeg','image/webp','image/gif','image/bmp',
  'image/tiff','image/x-tiff','image/svg+xml',
  'image/ico','image/x-icon','image/vnd.microsoft.icon',
  'image/avif','image/heic','image/heif',
  'image/x-canon-cr2','image/x-nikon-nef','image/x-sony-arw',
  'image/x-adobe-dng','image/x-raw'
];
const SUPPORTED_IMAGE_EXT  = [
  'png','jpg','jpeg','webp','gif','bmp','tiff','tif','svg','ico',
  'avif','heic','heif',
  'cr2','nef','arw','dng','orf','rw2','pef','srw','raf','raw'
];
const SUPPORTED_VIDEO_TYPES = ['video/mp4','video/webm','video/quicktime','video/x-msvideo','video/x-matroska','video/ogg'];
const SUPPORTED_VIDEO_EXT   = ['mp4','webm','mov','avi','mkv','ogv'];

function renderConverter(containerId) {
  const container = document.getElementById(containerId);
  if (!container || container._mounted) return;
  container._mounted = true;

  container.innerHTML = `
    <div class="dropzone" id="dz-${containerId}">
      <input type="file" id="fi-${containerId}" multiple
        accept="image/*,.heic,.heif,.avif,.cr2,.nef,.arw,.dng,.orf,.rw2,.pef,.srw,.raf,.raw,video/mp4,video/webm,video/quicktime,video/x-msvideo,.mkv" />
      <div class="drop-icon-wrap">🖼️</div>
      <h3 class="drop-title">Drop images or video files here</h3>
      <p class="drop-sub">or <span class="drop-browse">browse files</span> from your device</p>
      <p class="drop-formats">PNG · JPG · WEBP · GIF · BMP · TIFF · ICO · SVG · AVIF · HEIC · HEIF · RAW &nbsp;|&nbsp; Video→GIF: MP4 · WEBM · MOV</p>
    </div>

    <div class="controls-bar" id="cb-${containerId}" style="display:none;">
      <div class="ctrl-group">
        <label>Convert to</label>
        <select class="format-select" id="fmt-${containerId}">
          <option value="webp">WEBP</option>
          <option value="png">PNG</option>
          <option value="jpeg">JPG / JPEG</option>
          <option value="avif">AVIF</option>
          <option value="gif">GIF</option>
          <option value="bmp">BMP</option>
          <option value="tiff">TIFF</option>
          <option value="ico">ICO</option>
        </select>
      </div>
      <div class="ctrl-group" id="qw-${containerId}">
        <label>Quality</label>
        <input type="range" class="quality-slider" id="qs-${containerId}" min="10" max="100" value="88" />
        <span class="quality-val" id="qv-${containerId}">88%</span>
      </div>
      <button class="btn-primary" id="btn-conv-${containerId}">⚡ Convert All</button>
      <button class="btn-secondary" id="btn-clear-${containerId}">✕ Clear All</button>
    </div>

    <div class="files-grid" id="fg-${containerId}"></div>
  `;

  const dz   = document.getElementById(`dz-${containerId}`);
  const fi   = document.getElementById(`fi-${containerId}`);
  const fmt  = document.getElementById(`fmt-${containerId}`);
  const qs   = document.getElementById(`qs-${containerId}`);
  const qv   = document.getElementById(`qv-${containerId}`);
  const btnC = document.getElementById(`btn-conv-${containerId}`);
  const btnX = document.getElementById(`btn-clear-${containerId}`);
  const cb   = document.getElementById(`cb-${containerId}`);
  const qw   = document.getElementById(`qw-${containerId}`);

  dz.addEventListener('dragover',  e => { e.preventDefault(); dz.classList.add('dragging'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragging'));
  dz.addEventListener('drop', e => {
    e.preventDefault(); dz.classList.remove('dragging');
    handleFiles(Array.from(e.dataTransfer.files), containerId);
  });

  fi.addEventListener('change', () => {
    handleFiles(Array.from(fi.files), containerId);
    fi.value = '';
  });

  fmt.addEventListener('change', () => {
    targetFormat = fmt.value;
    qw.style.display = ['png','gif','bmp','tiff','ico'].includes(targetFormat) ? 'none' : 'flex';
  });

  qs.addEventListener('input', () => {
    quality = qs.value / 100;
    qv.textContent = qs.value + '%';
  });

  btnC.addEventListener('click', () => convertAll(containerId));

  btnX.addEventListener('click', () => {
    files.filter(f => f.cid === containerId).forEach(f => {
      if (f.url) URL.revokeObjectURL(f.url);
      if (f.resultUrl && f.resultUrl !== f.url) URL.revokeObjectURL(f.resultUrl);
    });
    files = files.filter(f => f.cid !== containerId);
    document.getElementById(`fg-${containerId}`).innerHTML = '';
    cb.style.display = 'none';
  });
}

function handleFiles(rawFiles, cid) {
  rawFiles.forEach(f => {
    const ext     = f.name.split('.').pop().toLowerCase();
    const isVideo = SUPPORTED_VIDEO_TYPES.includes(f.type) || SUPPORTED_VIDEO_EXT.includes(ext);
    const isImage = SUPPORTED_IMAGE_TYPES.includes(f.type) || SUPPORTED_IMAGE_EXT.includes(ext);
    if (!isVideo && !isImage) {
      showToast(`Unsupported file: ${f.name}`, 'error'); return;
    }
    if (isVideo) { openVideoPopup(f, cid); return; }
    const id  = nextId++;
    const url = URL.createObjectURL(f);
    const fo  = { id, file: f, name: f.name, size: f.size, url, status: 'idle', resultBlob: null, resultUrl: null, outputName: null, cid };
    files.push(fo);
    renderCard(fo);
    const cb = document.getElementById(`cb-${cid}`);
    if (cb) cb.style.display = 'flex';
  });
}

function renderCard(fo) {
  const fg = document.getElementById(`fg-${fo.cid}`);
  if (!fg) return;
  const isImg = SUPPORTED_IMAGE_TYPES.includes(fo.file.type) || SUPPORTED_IMAGE_EXT.includes(fo.name.split('.').pop().toLowerCase());
  const preview = isImg
    ? `<img class="card-preview" src="${fo.url}" alt="${fo.name}" loading="lazy" />`
    : `<div class="card-preview-placeholder">🎬</div>`;
  const card = document.createElement('div');
  card.className = 'file-card state-idle';
  card.id = `card-${fo.id}`;
  card.innerHTML = `
    ${preview}
    <div class="card-body">
      <div class="card-name" title="${fo.name}">${fo.name}</div>
      <div class="card-size">${formatSize(fo.size)}</div>
      <div class="card-progress"><div class="card-progress-bar" style="width:0%"></div></div>
      <span class="card-status status-idle">Idle</span>
      <div class="card-actions" id="ca-${fo.id}">
        <button class="btn-card btn-remove" onclick="removeFile(${fo.id},'${fo.cid}')">✕</button>
      </div>
    </div>`;
  fg.appendChild(card);
}

async function convertAll(cid) {
  const fmt = document.getElementById(`fmt-${cid}`);
  if (!fmt) return;
  targetFormat = fmt.value;
  const mimeMap = {
    webp:'image/webp', png:'image/png', jpeg:'image/jpeg',
    avif:'image/avif', gif:'image/gif', bmp:'image/bmp',
    tiff:'image/tiff', ico:'image/png'
  };
  const mime = mimeMap[targetFormat] || 'image/png';
  const extMap = { jpeg:'jpg', tiff:'tif', ico:'ico' };
  const outExt = extMap[targetFormat] || targetFormat;
  const pending = files.filter(f => f.status !== 'done' && f.cid === cid);
  for (const fo of pending) await convertFile(fo, mime, outExt);
}

async function convertFile(fileObj, mime, ext) {
  setStatus(fileObj.id, 'processing');
  setProgress(fileObj.id, 20);
  try {
    let blob;
    const fname = fileObj.name.toLowerCase();
    const ftype = fileObj.file.type;
    const isSvg  = ftype === 'image/svg+xml' || fname.endsWith('.svg');
    const isHeic = ftype === 'image/heic' || ftype === 'image/heif' ||
                   fname.endsWith('.heic') || fname.endsWith('.heif');
    const isRaw  = ['cr2','nef','arw','dng','orf','rw2','pef','srw','raf','raw']
                     .some(e => fname.endsWith('.'+e));

    let srcUrl = fileObj.url;

    if (isHeic) {
      if (typeof heic2any === 'undefined') throw new Error('HEIC decoder not loaded — check internet connection');
      const decoded = await heic2any({ blob: fileObj.file, toType: 'image/png' });
      const decodedBlob = Array.isArray(decoded) ? decoded[0] : decoded;
      srcUrl = URL.createObjectURL(decodedBlob);
    }

    if (isRaw) throw new Error('RAW files cannot be decoded in the browser. Convert to JPG/PNG first.');

    setProgress(fileObj.id, 45);

    if (isSvg) {
      blob = await svgToRaster(srcUrl, mime, quality);
    } else if (ext === 'ico') {
      blob = await toIco(srcUrl);
    } else {
      blob = await canvasConvert(srcUrl, mime, quality);
    }

    if (isHeic && srcUrl !== fileObj.url) URL.revokeObjectURL(srcUrl);

    setProgress(fileObj.id, 90);
    if (fileObj.resultUrl) URL.revokeObjectURL(fileObj.resultUrl);
    fileObj.resultBlob = blob;
    fileObj.resultUrl  = URL.createObjectURL(blob);
    fileObj.status     = 'done';
    fileObj.outputName = baseName(fileObj.name) + '.' + ext;
    setProgress(fileObj.id, 100);
    setStatus(fileObj.id, 'done');
    updateCardActions(fileObj);
  } catch (err) {
    console.error(err);
    fileObj.status = 'error';
    setStatus(fileObj.id, 'error', err.message || 'Conversion failed');
    showToast(`Error: ${fileObj.name} — ${err.message}`, 'error');
  }
}

const LOSSLESS_MIMES = new Set(['image/png','image/gif','image/bmp','image/tiff','image/x-tiff']);

function canvasConvert(src, mime, qual) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width  = img.naturalWidth  || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      if (['image/jpeg','image/bmp'].includes(mime)) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      const useQual = LOSSLESS_MIMES.has(mime) ? undefined : qual;
      if (mime === 'image/avif') {
        canvas.toBlob(b => {
          if (b && b.size > 0) { resolve(b); }
          else {
            canvas.toBlob(
              b2 => b2 ? resolve(b2) : reject(new Error('AVIF/WebP toBlob failed')),
              'image/webp', qual
            );
          }
        }, 'image/avif', useQual);
        return;
      }
      canvas.toBlob(
        b => b ? resolve(b) : reject(new Error(`toBlob failed for ${mime} — format unsupported by this browser`)),
        mime, useQual
      );
    };
    img.onerror = () => reject(new Error('Could not load image'));
    img.src = src;
  });
}

function svgToRaster(src, mime, qual) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width  = img.naturalWidth  || 800;
      canvas.height = img.naturalHeight || 600;
      const ctx = canvas.getContext('2d');
      if (mime === 'image/jpeg') { ctx.fillStyle = '#FFF'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(b => b ? resolve(b) : reject(new Error('SVG rasterization failed')), mime, qual);
    };
    img.onerror = () => reject(new Error('Could not load SVG'));
    img.src = src;
  });
}

async function toIco(src) {
  const img = await loadImage(src);
  const sizes = [256, 48, 32, 16];
  const pngs  = [];
  for (const sz of sizes) {
    const cvs = document.createElement('canvas');
    cvs.width = cvs.height = sz;
    const ctx = cvs.getContext('2d');
    ctx.clearRect(0, 0, sz, sz);
    ctx.drawImage(img, 0, 0, sz, sz);
    const blob = await new Promise(res => cvs.toBlob(res, 'image/png'));
    const ab   = await blob.arrayBuffer();
    pngs.push(new Uint8Array(ab));
  }
  const count    = sizes.length;
  const dirSize  = count * 16;
  const headerSz = 6;
  let dataOffset = headerSz + dirSize;
  const parts = [];
  parts.push(new Uint8Array([0,0, 1,0, count,0]));
  for (let i = 0; i < count; i++) {
    const sz = sizes[i];
    const pngLen = pngs[i].length;
    const dim = sz >= 256 ? 0 : sz;
    const dir = new Uint8Array(16);
    dir[0] = dim; dir[1] = dim;
    dir[2] = 0;   dir[3] = 0;
    dir[4] = 1;   dir[5] = 0;
    dir[6] = 32;  dir[7] = 0;
    dir[8]  = pngLen & 0xFF;
    dir[9]  = (pngLen >> 8)  & 0xFF;
    dir[10] = (pngLen >> 16) & 0xFF;
    dir[11] = (pngLen >> 24) & 0xFF;
    dir[12] = dataOffset & 0xFF;
    dir[13] = (dataOffset >> 8)  & 0xFF;
    dir[14] = (dataOffset >> 16) & 0xFF;
    dir[15] = (dataOffset >> 24) & 0xFF;
    parts.push(dir);
    dataOffset += pngLen;
  }
  pngs.forEach(p => parts.push(p));
  return new Blob(parts, { type: 'image/x-icon' });
}

let videoPopupFile = null;
let videoPopupCid  = null;
let vpSelectedWidth = 480;

function openVideoPopup(file, cid) {
  videoPopupFile = file;
  videoPopupCid  = cid;
  vpSelectedWidth = 480;

  const popup = document.getElementById('video-popup');
  const video = document.getElementById('vp-video');
  const fname = document.getElementById('vp-filename');
  if (!popup || !video) return;

  const url = URL.createObjectURL(file);
  video.src = url;
  if (fname) fname.textContent = file.name;

  video.onloadedmetadata = () => {
    const dur = video.duration;
    const startEl = document.getElementById('vp-start');
    const endEl   = document.getElementById('vp-end');
    const maxEl   = document.getElementById('vp-end');
    if (startEl) { startEl.value = 0; startEl.max = dur; }
    if (endEl)   { endEl.value = Math.min(dur, 20); endEl.max = dur; }
    updateDuration();
  };

  popup.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  document.querySelectorAll('.vp-size-btn').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.w) === vpSelectedWidth);
  });
}

function closeVideoPopup() {
  const popup = document.getElementById('video-popup');
  const video = document.getElementById('vp-video');
  if (popup) popup.style.display = 'none';
  if (video) { URL.revokeObjectURL(video.src); video.src = ''; }
  document.body.style.overflow = '';
  videoPopupFile = null;
  const btn = document.getElementById('vp-convert-btn');
  if (btn) { btn.disabled = false; btn.textContent = '⚡ Convert to GIF'; }
  const progWrap = document.getElementById('vp-progress-wrap');
  if (progWrap) progWrap.style.display = 'none';
}

function updateDuration() {
  const s = parseFloat(document.getElementById('vp-start')?.value) || 0;
  const e = parseFloat(document.getElementById('vp-end')?.value)   || 0;
  const d = Math.max(0, e - s);
  const el = document.getElementById('vp-duration-label');
  if (el) el.textContent = d.toFixed(1) + 's' + (d > 20 ? ' ⚠ max 20s' : '');
}

function setVpWidth(w) {
  vpSelectedWidth = w;
  document.querySelectorAll('.vp-size-btn').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.w) === w);
  });
}

async function startVideoToGif() {
  if (!videoPopupFile) return;

  const video    = document.getElementById('vp-video');
  const start    = parseFloat(document.getElementById('vp-start').value)  || 0;
  const end      = parseFloat(document.getElementById('vp-end').value);
  const fps      = parseInt(document.getElementById('vp-fps').value)       || 15;
  const btn      = document.getElementById('vp-convert-btn');
  const progWrap = document.getElementById('vp-progress-wrap');
  const progFill = document.getElementById('vp-progress-fill');
  const progLabel= document.getElementById('vp-progress-label');

  const duration = end - start;
  if (duration <= 0 || duration > 20) {
    showToast('Invalid clip duration. Must be 0.1–20 seconds.', 'error');
    return;
  }

  btn.disabled = true; btn.textContent = 'Processing…';
  progWrap.style.display = 'block';
  progFill.style.width   = '0%';

  try {
    const aspect = (video.videoHeight || 360) / (video.videoWidth || 640);
    const outW   = vpSelectedWidth;
    const outH   = Math.round(outW * aspect);

    const totalFrames   = Math.ceil(duration * fps);
    const frameInterval = duration / totalFrames;
    const frames        = [];

    const canvas = document.createElement('canvas');
    canvas.width  = outW; canvas.height = outH;
    const ctx = canvas.getContext('2d');

    for (let i = 0; i < totalFrames; i++) {
      const t = start + i * frameInterval;
      await seekVideo(video, t);
      ctx.drawImage(video, 0, 0, outW, outH);
      frames.push(canvas.toDataURL('image/png'));
      progFill.style.width  = Math.round((i / totalFrames) * 70) + '%';
      progLabel.textContent = `Capturing frame ${i + 1} of ${totalFrames}…`;
      await sleep(0);
    }

    progFill.style.width  = '80%';
    progLabel.textContent = 'Encoding GIF…';
    await sleep(50);

    const delayCs  = Math.round(100 / fps);
    const gifBlob  = await encodeGif(frames, outW, outH, delayCs);

    progFill.style.width  = '100%';
    progLabel.textContent = 'Done!';

    const outputName = baseName(videoPopupFile.name) + `_${Math.round(duration)}s.gif`;
    const resultUrl  = URL.createObjectURL(gifBlob);

    const id = nextId++;
    const fileObj = {
      id, file: gifBlob, name: videoPopupFile.name, size: videoPopupFile.size,
      url: resultUrl, status: 'done', resultBlob: gifBlob,
      resultUrl, outputName, cid: videoPopupCid
    };
    files.push(fileObj);

    const fg = document.getElementById(`fg-${videoPopupCid}`);
    if (fg) {
      const card = document.createElement('div');
      card.className = 'file-card state-done';
      card.id = `card-${id}`;
      card.innerHTML = `
        <img class="card-preview" src="${resultUrl}" alt="${outputName}" loading="lazy" />
        <div class="card-body">
          <div class="card-name" title="${outputName}">${outputName}</div>
          <div class="card-size">${formatSize(gifBlob.size)} · ${duration.toFixed(1)}s GIF</div>
          <div class="card-progress"><div class="card-progress-bar" style="width:100%"></div></div>
          <span class="card-status status-done">✔ Done</span>
          <div class="card-actions">
            <a class="btn-card btn-download" href="${resultUrl}" download="${outputName}">⬇ Download</a>
            <button class="btn-card btn-remove" onclick="removeFile(${id},'${videoPopupCid}')">✕</button>
          </div>
        </div>`;
      fg.appendChild(card);
    }

    const cb = document.getElementById(`cb-${videoPopupCid}`);
    if (cb) cb.style.display = 'flex';

    showToast(`✅ GIF ready! ${duration.toFixed(1)}s · ${formatSize(gifBlob.size)}`, 'success');
    closeVideoPopup();

  } catch (err) {
    console.error(err);
    btn.disabled = false; btn.textContent = '⚡ Convert to GIF';
    showToast('GIF conversion failed: ' + err.message, 'error');
  }
}

function seekVideo(video, t) {
  return new Promise(res => {
    const onSeeked = () => { video.removeEventListener('seeked', onSeeked); res(); };
    video.addEventListener('seeked', onSeeked);
    video.currentTime = t;
  });
}

function sleep(ms) { return new Promise(res => setTimeout(res, ms)); }


async function encodeGif(frames, w, h, delayCs) {
  return encodeGifPureJS(frames, w, h, delayCs);
}

async function encodeGifOmggif(frames, w, h, delayCs) {
  const buf    = new Uint8Array(w * h * frames.length * 4 + 1024 * 1024);
  const gw     = new GifWriter(buf, w, h, { loop: 0 });
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx    = canvas.getContext('2d');

  for (const src of frames) {
    const img = await loadImage(src);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;

    const { palette, indexed } = neuquant(data, w * h);

    gw.addFrame(0, 0, w, h, indexed, {
      palette,
      delay: delayCs,
      disposal: 2
    });
  }

  return new Blob([buf.slice(0, gw.end())], { type: 'image/gif' });
}

async function encodeGifPureJS(frames, w, h, delayCs) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const parts = [];

  parts.push(enc('GIF89a'));
  parts.push(u16(w)); parts.push(u16(h));
  parts.push(new Uint8Array([0x00, 0x00, 0x00]));

  parts.push(new Uint8Array([0x21, 0xFF, 0x0B]));
  parts.push(enc('NETSCAPE2.0'));
  parts.push(new Uint8Array([0x03, 0x01, 0x00, 0x00, 0x00]));

  for (const src of frames) {
    const img = await loadImage(src);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const raw = ctx.getImageData(0, 0, w, h).data;

    const { palette256, indexed } = quantize256(raw, w * h);

    parts.push(new Uint8Array([0x21, 0xF9, 0x04, 0x04]));
    parts.push(u16(delayCs));
    parts.push(new Uint8Array([0x00, 0x00]));

    parts.push(new Uint8Array([0x2C]));
    parts.push(u16(0)); parts.push(u16(0));
    parts.push(u16(w)); parts.push(u16(h));
    parts.push(new Uint8Array([0x87]));

    const lct = new Uint8Array(768);
    for (let i = 0; i < 256; i++) {
      lct[i * 3]     = palette256[i * 3];
      lct[i * 3 + 1] = palette256[i * 3 + 1];
      lct[i * 3 + 2] = palette256[i * 3 + 2];
    }
    parts.push(lct);

    parts.push(lzwCompress(indexed, 8));
  }

  parts.push(new Uint8Array([0x3B]));
  return new Blob(parts, { type: 'image/gif' });
}

function neuquant(data, nPixels) {
  const result = quantize256(data, nPixels);
  const palette = new Array(256);
  for (let i = 0; i < 256; i++) {
    const r = result.palette256[i*3], g = result.palette256[i*3+1], b = result.palette256[i*3+2];
    palette[i] = (0xFF << 24) | (b << 16) | (g << 8) | r;
  }
  return { palette, indexed: result.indexed };
}

function quantize256(data, nPixels) {
  const pixels = new Array(nPixels);
  for (let i = 0; i < nPixels; i++) {
    const a = data[i * 4 + 3];
    if (a < 128) { pixels[i] = [255, 255, 255]; }
    else         { pixels[i] = [data[i*4], data[i*4+1], data[i*4+2]]; }
  }

  const palette = medianCutExact(pixels, 256);

  const palette256 = new Uint8Array(768);
  for (let i = 0; i < 256; i++) {
    palette256[i*3]   = palette[i][0];
    palette256[i*3+1] = palette[i][1];
    palette256[i*3+2] = palette[i][2];
  }

  const cache = new Uint8Array(32 * 32 * 32).fill(255);
  const indexed = new Uint8Array(nPixels);
  for (let i = 0; i < nPixels; i++) {
    const [r, g, b] = pixels[i];
    const cacheKey = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    let idx = cache[cacheKey];
    if (idx === 255) {
      let best = 0, bestD = Infinity;
      for (let j = 0; j < 256; j++) {
        const dr = r - palette[j][0];
        const dg = g - palette[j][1];
        const db = b - palette[j][2];
        const d  = dr*dr + dg*dg + db*db;
        if (d < bestD) { bestD = d; best = j; if (d === 0) break; }
      }
      idx = best;
      cache[cacheKey] = idx;
    }
    indexed[i] = idx;
  }

  return { palette256, indexed };
}

function medianCutExact(pixels, targetCount) {
  let buckets = [pixels.slice()];

  while (buckets.length < targetCount) {
    let splitIdx = 0, maxRange = -1;
    for (let i = 0; i < buckets.length; i++) {
      const range = bucketRange(buckets[i]);
      if (range > maxRange) { maxRange = range; splitIdx = i; }
    }
    const bucket = buckets[splitIdx];
    if (bucket.length <= 1) break;

    const ch = widestChannel(bucket);
    bucket.sort((a, b) => a[ch] - b[ch]);
    const mid = Math.floor(bucket.length / 2);
    buckets.splice(splitIdx, 1, bucket.slice(0, mid), bucket.slice(mid));
  }

  const palette = buckets.map(bucket => {
    let r=0, g=0, b=0;
    bucket.forEach(p => { r+=p[0]; g+=p[1]; b+=p[2]; });
    const n = bucket.length || 1;
    return [Math.round(r/n), Math.round(g/n), Math.round(b/n)];
  });

  while (palette.length < targetCount) palette.push([0, 0, 0]);

  return palette;
}

function bucketRange(pixels) {
  let minR=255,maxR=0, minG=255,maxG=0, minB=255,maxB=0;
  for (const [r,g,b] of pixels) {
    if (r<minR) minR=r; if (r>maxR) maxR=r;
    if (g<minG) minG=g; if (g>maxG) maxG=g;
    if (b<minB) minB=b; if (b>maxB) maxB=b;
  }
  return Math.max(maxR-minR, maxG-minG, maxB-minB);
}

function widestChannel(pixels) {
  let minR=255,maxR=0, minG=255,maxG=0, minB=255,maxB=0;
  for (const [r,g,b] of pixels) {
    if (r<minR) minR=r; if (r>maxR) maxR=r;
    if (g<minG) minG=g; if (g>maxG) maxG=g;
    if (b<minB) minB=b; if (b>maxB) maxB=b;
  }
  const rR=maxR-minR, rG=maxG-minG, rB=maxB-minB;
  if (rR>=rG && rR>=rB) return 0;
  if (rG>=rR && rG>=rB) return 1;
  return 2;
}

function lzwCompress(indexed, minCodeSize) {
  const clearCode = 1 << minCodeSize;
  const eoiCode   = clearCode + 1;

  const out = [];
  let buf = 0, bufLen = 0;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let maxCode  = 1 << codeSize;

  let table = new Map();

  const resetTable = () => {
    table.clear();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
    maxCode  = 1 << codeSize;
  };

  const writeBit = (code, bits) => {
    buf |= code << bufLen;
    bufLen += bits;
    while (bufLen >= 8) {
      out.push(buf & 0xFF);
      buf >>>= 8;
      bufLen -= 8;
    }
  };

  const writeCode = (code) => writeBit(code, codeSize);

  resetTable();
  writeCode(clearCode);

  let prev = indexed[0];

  for (let i = 1; i < indexed.length; i++) {
    const curr = indexed[i];
    const key  = (prev << 8) | curr;

    if (table.has(key)) {
      prev = table.get(key);
    } else {
      writeCode(prev);

      if (nextCode < 4096) {
        table.set(key, nextCode++);
        if (nextCode > maxCode && codeSize < 12) {
          codeSize++;
          maxCode = 1 << codeSize;
        }
      } else {
        writeCode(clearCode);
        resetTable();
      }

      prev = curr;
    }
  }

  writeCode(prev);
  writeCode(eoiCode);
  if (bufLen > 0) out.push(buf & 0xFF);

  const blocks = [minCodeSize];
  for (let i = 0; i < out.length; i += 255) {
    const chunk = out.slice(i, i + 255);
    blocks.push(chunk.length, ...chunk);
  }
  blocks.push(0x00);
  return new Uint8Array(blocks);
}

function u16(n)   { return new Uint8Array([n & 0xFF, (n >> 8) & 0xFF]); }
function enc(s)   { return new Uint8Array([...s].map(c => c.charCodeAt(0))); }

function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload  = () => res(img);
    img.onerror = () => rej(new Error('Frame image load failed'));
    img.src = src;
  });
}

function setStatus(id, status, msg) {
  const el   = document.getElementById(`st-${id}`);
  const card = document.getElementById(`card-${id}`);
  if (!el) return;
  el.className = `card-status status-${status}`;
  const labels = {
    idle:       'Waiting',
    processing: '<span class="spinner"></span> Converting…',
    done:       '✔ Done',
    error:      '✕ Error'
  };
  el.innerHTML = (status === 'error' && msg)
    ? `✕ ${msg.substring(0, 48)}`
    : (labels[status] || status);
  if (card) card.className = `file-card ${status !== 'idle' ? 'state-' + status : ''}`;
}

function setProgress(id, pct) {
  const pb = document.getElementById(`pb-${id}`);
  if (pb) pb.style.width = pct + '%';
}

function updateCardActions(fo) {
  const ca = document.getElementById(`ca-${fo.id}`);
  if (!ca) return;
  ca.innerHTML = `
    <a class="btn-card btn-download" href="${fo.resultUrl}" download="${fo.outputName}">⬇ Download</a>
    <button class="btn-card btn-remove" onclick="removeFile(${fo.id},'${fo.cid}')">✕</button>`;
}

function removeFile(id, cid) {
  const idx = files.findIndex(f => f.id === id);
  if (idx === -1) return;
  const f = files[idx];
  if (f.url) URL.revokeObjectURL(f.url);
  if (f.resultUrl && f.resultUrl !== f.url) URL.revokeObjectURL(f.resultUrl);
  files.splice(idx, 1);
  const card = document.getElementById(`card-${id}`);
  if (card) card.remove();
  if (!files.filter(f => f.cid === cid).length) {
    const cb = document.getElementById(`cb-${cid}`);
    if (cb) cb.style.display = 'none';
  }
}

function showToast(msg, type = 'info') {
  const icons = { info:'ℹ️', success:'✅', error:'❌', warning:'⚠️' };
  const tc    = document.getElementById('toast-container');
  if (!tc) return;
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${msg}</span>`;
  tc.appendChild(t);
  setTimeout(() => {
    t.style.animation = 'toastOut .35s ease forwards';
    setTimeout(() => t.remove(), 380);
  }, 4500);
}

function formatSize(bytes) {
  if (bytes < 1024)    return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(2) + ' MB';
}

function baseName(filename) {
  return filename.replace(/\.[^/.]+$/, '');
}

window.showPage        = showPage;
window.mobileClose     = mobileClose;
window.acceptPrivacy   = acceptPrivacy;
window.removeFile      = removeFile;
window.closeVideoPopup = closeVideoPopup;
window.startVideoToGif = startVideoToGif;

function checkSlot(container) {
  if (!container) return;
  const ins = container.querySelector('ins.adsbygoogle');
  if (!ins) {
    container.classList.add('is-hidden');
    return;
  }

  const status = ins.getAttribute('data-ad-status');

  if (status === 'done') {
    container.classList.remove('is-hidden');
    return;
  }

  if (status === 'unfilled' || status === 'error') {
    container.classList.add('is-hidden');
    return;
  }

  if (ins.offsetHeight === 0) {
    container.classList.add('is-hidden');
  }
}

function initAdSlots() {
  const slots = document.querySelectorAll('.slot-top, .slot-bottom, .slot-side');

  slots.forEach(slot => {
    const ins = slot.querySelector('ins.adsbygoogle');
    if (ins && ins.offsetHeight === 0) {
      slot.classList.add('is-hidden');
    }
  });

  setTimeout(() => slots.forEach(checkSlot), 1500);
  setTimeout(() => slots.forEach(checkSlot), 4000);

  slots.forEach(slot => {
    const ins = slot.querySelector('ins.adsbygoogle');
    if (!ins) return;
    const observer = new MutationObserver(() => checkSlot(slot));
    observer.observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdSlots);
} else {
  initAdSlots();
}

document.addEventListener('DOMContentLoaded', () => {
  renderConverter('home-converter');
});

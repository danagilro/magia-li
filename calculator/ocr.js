// קריאת תמונה בתוך הדפדפן (Tesseract). התמונה לא נשלחת לשום שרת.
(function (root) {
  const LIB = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/', CORE = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0';
  let lib = null;
  const load = () => lib ||= new Promise((ok, no) => {
    const s = Object.assign(document.createElement('script'), { src: LIB + 'tesseract.min.js', integrity: 'sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM', crossOrigin: 'anonymous', onload: ok,
      onerror: () => { lib = null; s.remove(); no(new Error('load')); } }); document.head.append(s); });
  // שחור-לבן לפי הסביבה של כל נקודה, כדי שצל בצילום לא יסתיר שורות
  function binarize(c) {
    const W = c.width, H = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, S = new Float64Array((W + 1) * (H + 1)), out = new Uint8Array(W * H), r = Math.round(W / 40);
    const lum = i => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += lum(y * W + x); S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + row; } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = Math.max(0, x - r), b = Math.min(W, x + r + 1), t = Math.max(0, y - r), u = Math.min(H, y + r + 1);
      const mean = (S[u * (W + 1) + b] - S[t * (W + 1) + b] - S[u * (W + 1) + a] + S[t * (W + 1) + a]) / ((b - a) * (u - t));
      out[y * W + x] = lum(y * W + x) < mean * 0.82 ? 1 : 0;
    }
    return out;
  }
  // זווית הצילום: הזווית שבה השורות הכי מרוכזות
  function skew(c) {
    const W = c.width, H = c.height, b = binarize(c), pts = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (b[y * W + x]) pts.push(x, y);
    let best = 0, top = -1;
    const test = deg => { const t = Math.tan(deg * Math.PI / 180), h = new Uint32Array(H * 2); for (let i = 0; i < pts.length; i += 2) { const y = Math.round(pts[i + 1] - (pts[i] - W / 2) * t + H / 2); if (y >= 0 && y < h.length) h[y]++; } let v = 0; for (const n of h) v += n * n; if (v > top) { top = v; best = deg; } };
    for (let d = -10; d <= 10; d += 0.5) test(d);
    for (let d = best - 0.4, end = best + 0.41; d <= end; d += 0.1) test(d);
    return best;
  }
  // קווי טבלה מבלבלים את הקריאה, אז מוחקים רצפים כהים ארוכים מאוד, לרוחב ולגובה
  function clean(c) {
    const W = c.width, H = c.height, b = binarize(c), kill = new Uint8Array(W * H), run = Math.round(W * 0.045);
    const sweep = (outer, inner, at) => { for (let a = 0; a < outer; a++) { let start = -1; for (let k = 0; k <= inner; k++) { const on = k < inner && b[at(a, k)]; if (on && start < 0) start = k; if (!on && start >= 0) { if (k - start >= run) for (let m = start; m < k; m++) kill[at(a, m)] = 1; start = -1; } } } };
    sweep(H, W, (y, x) => y * W + x); sweep(W, H, (x, y) => y * W + x);
    const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
    for (let i = 0; i < W * H; i++) { const v = b[i] && !(kill[i] || kill[i - 1] || kill[i + 1] || kill[i - W] || kill[i + W]) ? 0 : 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); return c;
  }
  // PDF: כל עמוד הופך לתמונה בתוך הדפדפן, ואז נקרא כמו צילום. הקובץ לא נשלח
  const PDF = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@5.7.284/', isPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
  let pdf = null;
  const part = async (name, integrity) => { const r = await fetch(PDF + 'legacy/build/' + name, { integrity }); if (!r.ok) throw new Error('load'); return URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' })); };
  const loadPdf = () => pdf ||= (async () => {
    const [main, worker] = await Promise.all([part('pdf.min.mjs', 'sha384-WZ19eSKLd5nvuF6gSf5+dWLC1OM7omDgxo0gENWkgmOr43sLyle/LJp+TKHjDAKY'), part('pdf.worker.min.mjs', 'sha384-XQpM4ft9oqgzszJDEejhnb/lm8/sxo2oTDykD8DHEXahzhSdDUhNYfrnJ/4ndOpb')]);
    const lib = await import(main); lib.GlobalWorkerOptions.workerSrc = worker; return lib;
  })().catch(e => { pdf = null; throw e; });
  async function pages(file, max = 3) {
    const lib = await loadPdf(), task = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), standardFontDataUrl: PDF + 'standard_fonts/', cMapUrl: PDF + 'cmaps/', cMapPacked: true, isEvalSupported: false }), out = [];
    try {
      const doc = await task.promise;
      for (let i = 1; i <= Math.min(max, doc.numPages); i++) {
        const p = await doc.getPage(i), v = p.getViewport({ scale: 1 }), viewport = p.getViewport({ scale: 1900 / Math.max(v.width, v.height) }), c = document.createElement('canvas'); c.width = Math.round(viewport.width); c.height = Math.round(viewport.height);
        await p.render({ canvas: c, canvasContext: c.getContext('2d'), viewport, background: '#fff' }).promise; out.push(c);
      }
    } finally { task.destroy(); }
    return out;
  }
  // table: קוראים פעמיים, בשני גדלים, כדי לא לפספס שורה. מחזירים את שתי הקריאות
  async function read(file, o = {}) {
    if (!isPdf(file)) return one(file, o);
    const stop = new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 90000)); stop.catch(() => {});
    const all = []; for (const c of await Promise.race([pages(file), stop])) all.push(await one(c, o));
    const passes = all[0].passes.map((_, i) => ({ text: all.map(x => x.passes[i].text).join('\n'), words: all.flatMap(x => x.passes[i].words) }));
    return { ...passes[0], passes };
  }
  async function one(file, { table = false, ms = 90000 } = {}) {
    let w; const stop = new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms)); stop.catch(() => {});
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }), side = Math.max(bmp.width, bmp.height), draw = (k, deg = 0, prep = false) => {
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
        const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.translate(c.width / 2, c.height / 2); g.rotate(-deg * Math.PI / 180); g.drawImage(bmp, -c.width / 2, -c.height / 2, c.width, c.height); g.setTransform(1, 0, 0, 1, 0, 0); return prep ? clean(c) : c; };
      const deg = table ? skew(draw(Math.min(1, 700 / side))) : 0;
      const pages = (table ? [1900, 1200] : [1900]).map(px => draw(Math.min(2, px / side), deg, table)); bmp.close();
      await Promise.race([load(), stop]);
      w = await Promise.race([Tesseract.createWorker(['heb', 'eng'], 1, { workerPath: LIB + 'worker.min.js', corePath: CORE }), stop]);
      await w.setParameters({ tessedit_pageseg_mode: '6' });
      const passes = [];
      for (const c of pages) {
        const { data } = await Promise.race([w.recognize(c, { rotateAuto: !table }, { text: true, blocks: true }), stop]);
        passes.push({ text: data.text, words: (data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines).flatMap(l => l.words).map(x => ({ text: x.text, confidence: x.confidence })) });
      }
      return { ...passes[0], passes };
    } finally { try { await w?.terminate(); } catch {} }
  }
  root.Ocr = { read, accepts: f => f.type.startsWith('image/') || isPdf(f) };
})(window);

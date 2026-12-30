/* Chụp khung hình: máy chủ tĩnh cho trang cảnh quay, Chrome chạy ẩn, và ghi video bằng ffmpeg. */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import ffmpegPath from 'ffmpeg-static';
import { REPO_ROOT } from './paths.js';

export const WIDTH = 1920, HEIGHT = 1080;
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };

export function serve(root = REPO_ROOT) {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(root, rel);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((done) => { server.closeAllConnections(); server.close(done); }),
  })));
}

// Mở trang cảnh quay. shot(desc) vẽ đúng bản mô tả rồi trả về ảnh PNG 1920×1080.
// Khung hình là hàm thuần của bản mô tả, nên khi Chrome treo hoặc chết giữa chừng,
// shot() mở lại trình duyệt và chụp lại đúng khung đó.
export async function openScene({ font = 'Be Vietnam Pro' } = {}) {
  const site = await serve();
  const errors = [];
  let browser = null, page = null, restarts = 0;
  const start = async () => {
    browser = await puppeteer.launch({
      executablePath: CHROME,
      headless: true,
      protocolTimeout: 30000,
      args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text',
        '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
    });
    page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => errors.push(String(e.message || e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`${site.url}/video/scene/index.html`, { waitUntil: 'load' });
    await page.evaluate(() => window.sceneReady);
    // Không dựng bằng phông dự phòng: thiếu phông (mất mạng) thì dừng ngay.
    const ok = await page.evaluate((f) => document.fonts.check(`800 40px "${f}"`) && [...document.fonts].some((x) => x.family.replace(/"/g, '') === f && x.status === 'loaded'), font);
    if (!ok) throw new Error(`Không nạp được phông chữ "${font}" (cần mạng để tải từ Google Fonts).`);
  };
  const stop = async () => {
    const b = browser;
    browser = page = null;
    if (!b) return;
    try { b.process()?.kill('SIGKILL'); } catch { /* đã thoát */ }
    await b.close().catch(() => {});
  };
  try {
    await start();
  } catch (e) {
    await stop(); await site.close();
    throw e;
  }
  return {
    async shot(desc) {
      for (let attempt = 0; ; attempt++) {
        try {
          if (!page) await start();
          await page.evaluate((d) => window.renderFrame(d), desc);
          return Buffer.from(await page.screenshot({ type: 'png' }));
        } catch (e) {
          await stop();
          if (attempt >= 2) throw new Error(`Chrome không chụp được khung hình sau 3 lần thử: ${e.message}`);
          restarts++;
        }
      }
    },
    crash() { browser?.process()?.kill('SIGKILL'); },
    restarts: () => restarts,
    errors: () => errors.slice(),
    async close() { await stop(); await site.close(); },
  };
}

/* ---------- Ghi video ---------- */

// Chụp từng khung và đẩy thẳng vào ffmpeg. Ghi vào <outPath>.part, chỉ đổi tên khi ffmpeg xong;
// lỗi hoặc bị ngắt thì xoá tệp dở. Khung có bản mô tả giống hệt khung trước dùng lại ảnh cũ.
export async function encode({ timeline, describe, scene, audioPath, outPath, onProgress = () => {} }) {
  const part = outPath + '.part';
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const ff = spawn(ffmpegPath, [
    '-y', '-v', 'error',
    '-f', 'image2pipe', '-framerate', String(timeline.fps), '-c:v', 'png', '-i', '-',
    '-i', audioPath,
    '-map', '0:v', '-map', '1:a',
    // Gắn nhãn và chuyển màu theo BT.709, chuẩn mà trình phát mặc định dùng cho 1080p.
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(timeline.fps),
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-f', 'mp4', part,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let log = '', exited = false;
  ff.stderr.on('data', (b) => { log = (log + b).slice(-4000); });
  ff.stdin.on('error', () => {});
  const done = new Promise((resolve) => ff.on('close', (code) => { exited = true; resolve(code); }));
  // Chạy cả khi tiến trình bị ngắt: dừng ffmpeg và không để lại tệp dở.
  const stop = () => { try { ff.kill('SIGKILL'); } catch { /* đã thoát */ } fs.rmSync(part, { force: true }); };
  ff.on('error', () => { exited = true; });
  process.once('exit', stop);
  let ok = false;
  try {
    let prevKey = null, png = null, shots = 0;
    for (let f = 0; f < timeline.frames && !exited; f++) {
      const desc = describe(timeline, f / timeline.fps);
      const key = JSON.stringify(desc);
      if (key !== prevKey) { png = await scene.shot(desc); prevKey = key; shots++; }
      if (!ff.stdin.write(png)) await Promise.race([new Promise((r) => ff.stdin.once('drain', r)), done]);
      onProgress(f + 1, timeline.frames, shots);
    }
    ff.stdin.end();
    const code = await done;
    if (code !== 0) throw new Error(`ffmpeg lỗi (mã ${code}): ${log.trim().split('\n').pop() || ''}`);
    const pageErrors = scene.errors ? scene.errors() : [];
    if (pageErrors.length) throw new Error(`Trang cảnh quay báo lỗi: ${pageErrors[0]}`);
    fs.renameSync(part, outPath);
    ok = true;
  } finally {
    process.removeListener('exit', stop);
    if (!ok) { stop(); await done; fs.rmSync(part, { force: true }); }
  }
}

// Thông tin cơ bản của một tệp video, đọc từ đầu ra của ffmpeg.
export function probe(file) {
  return new Promise((resolve, reject) => execFile(ffmpegPath, ['-hide_banner', '-i', file], (err, out, errOut) => {
    const dur = /Duration: (\d+):(\d+):([\d.]+)/.exec(errOut), vid = /Video:.*?(\d{3,5})x(\d{3,5}).*?([\d.]+) fps/.exec(errOut);
    if (!dur || !vid) return reject(new Error(`Không đọc được ${file}`));
    resolve({ duration: +dur[1] * 3600 + +dur[2] * 60 + +dur[3], width: +vid[1], height: +vid[2], fps: +vid[3], audio: /Audio:/.test(errOut), bt709: /Video:[^\n]*bt709/.test(errOut) });
  }));
}

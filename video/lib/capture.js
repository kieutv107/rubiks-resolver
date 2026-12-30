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
export async function openScene() {
  const site = await serve();
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text'],
  });
  const errors = [];
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => errors.push(String(e.message || e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`${site.url}/video/scene/index.html`, { waitUntil: 'load' });
    await page.evaluate(() => window.sceneReady);
    return {
      async shot(desc, type = 'png') {
        await page.evaluate((d) => window.renderFrame(d), desc);
        return Buffer.from(await page.screenshot(type === 'png' ? { type: 'png' } : { type: 'jpeg', quality: 95 }));
      },
      errors: () => errors.slice(),
      async close() { await browser.close(); await site.close(); },
    };
  } catch (e) {
    await browser.close(); await site.close();
    throw e;
  }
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
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(timeline.fps),
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-f', 'mp4', part,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let log = '', exited = false;
  ff.stderr.on('data', (b) => { log = (log + b).slice(-4000); });
  ff.stdin.on('error', () => {});
  const done = new Promise((resolve) => ff.on('close', (code) => { exited = true; resolve(code); }));
  const stop = () => { try { ff.kill('SIGKILL'); } catch { /* đã thoát */ } };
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
    resolve({ duration: +dur[1] * 3600 + +dur[2] * 60 + +dur[3], width: +vid[1], height: +vid[2], fps: +vid[3], audio: /Audio:/.test(errOut) });
  }));
}

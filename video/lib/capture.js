/* Chụp khung hình: máy chủ tĩnh cho trang cảnh quay, Chrome chạy ẩn, và ghi video bằng ffmpeg. */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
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

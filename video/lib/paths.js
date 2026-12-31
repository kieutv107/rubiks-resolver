/* Nơi đặt tệp: thư mục làm việc tạm (ổ ngoài nếu đang gắn) và thư mục thành phẩm. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const VIDEO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const REPO_ROOT = path.resolve(VIDEO_ROOT, '..');

const VOLUME = '/Volumes/Workspace';
const realFs = { exists: (p) => fs.existsSync(p), mkdir: (p) => fs.mkdirSync(p, { recursive: true }) };

// Chỉ dùng ổ ngoài khi nó đang gắn; không bao giờ tạo /Volumes/Workspace trên ổ trong.
export function workDir({ exists, mkdir } = realFs) {
  const dir = exists(VOLUME) ? `${VOLUME}/claude-scratch/video-2x2` : path.join(VIDEO_ROOT, '.cache');
  mkdir(dir);
  return dir;
}

export function outDir(dir = path.join(VIDEO_ROOT, 'out')) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// Máy này đặt sẵn UV_CACHE_DIR và HF_HOME vào ổ ngoài; tiến trình con phải dùng thư mục làm việc.
export const toolEnv = (work) => ({ UV_CACHE_DIR: path.join(work, 'uv'), HF_HOME: path.join(work, 'hf') });

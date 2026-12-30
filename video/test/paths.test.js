import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { workDir, toolEnv, VIDEO_ROOT } from '../lib/paths.js';

test('ổ ngoài đang gắn thì dùng ổ ngoài', () => {
  const made = [];
  const dir = workDir({ exists: (p) => p === '/Volumes/Workspace', mkdir: (p) => made.push(p) });
  assert.equal(dir, '/Volumes/Workspace/claude-scratch/video-2x2');
  assert.deepEqual(made, [dir]);
});
test('ổ ngoài không gắn thì dùng video/.cache và không đụng tới /Volumes', () => {
  const made = [];
  const dir = workDir({ exists: () => false, mkdir: (p) => made.push(p) });
  assert.equal(dir, path.join(VIDEO_ROOT, '.cache'));
  assert.ok(made.every((p) => !p.startsWith('/Volumes')));
});
test('toolEnv trỏ bộ nhớ đệm của uv và mô hình vào thư mục làm việc', () => {
  assert.deepEqual(toolEnv('/w'), { UV_CACHE_DIR: '/w/uv', HF_HOME: '/w/hf' });
});

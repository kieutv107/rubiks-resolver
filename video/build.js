/* Dựng video: node build.js [--draft] [--audio] [--frames 12.5,80] [--chapter id] [--redo mã-câu,mã-câu] [--script tệp] [--out thư mục] */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { workDir, outDir, VIDEO_ROOT } from './lib/paths.js';
import { validate, compile, describe, lines, estimate } from './lib/timeline.js';
import { synth, durations, clipIndex, forget, mix, srt, chapters } from './lib/narration.js';
import { openScene, encode } from './lib/capture.js';

const MIN = 540, MAX = 720;
export function checkDuration(seconds, { draft = false } = {}) {
  if (draft) return;
  const mmss = `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;
  if (seconds < MIN) throw new Error(`Video dài ${mmss}, ngắn hơn 9 phút.`);
  if (seconds > MAX) throw new Error(`Video dài ${mmss}, dài hơn 12 phút. Cắt ví dụ thứ hai của từng bước trước, rồi tới các cảnh "lỗi hay gặp".`);
}

function parseArgs(argv) {
  const a = { draft: false, audio: false, frames: null, chapter: null, redo: [], script: 'script/script.js', out: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--draft') a.draft = true;
    else if (k === '--audio') a.audio = true;
    else if (k === '--frames') a.frames = String(argv[++i] || '').split(',').filter(Boolean).map(Number);
    else if (k === '--chapter') a.chapter = argv[++i];
    else if (k === '--redo') a.redo = String(argv[++i] || '').split(',').filter(Boolean);
    else if (k === '--script') a.script = argv[++i];
    else if (k === '--out') a.out = argv[++i];
    else throw new Error('Tham số không hợp lệ: ' + k);
  }
  if (a.frames && a.frames.some((t) => !(t >= 0))) throw new Error('--frames cần danh sách số giây, ví dụ 12.5,80');
  return a;
}

export async function main(argv) {
  const args = parseArgs(argv);
  const started = Date.now();
  const say = (s) => process.stderr.write(s + '\n');
  let script = (await import(pathToFileURL(path.resolve(VIDEO_ROOT, args.script)).href)).default;
  validate(script);
  if (args.chapter) {
    const only = script.chapters.filter((c) => c.id === args.chapter);
    if (!only.length) throw new Error(`Không có chương "${args.chapter}". Có: ${script.chapters.map((c) => c.id).join(', ')}`);
    script = { ...script, chapters: only };
  }
  const voice = script.voice || 'Hải Đăng';
  const all = lines(script), work = workDir(), out = outDir(args.out ? path.resolve(args.out) : undefined);
  const partial = args.draft || !!args.chapter;
  const base = 'rubik-2x2' + (args.chapter ? `-${args.chapter}` : '') + (args.draft ? '-draft' : '');

  let lens, clips;
  if (args.draft) {
    lens = new Map(all.map((l) => [l.id, estimate(l.speak)]));
    clips = new Map();
  } else {
    forget(work, voice, all, args.redo);
    const made = await synth(work, voice, all, (s) => process.stderr.write(s));
    if (made) say(`Đã tạo ${made} câu đọc mới.`);
    lens = durations(work, voice, all);
    clips = clipIndex(work, voice, all);
  }
  const tl = compile(script, lens);
  say(`Thời lượng ${(tl.duration / 60).toFixed(2)} phút, ${tl.frames} khung hình, ${all.length} câu đọc.`);
  tl.chapters.forEach((c, i) => say(`  ${chapters({ chapters: [c] }).trim()}  (${Math.round((tl.chapters[i + 1]?.t0 ?? tl.duration) - c.t0)} giây)`));

  if (args.audio) {
    const wav = path.join(out, 'narration.wav');
    mix(tl, clips, wav);
    for (const l of tl.lines) console.log(`${l.id} — ${(l.t1 - l.t0).toFixed(1)} — ${l.say}`);
    say(`Đã ghi ${wav}`);
    return;
  }
  if (args.frames) {
    const dir = path.join(out, 'frames');
    fs.mkdirSync(dir, { recursive: true });
    const scene = await openScene();
    try {
      for (const t of args.frames) fs.writeFileSync(path.join(dir, `${t.toFixed(3).padStart(8, '0')}.png`), await scene.shot(describe(tl, t)));
    } finally { await scene.close(); }
    say(`Đã ghi ${args.frames.length} khung vào ${dir}`);
    return;
  }

  checkDuration(tl.duration, { draft: partial });
  const audioPath = path.join(work, `${base}.wav`), outPath = path.join(out, `${base}.mp4`);
  mix(tl, clips, audioPath);
  const scene = await openScene();
  const t0 = Date.now();
  let lastPct = -1, shots = 0, restarts = 0;
  try {
    await encode({ timeline: tl, describe, scene, audioPath, outPath, onProgress: (f, n, s) => {
      shots = s;
      const pct = Math.floor((f / n) * 20) * 5;
      if (pct !== lastPct) { lastPct = pct; say(`  ${pct}%`); }
    } });
  } finally {
    restarts = scene.restarts();
    await scene.close();
    fs.rmSync(audioPath, { force: true });
  }
  fs.writeFileSync(path.join(out, `${base}.srt`), srt(tl));
  if (!args.chapter) fs.writeFileSync(path.join(out, args.draft ? 'chapters-draft.txt' : 'chapters.txt'), chapters(tl));
  const secs = (Date.now() - t0) / 1000;
  say(`Xong ${outPath}`);
  if (restarts) say(`Chrome phải mở lại ${restarts} lần trong lúc chụp.`);
  say(`Chụp ${shots} ảnh cho ${tl.frames} khung trong ${secs.toFixed(0)} giây (${(tl.frames / secs).toFixed(1)} khung/giây); tổng ${((Date.now() - started) / 1000).toFixed(0)} giây.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.on('SIGINT', () => process.exit(130));
  process.on('SIGTERM', () => process.exit(143));
  main(process.argv.slice(2)).catch((e) => { process.stderr.write(`Lỗi: ${e.message}\n`); process.exit(1); });
}

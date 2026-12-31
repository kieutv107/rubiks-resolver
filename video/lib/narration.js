/* Lời đọc: bộ nhớ đệm âm thanh theo nội dung câu, đọc và ghi WAV, ghép thành một rãnh,
 * và xuất phụ đề cùng danh sách chương từ cùng dòng thời gian. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { VIDEO_ROOT, toolEnv } from './paths.js';

export const RATE = 48000;

export function clipPath(work, voice, speak) {
  const hash = crypto.createHash('sha1').update(`${voice}\n${speak}`).digest('hex');
  return path.join(work, 'audio', `${hash}.wav`);
}

export const missing = (work, voice, lines) => lines.filter((l) => !fs.existsSync(clipPath(work, voice, l.speak)));

// Tạo mọi câu còn thiếu bằng một lần chạy giọng máy (mô hình chỉ nạp một lần).
export function synth(work, voice, lines, log = (s) => process.stderr.write(s)) {
  const todo = missing(work, voice, lines);
  if (!todo.length) return Promise.resolve(0);
  fs.mkdirSync(path.join(work, 'audio'), { recursive: true });
  const jobs = [...new Map(todo.map((l) => [l.speak, { text: l.speak, out: clipPath(work, voice, l.speak) }])).values()];
  return new Promise((resolve, reject) => {
    const tts = path.join(VIDEO_ROOT, 'tts');
    const child = spawn('uv', ['run', '--project', tts, 'python', path.join(tts, 'synth.py'), '--voice', voice], {
      env: { ...process.env, ...toolEnv(work) }, stdio: ['pipe', 'ignore', 'pipe'],
    });
    let tail = '';
    child.stderr.on('data', (b) => { tail = (tail + b).slice(-2000); log(String(b)); });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(jobs.length) : reject(new Error(`Giọng máy lỗi (mã ${code}): ${tail.trim().split('\n').pop()}`))));
    child.stdin.end(JSON.stringify(jobs));
  });
}

export function writeWav(file, samples, rate = RATE, channels = 1) {
  const data = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(channels, 22);
  head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * channels * 2, 28);
  head.writeUInt16LE(channels * 2, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(data.length, 40);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([head, data]));
}

export function readWav(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 12 || buf.toString('latin1', 0, 4) !== 'RIFF' || buf.toString('latin1', 8, 12) !== 'WAVE') throw new Error(`Không phải tệp WAV: ${file}`);
  let fmt = null, data = null;
  for (let p = 12; p + 8 <= buf.length;) {
    const id = buf.toString('latin1', p, p + 4), size = buf.readUInt32LE(p + 4);
    if (id === 'fmt ') fmt = { format: buf.readUInt16LE(p + 8), channels: buf.readUInt16LE(p + 10), rate: buf.readUInt32LE(p + 12), bits: buf.readUInt16LE(p + 22) };
    if (id === 'data') data = buf.subarray(p + 8, Math.min(p + 8 + size, buf.length));
    p += 8 + size + (size & 1);
  }
  if (!fmt || !data) throw new Error(`Tệp WAV thiếu phần fmt hoặc data: ${file}`);
  if (fmt.rate !== RATE) throw new Error(`Cần 48 kHz, tệp là ${fmt.rate} Hz: ${file}`);
  if (fmt.channels !== 1) throw new Error(`Cần mono, tệp có ${fmt.channels} kênh: ${file}`);
  if (fmt.format !== 1 || fmt.bits !== 16) throw new Error(`Cần PCM 16 bit: ${file}`);
  const samples = new Int16Array(data.length >> 1);
  for (let i = 0; i < samples.length; i++) samples[i] = data.readInt16LE(i * 2);
  return { rate: fmt.rate, samples };
}

// Một câu rỗng hoặc im lặng phải làm dừng dựng, không được thành khoảng lặng trong video.
export function checkClip(line, wav) {
  const sec = wav.samples.length / wav.rate;
  let sum = 0;
  for (const v of wav.samples) sum += (v / 32768) ** 2;
  const rms = wav.samples.length ? Math.sqrt(sum / wav.samples.length) : 0;
  if (sec < 0.3) throw new Error(`Câu ${line.id} "${line.say}": âm thanh quá ngắn (${sec.toFixed(2)} giây)`);
  if (rms < 0.005) throw new Error(`Câu ${line.id} "${line.say}": âm thanh im lặng`);
}

// Xoá âm thanh của các câu được nêu để lần dựng sau tạo lại (khi nghe thấy đọc sai).
export function forget(work, voice, lines, ids) {
  for (const id of ids) {
    const line = lines.find((l) => l.id === id);
    if (!line) throw new Error(`Không có câu "${id}"`);
    fs.rmSync(clipPath(work, voice, line.speak), { force: true });
  }
}

export function durations(work, voice, lines) {
  const out = new Map();
  for (const l of lines) {
    const file = clipPath(work, voice, l.speak);
    const wav = readWav(file);
    try {
      checkClip(l, wav);
    } catch (e) {
      // Câu hỏng không được nằm lại trong bộ nhớ đệm, nếu không mọi lần dựng sau đều lỗi y như vậy.
      fs.rmSync(file, { force: true });
      throw new Error(`${e.message}. Đã xoá ${file}; dựng lại để tạo lại câu này.`);
    }
    out.set(l.id, Math.round((wav.samples.length / wav.rate) * 1000) / 1000);
  }
  return out;
}

export const clipIndex = (work, voice, lines) => new Map(lines.map((l) => [l.id, clipPath(work, voice, l.speak)]));

// Ghép các câu thành một rãnh dài đúng bằng video; câu không có tệp thì để lặng (bản nháp).
export function mix(timeline, clips, outPath) {
  const out = new Int16Array(Math.round(timeline.duration * RATE));
  for (const l of timeline.lines) {
    const file = clips.get(l.id);
    if (!file) continue;
    const { samples } = readWav(file);
    const at = Math.round(l.t0 * RATE);
    out.set(samples.subarray(0, Math.max(0, out.length - at)), at);
  }
  writeWav(outPath, out);
}

const stamp = (t) => {
  const ms = Math.round(t * 1000), p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
export const srt = (timeline) => timeline.lines.map((l, i) => `${i + 1}\n${stamp(l.t0)} --> ${stamp(l.t1)}\n${l.say}\n`).join('\n');
export const chapters = (timeline) => timeline.chapters.map((c) => {
  const s = Math.floor(c.t0);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} ${c.title}\n`;
}).join('');

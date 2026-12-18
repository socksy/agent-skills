// Records a story page to MP4, one frame at a time, so the result is smooth
// whatever the machine's speed.
//
//   node record.mjs story.html out.mp4 [--fps 30] [--scale 1.2] [--gif]
//
// puppeteer-core is resolved from the current directory, so run
// `npm i puppeteer-core` in a scratch folder and run this from there.
// Chrome comes from $CHROME, or the usual install path. ffmpeg must be on PATH.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf(name); return i < 0 ? def : args.splice(i, 2)[1]; };
const fps = Number(flag('--fps', 30)), scale = Number(flag('--scale', 1.2));
const gif = args.includes('--gif'); if (gif) args.splice(args.indexOf('--gif'), 1);
const [page, out] = args;
if (!page || !out) { console.error('usage: node record.mjs story.html out.mp4 [--fps 30] [--scale 1.2] [--gif]'); process.exit(2); }

const puppeteer = createRequire(path.join(process.cwd(), 'x.js'))('puppeteer-core');
const chrome = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(p => fs.existsSync(p));
if (!chrome) { console.error('No Chrome found: set CHROME to its path'); process.exit(2); }

const frames = fs.mkdtempSync(path.join(os.tmpdir(), 'diagram-video-'));
const browser = await puppeteer.launch({executablePath: chrome, headless: true});
const tab = await browser.newPage();
const errors = [];
tab.on('pageerror', e => errors.push(e.message));
tab.on('console', m => m.type() === 'warn' && console.warn('page:', m.text()));
await tab.goto('file://' + path.resolve(page));
const {size, duration} = await tab.evaluate(() => ({size: window.SIZE, duration: window.DURATION}));
if (errors.length || !size) { console.error('The page failed to load:', errors.join('; ')); process.exit(1); }
await tab.setViewport({width: size[0], height: size[1], deviceScaleFactor: scale});

const n = Math.ceil(duration * fps);
for (let i = 0; i < n; i++) {
  await tab.evaluate(t => window.render(t), i / fps);
  await tab.screenshot({path: path.join(frames, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92});
}
await browser.close();

const input = ['-framerate', String(fps), '-i', path.join(frames, '%05d.jpg')];
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...input, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20',
  '-pix_fmt', 'yuv420p', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-movflags', '+faststart', out], {stdio: 'inherit'});
if (gif) {
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', path.join(frames, '%05d.jpg'),
    '-vf', 'fps=15,scale=1200:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse', '-loop', '0',
    out.replace(/\.mp4$/, '') + '.gif'], {stdio: 'inherit'});
}
fs.rmSync(frames, {recursive: true, force: true});
console.log(`${out}: ${n} frames, ${duration} s`);

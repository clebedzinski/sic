#!/usr/bin/env python3
"""Grok's Sics clips (animations/, 15 fps animated WebP, ~520 MB) -> phone-size animated AVIF with alpha (src/anim/).

  python3 tools/anim_build.py            (resumable: clips already made are skipped; --force remakes them)

- Standard clips 480x582 -> 240x292, Stage clips 960x1164 -> 480x582 (Sics stays the same size: show Stage at 2x),
  splash 780x1688 -> 586x1266. Odd sizes get one transparent row/column (yuv420 needs even sizes).
- Loops loop forever; one-shots, ins and outs play once and hold their last frame.
- Each loop also gets a still (its first frame, .webp) for reduced motion.
- src/anim/index.json: { id: { f: file, t: 'loop'|'once'|'in'|'out'|'still', ms, w, h, stage, l: mirror file or '' } }.
AV1 (libaom, crf 40) with an alpha plane: about 1/15 of the WebP size at the same look. Animated AVIF plays in an <img> in Chrome,
Android WebView and Safari 16.4+, with no autoplay rules (a <video> would need them)."""
import json, os, subprocess, sys, tempfile, shutil
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, 'animations'), os.path.join(ROOT, 'src', 'anim')
FORCE = '--force' in sys.argv
INDEX_ONLY = '--index-only' in sys.argv   # just (re)write index.json / index.js for the clips already made

def kind(t):
    t = (t or '').lower()
    return 'loop' if t.startswith('loop') else 'in' if t.startswith('in') else 'out' if t.startswith('out') else 'still' if t.startswith('still') else 'once'

def frames(path, scale):
    im = Image.open(path); n = getattr(im, 'n_frames', 1); out = []
    for i in range(n):
        im.seek(i); f = im.convert('RGBA'); w, h = f.size
        nw, nh = round(w * scale), round(h * scale)
        f = f.resize((nw, nh), Image.LANCZOS)
        if nw % 2 or nh % 2:
            c = Image.new('RGBA', (nw + nw % 2, nh + nh % 2), (0, 0, 0, 0)); c.paste(f, (0, 0)); f = c
        out.append(f)
    return out

def avif(fr, dst, loop):
    tmp = tempfile.mkdtemp(prefix='anim')
    try:
        for i, f in enumerate(fr): f.save(os.path.join(tmp, '%04d.png' % i))
        cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-framerate', '15', '-i', os.path.join(tmp, '%04d.png'),
               '-filter_complex', '[0:v]format=yuva420p,split[c][a];[a]alphaextract,format=gray[al]', '-map', '[c]', '-map', '[al]',
               '-c:v', 'libaom-av1', '-crf', '40', '-cpu-used', '6', '-row-mt', '1', '-pix_fmt:0', 'yuv420p', '-loop', str(loop), '-f', 'avif', dst + '.part']
        subprocess.run(cmd, check=True)
        os.replace(dst + '.part', dst)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

def main():
    m = json.load(open(os.path.join(SRC, 'manifest.json')))
    os.makedirs(OUT, exist_ok=True)
    idx = {}
    files = sorted(m['files'], key=lambda e: bool(e.get('is_mirror')))   # (mirrors last)
    if '--reverse' in sys.argv: files = files[::-1]                       # (a second worker from the other end)
    for n, e in enumerate(files):
        src = os.path.join(SRC, e['file'])
        cw, ch = map(int, e['canvas'].split('x'))
        scale = 0.75 if cw == 780 else 0.5
        k = kind(e.get('type'))
        name = os.path.basename(e['file'])
        still = name.endswith('.png') or 'still' in name or e.get('frames') == 1
        dst = os.path.join(OUT, name.rsplit('.', 1)[0] + ('.webp' if still else '.avif'))
        if INDEX_ONLY and not os.path.exists(dst): continue
        if not INDEX_ONLY and (FORCE or not os.path.exists(dst)):
            fr = frames(src, scale)
            if still or len(fr) == 1: fr[0].save(dst, format='WEBP', quality=82, alpha_quality=90, method=5)
            else: avif(fr, dst, 0 if k == 'loop' else 1)
            if k == 'loop' and len(fr) > 1: fr[0].save(dst.replace('.avif', '-still.webp'), format='WEBP', quality=80, alpha_quality=90, method=5)
            print('%3d/%d %-40s %6d KB' % (n + 1, len(files), os.path.basename(dst), os.path.getsize(dst) // 1000), flush=True)
        w, h = round(cw * scale), round(ch * scale); w += w % 2; h += h % 2
        if not os.path.exists(dst): continue                               # (the other worker hasn't got there)
        rid = e['id'] + ('-l' if e.get('is_mirror') else '')
        idx[rid] = {'f': os.path.basename(dst), 't': 'still' if still else k, 'ms': round(float(e.get('length_s') or 0) * 1000), 'w': w, 'h': h,
                    'stage': cw == 960, 'splash': cw == 780}
        if k == 'loop' and not still and os.path.exists(dst.replace('.avif', '-still.webp')): idx[rid]['s'] = os.path.basename(dst).replace('.avif', '-still.webp')
    for rid, v in idx.items():
        v['l'] = rid + '-l' if not rid.endswith('-l') and (rid + '-l') in idx else ''
    json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'), sort_keys=True)
    open(os.path.join(OUT, 'index.js'), 'w').write('/* Sics\'s clips (tools/anim_build.py). */\nwindow.SIC_ANIM = ' + json.dumps(idx, separators=(',', ':'), sort_keys=True) + ';\n')
    tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print('done: %d clips, %.1f MB' % (len(idx), tot / 1e6))

if __name__ == '__main__':
    main()

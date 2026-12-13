#!/usr/bin/env python3
"""Build the web edition (GitHub Pages) from the app's own files.

  python3 tools/make_site.py            -> out/site/ (the Publish SIC workflow runs this on every push; --zip also writes out/site.zip)

src/app/   the app's web files, exactly as they go into the APK's assets (index.html, sic/, vendor/, manual/)
src/web/   what only the web edition has: icons/, manifest.webmanifest, sic-pwa.js, the service worker template (sw.js)
src/anim/  Sics's clips (tools/anim_build.py) -> sic/anim/ in both editions

The web edition leaves out what only works in the Android app (the floating panel's over-other-apps window, Sics over apps,
the // <android-only> ... // </android-only> blocks) and adds the install-as-an-app bits and an offline service worker.
Sics's clips aren't stored up front (there are hundreds); each is kept the first time it's shown."""
import hashlib, json, os, re, shutil, sys, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP, WEB, ANIM, OUT = (os.path.join(ROOT, *p) for p in (('src', 'app'), ('src', 'web'), ('src', 'anim'), ('out', 'site')))
ANDROID_ONLY = {'sic/buddy.html', 'sic/buddy.js', 'sic/overlay-wx.js', 'sic/overlay.html'}

def sub(s, old, new, name, count=1):
    if old not in s: sys.exit('make_site: anchor not found: ' + name)
    return s.replace(old, new, count if count else -1) if count else s.replace(old, new)

def main():
    if os.path.exists(OUT): shutil.rmtree(OUT)
    shutil.copytree(APP, OUT, ignore=shutil.ignore_patterns('anim'))
    for f in ANDROID_ONLY:
        p = os.path.join(OUT, f)
        if os.path.exists(p): os.remove(p)
    for f in os.listdir(os.path.join(OUT, 'sic')):
        if f.endswith('.js'):
            p = os.path.join(OUT, 'sic', f); s = open(p, encoding='utf-8').read()
            t = re.sub(r'[ \t]*// <android-only>.*?// </android-only>[^\n]*\n', '', s, flags=re.S)
            if t != s: open(p, 'w', encoding='utf-8').write(t)
    p = os.path.join(OUT, 'sic', 'sic-settings.js'); s = open(p, encoding='utf-8').read()
    s = sub(s, "{ id: 'float', title: 'Floating panel', icon: 'fa-compress', hue: 152, kw:", "{ id: 'float', title: 'Floating panel', icon: 'fa-compress', hue: 152, show: function () { return false; }, kw:", 'float group', 0)
    s = sub(s, "      { id: 'flt', icon: 'fa-compress', label: 'Float now', on: false, act: true }\n    ];\n", "      { id: 'flt', icon: 'fa-compress', label: 'Float now', on: false, act: true }\n    ];\n    q = q.filter(function (x) { return x.id !== 'flt'; });\n", 'Float now pill')
    s = sub(s, "' · your data stays on this phone.' },", "' · your data stays on this device.' },", 'about line')
    open(p, 'w', encoding='utf-8').write(s)
    p = os.path.join(OUT, 'index.html'); s = open(p, encoding='utf-8').read()
    s = sub(s, '  <title>Strength In Character</title>\n', '''  <title>Strength In Character</title>
  <script>window.SIC_WEB = true;</script>
  <link rel="manifest" href="manifest.webmanifest" />
  <link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png" />
  <link rel="apple-touch-icon" href="icons/apple-touch-icon.png" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="SIC" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="copyright" content="© 2026 Corey Lebedzinski (&quot;SicksStars&quot;). All rights reserved." />
  <meta name="description" content="Strength In Character: a workout logger with a robot coach. Works offline; your data stays on your device." />
''', 'head')
    s = sub(s, '<script src="sic/sic-manual.js"></script>\n', '<script src="sic/sic-manual.js"></script>\n<script src="sic/sic-pwa.js"></script>\n', 'pwa script')
    open(p, 'w', encoding='utf-8').write(s)
    shutil.copytree(os.path.join(WEB, 'icons'), os.path.join(OUT, 'icons'))
    for f in ('manifest.webmanifest', '.nojekyll'): shutil.copy(os.path.join(WEB, f), os.path.join(OUT, f))
    shutil.copy(os.path.join(WEB, 'sic-pwa.js'), os.path.join(OUT, 'sic', 'sic-pwa.js'))
    if os.path.isdir(ANIM): shutil.copytree(ANIM, os.path.join(OUT, 'sic', 'anim'))
    # the service worker: everything but the clips is stored on first visit
    files, h = [], hashlib.sha1()
    for dp, dn, fn in os.walk(OUT):
        dn.sort()
        for f in sorted(fn):
            rel = os.path.relpath(os.path.join(dp, f), OUT).replace(os.sep, '/')
            if rel in ('sw.js', '.nojekyll') or rel.startswith('sic/anim/'): continue
            files.append(rel); h.update(rel.encode()); h.update(open(os.path.join(dp, f), 'rb').read())
    ver = re.search(r"SIC\.version = '([0-9.]+)'", open(os.path.join(OUT, 'sic', 'sic-core.js'), encoding='utf-8').read()).group(1)
    tpl = open(os.path.join(WEB, 'sw.js'), encoding='utf-8').read()
    tpl = re.sub(r"var CACHE = '[^']*';", "var CACHE = 'sic-web-%s-%s';" % (ver, h.hexdigest()[:10]), tpl)
    tpl = re.sub(r'var FILES = \[.*?\n\];', 'var FILES = [\n' + ',\n'.join(' ' + json.dumps(x) for x in ['./'] + files) + '\n];', tpl, flags=re.S)
    ah = hashlib.sha1()
    if os.path.isdir(ANIM):
        for f in sorted(os.listdir(ANIM)): ah.update(f.encode()); ah.update(str(os.path.getsize(os.path.join(ANIM, f))).encode())
    tpl = re.sub(r"var ANIM = '[^']*';", "var ANIM = 'sic-anim-%s';" % ah.hexdigest()[:10], tpl)
    open(os.path.join(OUT, 'sw.js'), 'w', encoding='utf-8').write(tpl)
    if '--zip' in sys.argv:                                                                 # (a zip to hand over; the site itself is built in the workflow now)
        z = os.path.join(ROOT, 'out', 'site.zip')
        with zipfile.ZipFile(z + '.part', 'w', zipfile.ZIP_DEFLATED) as zf:
            for dp, dn, fn in os.walk(OUT):
                for f in fn:
                    full = os.path.join(dp, f); zf.write(full, os.path.relpath(full, OUT))
        os.replace(z + '.part', z)
    print('web edition %s: %d files stored up front, out/site' % (ver, len(files)))

if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Print a binary AndroidManifest.xml (from an APK) as text. Only what's needed to read SIC's own manifest back."""
import struct, sys
ANDROID = 'http://schemas.android.com/apk/res/android'
# attribute resource ids -> names (the ones SIC uses)
RES = {0x01010003: 'name', 0x01010000: 'theme', 0x01010001: 'label', 0x01010002: 'icon', 0x0101021b: 'versionCode', 0x0101021c: 'versionName',
       0x0101020c: 'minSdkVersion', 0x01010270: 'targetSdkVersion', 0x01010010: 'exported', 0x01010006: 'permission', 0x01010202: 'targetActivity',
       0x0101001d: 'launchMode', 0x0101001f: 'configChanges', 0x0101022b: 'windowSoftInputMode', 0x0101000e: 'enabled', 0x01010011: 'process',
       0x0101001e: 'screenOrientation', 0x01010024: 'value', 0x01010025: 'resource', 0x0101026c: 'hardwareAccelerated', 0x010103af: 'usesCleartextTraffic',
       0x01010573: 'foregroundServiceType', 0x0101001a: 'taskAffinity', 0x0101000f: 'debuggable', 0x01010280: 'allowBackup', 0x01010490: 'supportsRtl',
       0x01010027: 'mimeType', 0x01010028: 'scheme', 0x01010029: 'host', 0x0101002a: 'port', 0x0101002b: 'path', 0x0101002c: 'pathPrefix',
       0x01010003 + 0: 'name', 0x0101057a: 'requestLegacyExternalStorage', 0x0101020d: 'maxSdkVersion', 0x01010018: 'excludeFromRecents',
       0x0101000b: 'noHistory', 0x010104ee: 'resizeableActivity', 0x0101001c: 'alwaysRetainTaskState', 0x01010022: 'stateNotNeeded',
       0x01010032: 'directBootAware' }
def strings(b, off):
    hsz, typ = struct.unpack_from('<HH', b, off)[1], 0
    n, sn, flags, so, sso = struct.unpack_from('<IIIII', b, off + 8)
    utf8 = flags & 0x100; base = off + so; out = []
    offs = struct.unpack_from('<%dI' % n, b, off + 28)
    for o in offs:
        p = base + o
        if utf8:
            l = b[p]; p += 2 if l & 0x80 else 1
            l2 = b[p]
            if l2 & 0x80: l2 = ((l2 & 0x7f) << 8) | b[p + 1]; p += 2
            else: p += 1
            out.append(b[p:p + l2].decode('utf-8', 'replace'))
        else:
            l = struct.unpack_from('<H', b, p)[0]; p += 2
            if l & 0x8000: l = ((l & 0x7fff) << 16) | struct.unpack_from('<H', b, p)[0]; p += 2
            out.append(b[p:p + 2 * l].decode('utf-16-le', 'replace'))
    return out
def main(path):
    b = open(path, 'rb').read(); off = 8; S = []; ids = []; depth = 0; out = []; ns = {}
    while off < len(b):
        typ, hsz, size = struct.unpack_from('<HHI', b, off)
        if typ == 0x0001: S = strings(b, off)
        elif typ == 0x0180: ids = list(struct.unpack_from('<%dI' % ((size - 8) // 4), b, off + 8))
        elif typ == 0x0100: pass
        elif typ == 0x0102:
            nsi, name, aoff, asz, acnt = struct.unpack_from('<iiHHH', b, off + 16 + 4)[0:5] if False else (None, None, None, None, None)
            _, _, ns_i, name_i, astart, asize, acount = struct.unpack_from('<IIiiHHH', b, off + 8)
            attrs = []
            for k in range(acount):
                a = off + 16 + astart + k * asize
                ans, aname, araw, vsz, _, vtyp, vdata = struct.unpack_from('<iiiHBBI', b, a)
                n = S[aname] if aname >= 0 and S[aname] else ''
                if aname >= 0 and aname < len(ids) and ids[aname] in RES: n = RES[ids[aname]]
                elif aname >= 0 and aname < len(ids): n = n or ('0x%08x' % ids[aname])
                pre = 'android:' if ans >= 0 and S[ans] == ANDROID else ''
                if araw >= 0: v = S[araw]
                elif vtyp == 0x03: v = S[vdata]
                elif vtyp == 0x12: v = 'true' if vdata else 'false'
                elif vtyp in (0x10, 0x11): v = str(vdata if vdata < 0x80000000 else vdata - 0x100000000) if vtyp == 0x10 else hex(vdata)
                elif vtyp == 0x01: v = '@0x%08x' % vdata
                else: v = '(type 0x%x) 0x%x' % (vtyp, vdata)
                attrs.append('%s%s="%s"' % (pre, n, v.replace('"', '&quot;')))
            tag = S[name_i]
            out.append('  ' * depth + '<' + tag + (' ' + ' '.join(attrs) if attrs else '') + '>')
            depth += 1
        elif typ == 0x0103:
            depth -= 1; _, _, ns_i, name_i = struct.unpack_from('<IIii', b, off + 8)
            out.append('  ' * depth + '</' + S[name_i] + '>')
        off += size
    print('\n'.join(out))
if __name__ == '__main__':
    main(sys.argv[1])

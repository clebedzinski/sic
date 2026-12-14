#!/usr/bin/env python3
"""Sign an APK with SIC's key (APK Signature Scheme v2; minSdk 24 needs nothing older), and check a signature.

  python3 tools/apksign.py newkey  KEY.p12 PASSFILE      make a key (RSA 3072, self-signed, 30 years); the password goes in PASSFILE
  python3 tools/apksign.py sign    KEY.p12 PASSFILE IN.apk OUT.apk
  python3 tools/apksign.py verify  OUT.apk               checks the v2 block: digests, signature, prints the certificate's SHA-256

The key is NOT in the repo (it's public). It lives in /mnt/user-data/outputs/sic-signing/ (kept across workspace resets)
and a copy in Corey's Google Drive (SIC signing key). Lose every copy and the next APK can't update the installed app."""
import hashlib, os, secrets, struct, sys, datetime
from cryptography import x509
from cryptography.x509.oid import NameOID
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives.serialization import pkcs12

MAGIC = b'APK Sig Block 42'
V2_ID = 0x7109871A
ALG = 0x0103          # RSASSA-PKCS1-v1_5 with SHA2-256 (chunked)

def lp(b): return struct.pack('<I', len(b)) + b
def lpseq(items): return lp(b''.join(lp(i) for i in items))

def eocd_at(d):
    for i in range(len(d) - 22, max(-1, len(d) - 65558), -1):
        if d[i:i + 4] == b'PK\x05\x06': return i
    raise SystemExit('not a zip')

def sections(d):
    e = eocd_at(d)
    cd_size, cd_off = struct.unpack_from('<II', d, e + 12)
    return cd_off, cd_size, e

def chunk_digest(parts):
    digests = []
    for p in parts:
        for i in range(0, len(p), 1 << 20):
            c = p[i:i + (1 << 20)]
            digests.append(hashlib.sha256(b'\xa5' + struct.pack('<I', len(c)) + c).digest())
    return hashlib.sha256(b'\x5a' + struct.pack('<I', len(digests)) + b''.join(digests)).digest()

def has_block(d, cd_off):
    return cd_off >= 32 and d[cd_off - 16:cd_off] == MAGIC

def newkey(p12, passfile):
    if os.path.exists(p12): raise SystemExit(p12 + ' exists; not overwriting a signing key')
    key = rsa.generate_private_key(public_exponent=65537, key_size=3072)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'SIC'), x509.NameAttribute(NameOID.ORGANIZATION_NAME, 'SicksStars'), x509.NameAttribute(NameOID.COUNTRY_NAME, 'US')])
    now = datetime.datetime(2026, 12, 14, tzinfo=datetime.timezone.utc)
    cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key()).serial_number(x509.random_serial_number())
            .not_valid_before(now).not_valid_after(now + datetime.timedelta(days=365 * 30)).sign(key, hashes.SHA256()))
    pw = secrets.token_urlsafe(24)
    os.makedirs(os.path.dirname(os.path.abspath(p12)), exist_ok=True)
    open(p12, 'wb').write(pkcs12.serialize_key_and_certificates(b'sic', key, cert, None, serialization.BestAvailableEncryption(pw.encode())))
    open(passfile, 'w').write(pw + '\n')
    print('new key', p12, 'cert sha256', hashlib.sha256(cert.public_bytes(serialization.Encoding.DER)).hexdigest())

def load(p12, passfile):
    pw = open(passfile).read().strip().encode()
    key, cert, _ = pkcs12.load_key_and_certificates(open(p12, 'rb').read(), pw)
    return key, cert

def sign(p12, passfile, src, dst):
    key, cert = load(p12, passfile)
    d = open(src, 'rb').read()
    cd_off, cd_size, e = sections(d)
    if has_block(d, cd_off): raise SystemExit('already signed: sign the unsigned APK')
    zip_part, cd, eocd = d[:cd_off], d[cd_off:cd_off + cd_size], bytearray(d[e:])
    digest = chunk_digest([zip_part, cd, bytes(eocd)])                     # (EOCD as is: its CD offset is where the block will start)
    cert_der = cert.public_bytes(serialization.Encoding.DER)
    signed_data = lpseq([struct.pack('<I', ALG) + lp(digest)]) + lpseq([cert_der]) + lp(b'')
    sig = key.sign(signed_data, padding.PKCS1v15(), hashes.SHA256())
    pub = key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    signer = lp(signed_data) + lpseq([struct.pack('<I', ALG) + lp(sig)]) + lp(pub)
    v2 = lpseq([signer])
    pair = struct.pack('<Q', 4 + len(v2)) + struct.pack('<I', V2_ID) + v2
    size = len(pair) + 8 + 16                                               # pairs + the second size field + magic
    block = struct.pack('<Q', size) + pair + struct.pack('<Q', size) + MAGIC
    struct.pack_into('<I', eocd, 16, cd_off + len(block))                   # the CD moved by the block's length
    open(dst, 'wb').write(zip_part + block + cd + bytes(eocd))
    print('signed', dst, os.path.getsize(dst), 'bytes')

def verify(path):
    d = open(path, 'rb').read()
    cd_off, cd_size, e = sections(d)
    if not has_block(d, cd_off): raise SystemExit('no APK signing block')
    size2 = struct.unpack_from('<Q', d, cd_off - 24)[0]
    start = cd_off - size2 - 8
    if struct.unpack_from('<Q', d, start)[0] != size2: raise SystemExit('signing block sizes differ')
    p = start + 8; v2 = None
    while p < cd_off - 24:
        ln, pid = struct.unpack_from('<QI', d, p)
        if pid == V2_ID: v2 = d[p + 12:p + 8 + ln]
        p += 8 + ln
    if v2 is None: raise SystemExit('no v2 signature')
    def rd(b, o): n = struct.unpack_from('<I', b, o)[0]; return b[o + 4:o + 4 + n], o + 4 + n
    signers, _ = rd(v2, 0); signer, _ = rd(signers, 0)
    sd, o = rd(signer, 0); sigs, o = rd(signer, o); pub, o = rd(signer, o)
    digs, q = rd(sd, 0); certs, q = rd(sd, q)
    dg, _ = rd(digs, 0); alg = struct.unpack_from('<I', dg, 0)[0]; want, _ = rd(dg, 4)
    cert_der, _ = rd(certs, 0)
    s1, _ = rd(sigs, 0); salg = struct.unpack_from('<I', s1, 0)[0]; sig, _ = rd(s1, 4)
    eocd = bytearray(d[e:]); struct.pack_into('<I', eocd, 16, start)
    got = chunk_digest([d[:start], d[cd_off:cd_off + cd_size], bytes(eocd)])
    if alg != ALG or salg != ALG: raise SystemExit('unexpected algorithm %x' % alg)
    if got != want: raise SystemExit('DIGEST MISMATCH: the APK changed after signing')
    pk = serialization.load_der_public_key(pub)
    pk.verify(sig, sd, padding.PKCS1v15(), hashes.SHA256())
    cert = x509.load_der_x509_certificate(cert_der)
    if cert.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo) != pub: raise SystemExit('certificate and public key differ')
    print('v2 signature OK:', path, '| cert', cert.subject.rfc4514_string(), '| sha256', hashlib.sha256(cert_der).hexdigest())

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['newkey']: newkey(a[1], a[2])
    elif a[:1] == ['sign']: sign(a[1], a[2], a[3], a[4])
    elif a[:1] == ['verify']: verify(a[1])
    else: print(__doc__)

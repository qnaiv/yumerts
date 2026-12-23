"""試作を公開用にまとめる（python3 tools/build.py）
- フォント（Fusion Pixel、SIL OFL 1.1）を、ソースで使っている字だけに絞って js/font.js に入れる
- src/ を dist/ へ写す。公開は dist/ の中身をそのまま上げる
"""
import base64, io, pathlib, shutil
from fontTools import subset
from fontTools.ttLib import TTFont
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, DIST, FONT = ROOT/'src', ROOT/'dist', ROOT/'font'
text = ''.join(p.read_text('utf-8') for p in SRC.rglob('*') if p.suffix in ('.js', '.html'))
chars = set(text) | set(chr(c) for c in range(0x20, 0x7f)) | set('〇一二三四五六七八九十−')
chars = ''.join(sorted(c for c in chars if c >= ' '))
if DIST.exists(): shutil.rmtree(DIST)
shutil.copytree(SRC, DIST)
out = {}
for name in ('FP12', 'FP10'):
    f = TTFont(FONT/f'{name}.woff2')
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = []; opt.name_IDs = ['*']; opt.notdef_outline = True
    s = subset.Subsetter(opt); s.populate(text=chars); s.subset(f)
    b = io.BytesIO(); f.flavor = 'woff2'; f.save(b); out[name] = base64.b64encode(b.getvalue()).decode()
js = '// Fusion Pixel Font (c) TakWolf, SIL Open Font License 1.1（font-license.txt）。使う字だけに絞ってある\nconst FONTS=' + '{' + ','.join(f"{k}:'{v}'" for k, v in out.items()) + '};\n'
(DIST/'js'/'font.js').write_text(js, 'utf-8')
shutil.copy(FONT/'font-license.txt', DIST/'font-license.txt')
print('chars', len(chars), 'font.js', len(js)//1024, 'KB')
for p in sorted(DIST.rglob('*')):
    if p.is_file(): print(' ', p.relative_to(DIST), p.stat().st_size)

"""Generate web-sized copies; keep originals and update page asset references."""
from pathlib import Path
from PIL import Image, ImageOps
import hashlib, json, re
root=Path(__file__).resolve().parent.parent
files=[root/'index.html',root/'landing.js',root/'landing.css']
texts={p:p.read_text() for p in files}
out=root/'images/web';out.mkdir(exist_ok=True)
report=[]
for p in sorted((root/'images').rglob('*')):
    if not p.is_file() or p.suffix.lower() not in ('.png','.jpg','.jpeg','.gif') or 'web' in p.parts or p.name=='icon.png': continue
    rel=p.relative_to(root).as_posix()
    referenced=any(rel in t for t in texts.values())
    with Image.open(p) as original:
        if getattr(original,'is_animated',False): continue # preserve motion; no static conversion
        im=ImageOps.exif_transpose(original).convert('RGBA' if 'A' in original.getbands() else 'RGB')
        limit=1280 if '/personal/' in rel or '/projects/' not in rel else 2560
        im.thumbnail((limit,limit),Image.Resampling.LANCZOS)
        digest=hashlib.sha256(p.read_bytes()).hexdigest()[:10]
        dest=out/(p.stem+'-'+digest+'.webp')
        im.save(dest,'WEBP',quality=85,method=6)
    if dest.stat().st_size>=p.stat().st_size:
        dest.unlink();continue
    new=dest.relative_to(root).as_posix()
    for f in texts: texts[f]=texts[f].replace(rel,new)
    report.append({'source':rel,'output':new,'before':p.stat().st_size,'after':dest.stat().st_size,'referenced':referenced})
for p,t in texts.items():p.write_text(t)
(root/'scripts/image-optimization-report.json').write_text(json.dumps(report,indent=2))
for scope,rows in [('all',report),('referenced',[r for r in report if r['referenced']])]:
    print(scope,len(rows),sum(r['before'] for r in rows),sum(r['after'] for r in rows))

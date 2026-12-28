"""Pakker appens billeder i én fil og gør dem mindre, så udkastet er hurtigt at åbne."""
import base64, io, json, pathlib, sys
from PIL import Image

rod = pathlib.Path(__file__).resolve().parents[2]
ud = pathlib.Path(__file__).parent / 'ud'
out = {}
for mappe, bredde, q in [('recipe-photos', 520, 55), ('ingredients', 96, 70), ('equipment', 96, 70), ('notes', 640, 60), ('staples', 96, 70), ('themes', 96, 70)]:
    for f in sorted((rod / 'public' / mappe).glob('*.webp')):
        im = Image.open(f)
        im.thumbnail((bredde, bredde))
        b = io.BytesIO()
        im.save(b, 'WEBP', quality=q)
        out[f'{mappe}/{f.name}'] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
out['ude-at-spise.svg'] = 'data:image/svg+xml;base64,' + base64.b64encode((rod / 'public/ude-at-spise.svg').read_bytes()).decode()
(ud / 'billeder.js').write_text('window.BILLEDER=' + json.dumps(out))
# Statuslinjen på telefonrammen: samme luft foroven som i appen på en telefon
css = ud / 'app.css'
t = css.read_text().replace('env(safe-area-inset-top)', 'var(--udkast-top,0px)').replace('env(safe-area-inset-top,0px)', 'var(--udkast-top,0px)')
css.unlink()
for n in ('app.html', 'index.html'):
    (ud / n).write_text((pathlib.Path(__file__).parent / n).read_text().replace('<!--css-->', f'<style>{t}</style>'))
print({p.name: p.stat().st_size // 1024 for p in ud.iterdir()})

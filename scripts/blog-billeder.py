"""Laver de små fotos til retterne i artiklerne ud fra appens egne. Kræver Pillow."""
import re
from pathlib import Path
from PIL import Image

rod = Path(__file__).resolve().parent.parent
for artikel in (rod / 'blog').glob('*.html'):
    for ret in re.findall(r'data-ret="([\w-]+)"', artikel.read_text()):
        foto, til = rod / f'public/recipe-photos/hz-{ret}.webp', rod / f'hjemmeside/billeder/lille-{ret}.webp'
        if foto.exists() and not til.exists():
            Image.open(foto).resize((400, 300), Image.LANCZOS).save(til, 'WEBP', quality=76, method=6)
            print(til.name)

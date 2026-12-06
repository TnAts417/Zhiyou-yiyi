"""Import supplied overlay artwork without resizing, cropping or repainting."""
from pathlib import Path
from PIL import Image
import hashlib, json

root = Path(__file__).resolve().parents[1]
source = Path('D:/College/Zhihu/素材v2.0')
out = root / 'public/assets/court-overlay'
out.mkdir(parents=True, exist_ok=True)
records = []
for filename, name in [('菜单.png', 'menu-cover'), ('结案文书.png', 'closing-document')]:
    path = source / filename
    im = Image.open(path).convert('RGBA')
    original_alpha = im.getchannel('A').getextrema()
    pixels = list(im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata())
    green = 0
    cleaned = []
    for r, g, b, a in pixels:
        # Neither supplied material has saturated green. Remove chroma-key edge residue only.
        if name == 'menu-cover' and g > r + 25 and g > b + 20:
            a = 0
            green += 1
        elif name == 'closing-document':
            # Supplied paper is capped at alpha 254, with faint exterior dust. Keep smooth edges.
            a = max(0, min(255, round((a - 16) * 255 / 238)))
        elif a < 16:
            a = 0
        cleaned.append((r, g, b, a) if a else (0, 0, 0, 0))
    im.putdata(cleaned)
    target = out / (name + '.webp')
    im.save(target, lossless=True)
    records.append({'source': str(path), 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
                    'size': list(im.size), 'ratio': im.width / im.height, 'mode': 'RGBA',
                    'sourceAlpha': original_alpha, 'outputAlpha': im.getchannel('A').getextrema(),
                    'output': '/assets/court-overlay/' + target.name,
                    'outputSha256': hashlib.sha256(target.read_bytes()).hexdigest(),
                    'removedGreenPixels': green, 'resized': False, 'cropped': False})
notebook = root / 'public/assets/hall-v31/case-notebook-v2.webp'
records.append({'source': str(source / '手记新.png'), 'size': [1535, 864], 'ratio': 1535 / 864,
                'output': '/assets/hall-v31/case-notebook-v2.webp', 'reused': True,
                'outputSha256': hashlib.sha256(notebook.read_bytes()).hexdigest()})
(out / 'manifest.json').write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(records, ensure_ascii=True, indent=2))

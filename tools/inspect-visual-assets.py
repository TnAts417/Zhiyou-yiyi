"""Read-only source inventory and contact sheets. Never modifies original artwork."""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

source = Path(sys.argv[1])
destination = Path('tmp/visual-check')
destination.mkdir(parents=True, exist_ok=True)
files = sorted({str(p.resolve()).casefold(): p for p in source.rglob('*') if p.is_file() and p.suffix.lower() in {'.png', '.webp', '.jpg', '.jpeg', '.svg'}}.values(), key=lambda p: p.relative_to(source).as_posix())
records = []
for index, path in enumerate(files):
    record = {'number':index + 1, 'source':path.relative_to(source).as_posix(), 'bytes':path.stat().st_size, 'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
    try:
        with Image.open(path) as picture:
            record.update(format=picture.format, width=picture.width, height=picture.height, alpha='A' in picture.getbands())
            if record['alpha']:
                channel = picture.getchannel('A')
                record.update(alphaRange=channel.getextrema(), visibleBounds=channel.getbbox(), transparent=channel.getextrema()[0] < 255)
    except Exception as error:
        record['inspectionError'] = str(error)
    records.append(record)
(destination / 'inventory.json').write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding='utf-8')
font = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 15)
for group, subset in [('characters',[r for r in records if '人物素材/' in r['source'] or '刘看山' in r['source'] or any(n in r['source'] for n in ['检察官.png','律师.png'])]), ('scenes',[r for r in records if not ('人物素材/' in r['source'] or '刘看山' in r['source'] or any(n in r['source'] for n in ['检察官.png','律师.png']))])]:
    for offset in range(0,len(subset),16):
        batch = subset[offset:offset+16]
        sheet = Image.new('RGB',(1200,320*((len(batch)+3)//4)), '#50545a')
        draw = ImageDraw.Draw(sheet)
        for slot, record in enumerate(batch):
            x, y = slot%4*300, slot//4*320
            try:
                with Image.open(source / record['source']) as original:
                    thumbnail = original.convert('RGBA')
                    thumbnail.thumbnail((290,260))
                    sheet.paste(thumbnail,(x+(300-thumbnail.width)//2,y),thumbnail)
            except Exception:
                pass
            label = f"{record['number']}: {record['source']}"
            draw.text((x+5,y+264),label[:26],font=font,fill='#fff4dc')
            draw.text((x+5,y+286),label[26:52],font=font,fill='#fff4dc')
        sheet.save(destination / f'{group}-{offset//16+1}.jpg')
print(json.dumps(records,ensure_ascii=False,indent=2))

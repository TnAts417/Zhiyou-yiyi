"""Package actual Playwright screenshots as lossless WebP. No resizing or retouching."""
from pathlib import Path
from PIL import Image
import json, html

root = Path(__file__).resolve().parents[1]
source = root / 'outputs/court-overlay-v11'
out = root / 'docs/release-images/court-overlay-v11'
out.mkdir(parents=True, exist_ok=True)
records = []
for phase in ['before', 'after']:
    names = ['record-1440x900', 'closing-1440x900', 'menu-1440x900']
    if phase == 'after':
        names += ['record-empty', 'record-player-con', 'record-claim-edit', 'closing-filled', 'record-long-1280x800', 'record-long-bottom-390x844',
                  'closing-long-390x844', 'closing-long-844x390', 'menu-long-320x640', 'menu-long-844x390',
                  'menu-save-failed', 'new-case-overwrite-warning', 'saved-at-gate', 'restored-court',
                  'archive-error', 'concede-error', 'archived-verdict', 'conceded-verdict']
    target = out / phase
    target.mkdir(exist_ok=True)
    for name in names:
        original = source / phase / (name + '.png')
        image = Image.open(original)
        dest = target / (name + '.webp')
        image.save(dest, lossless=True)
        records.append({'phase': phase, 'name': name, 'size': list(image.size),
                        'file': f'{phase}/{name}.webp', 'original': str(original.relative_to(root)),
                        'conversion': 'Lossless WebP, no resizing or retouching'})
(out / 'manifest.json').write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding='utf-8')
cards = ''.join(f'<figure><a href="{r["file"]}"><img loading="lazy" src="{r["file"]}" alt="{html.escape(r["name"])}"></a><figcaption>{r["phase"]} / {r["name"]} / {r["size"][0]}×{r["size"][1]}</figcaption></figure>' for r in records)
(out / 'index.html').write_text('''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Court Overlay V1.1 运行截图</title><style>body{margin:24px;background:#202428;color:#e5d7bc;font:16px/1.7 system-ui}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:24px}figure{margin:0}img{display:block;width:100%;height:310px;object-fit:contain;background:#15191d}figcaption{overflow-wrap:anywhere;font-size:13px;margin-top:8px}a:focus-visible{outline:3px solid #b99a60}</style><h1>Court Overlay V1.1 运行截图</h1><p>全部来自本机实际运行的隔离浏览器上下文。长文本和异常状态使用标明的测试夹具；不代表真实玩家进程。点击查看原尺寸。截图无修图、裁切或缩放，WebP 无损编码；原始 PNG 保存在 outputs/court-overlay-v11。</p><main>''' + cards + '</main></html>', encoding='utf-8')
print(f'Exported {len(records)} screenshots, {sum((out / r["file"]).stat().st_size for r in records) / 1024 / 1024:.2f} MiB')

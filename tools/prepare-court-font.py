"""Convert the unmodified OFL Noto Serif SC variable font to self-hosted WOFF2."""
import argparse,hashlib,json,shutil
from pathlib import Path
from fontTools.ttLib import TTFont
parser=argparse.ArgumentParser()
parser.add_argument('--source',type=Path,required=True)
parser.add_argument('--out',type=Path,required=True)
args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=True)
source=args.source/'NotoSerifSC-variable.ttf';target=args.out/'archive-serif-sc-variable.woff2'
font=TTFont(source);font.flavor='woff2';font.save(target)
shutil.copy2(args.source/'OFL.txt',args.out/'OFL.txt')
cmap=font.getBestCmap()
metadata={'family':'Noto Serif SC','cssFamily':'Archive Serif SC','license':'SIL Open Font License 1.1','source':'https://github.com/google/fonts/tree/main/ofl/notoserifsc','sourceFont':'https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC[wght].ttf','sourceSHA256':hashlib.sha256(source.read_bytes()).hexdigest(),'woff2SHA256':hashlib.sha256(target.read_bytes()).hexdigest(),'bytes':target.stat().st_size,'glyphCoverage':len(cmap),'conversion':'Full variable font; no subsetting, redrawing or glyph modification','weightAxis':[a.minValue for a in font['fvar'].axes if a.axisTag=='wght']+[a.maxValue for a in font['fvar'].axes if a.axisTag=='wght']}
assert all(ord(c) in cmap for c in '知有异议庭审刘看山律师检察官回应追问证物陈述理由与条件核实前提依据指出推理问题')
(args.out/'source.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(metadata,ensure_ascii=True))

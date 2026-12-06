"""Deterministic V3 asset calibration. Originals are read-only. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw
import hashlib, json, argparse
parser=argparse.ArgumentParser()
parser.add_argument('--source', default=r'D:/College/Zhihu/素材v2.0')
parser.add_argument('--project', default=str(Path(__file__).resolve().parents[1]))
a=parser.parse_args(); source=Path(a.source); root=Path(a.project)
out=root/'public/assets/court-v3'; out.mkdir(parents=True,exist_ok=True)
proof=root/'outputs/court-v3'; proof.mkdir(parents=True,exist_ok=True)
records=[]
def inspect(path):
 im=Image.open(path).convert('RGBA'); alpha=im.getchannel('A')
 return {'source':str(path),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'size':list(im.size),'alpha':alpha.getextrema()[0]<255,'bounds':list(alpha.getbbox()),'solidBounds':list(alpha.point(lambda v:255 if v>32 else 0).getbbox())},im
def layer(id,filename,transform=None):
 info,im=inspect(source/filename)
 if transform:
  # Low-alpha dust outside the supplied desk is removed; furniture itself is unchanged.
  im.putalpha(im.getchannel('A').point(lambda v:0 if v<16 else v))
  crop=(73,310,1600,817); scale=.413
  desk=im.crop(crop); desk=desk.resize((round(desk.width*scale),round(desk.height*scale)),Image.Resampling.LANCZOS)
  im=Image.new('RGBA',(1672,941)); im.alpha_composite(desk,(521,319))
  info['transform']={'crop':list(crop),'scale':scale,'offset':[521,319],'alphaNoiseThreshold':16}
 else: info['transform']={'scale':1,'offset':[0,0]}
 im.save(out/(id+'.webp'),lossless=True)
 info.update(id=id,src='/assets/court-v3/'+id+'.webp',version='court-v3',outputSize=list(im.size),outputBounds=list(im.getchannel('A').point(lambda v:255 if v>16 else 0).getbbox()))
 records.append(info);return im
master=layer('reference','02主法庭新.png')
bg=layer('background','CT03.png')
judge=layer('judge-desk','法官桌子.png',True)
left=layer('left-desk','CT01_left_counsel_desk.png')
right=layer('right-desk','CT02_right_prosecutor_desk.png')
restored=bg.copy()
for im in [judge,left,right]:restored.alpha_composite(im)
restored.convert('RGB').save(proof/'restored.png')
comparison=Image.new('RGB',(1672*2,991),'#25323d');comparison.paste(master,(0,50));comparison.paste(restored,(1672,50));d=ImageDraw.Draw(comparison);d.text((20,15),'CT00 / supplied reference',(230,220,200));d.text((1692,15),'CT01 + CT02 + CT03 + CT04 / restored without characters',(230,220,200));comparison.resize((2006,595)).save(proof/'restoration-comparison.jpg')
# Identical head x, head-top and visible height per identity. No repainting or pose generation.
for identity in ['defense','prosecution','judge']:
 for path in sorted((root/'public/assets/characters'/identity).glob('*.png')):
  info,im=inspect(path); b=info['solidBounds']; visible=im.crop(tuple(b)); alpha=visible.getchannel('A')
  head=alpha.crop((0,0,visible.width,round(visible.height*.22)))
  hb=head.point(lambda v:255 if v>96 else 0).getbbox(); headX=(hb[0]+hb[2])/2 if hb else visible.width/2
  scale=1000/visible.height; resized=visible.resize((round(visible.width*scale),1000),Image.Resampling.LANCZOS)
  normalized=Image.new('RGBA',(1100,1200)); normalized.alpha_composite(resized,(round(550-headX*scale),100))
  id=identity+'-'+path.stem;normalized.save(out/(id+'.webp'),lossless=True)
  info.update(id=id,src='/assets/court-v3/'+id+'.webp',version='existing-portrait-normalized',outputSize=[1100,1200],transform={'crop':b,'scale':scale,'headX':550,'headTop':100,'footY':1100})
  records.append(info)
manifest={'coordinateSystem':[1672,941],'masterFormatNote':'Supplied master exists as PNG; no same-name WebP was provided. reference.webp is a lossless derivative.','layers':records[:5],'portraits':records[5:],'validation':{'leftRightSharedCanvas':True,'judgeDeskNote':'Independent supplied desk is not a pixel-exact extraction. Uniform scale .413, cropped solid bounds at (521,319); base y528 aligns to platform. Books/lamp and panel texture differ slightly from CT00.','chairs':3,'audienceSeats':0}}
(root/'features/ui-skeleton/court-assets.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
print('Imported',len(records),'assets; originals preserved; proof:',proof)

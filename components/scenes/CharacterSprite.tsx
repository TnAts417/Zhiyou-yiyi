'use client'
import {useEffect,useRef,useState,type CSSProperties} from 'react'
import {assetIndex,characterAsset,type CharacterIdentity} from '../../lib/assets'
import type {SpritePlacement} from '../../lib/visuals/scene-config'
import styles from './scene.module.css'
export function CharacterSprite({placement,identity,emotion}:{placement:SpritePlacement;identity?:CharacterIdentity;emotion?:string}) {
  const requested=identity?characterAsset(identity,emotion):assetIndex[placement.assetId]
  return placement.visible?<Sprite key={requested?.id??placement.assetId} placement={placement} assetId={requested?.id}/>:null
}
function Sprite({placement,assetId}:{placement:SpritePlacement;assetId?:string}) {
  const [failed,setFailed]=useState<string[]>([])
  let asset=assetId?assetIndex[assetId]:undefined
  if(asset&&failed.includes(asset.id)) asset=asset.identity?characterAsset(asset.identity):undefined
  if(asset&&failed.includes(asset.id))asset=undefined
  const image=useRef<HTMLImageElement>(null)
  useEffect(()=>{
    const current=asset
    if(current&&image.current?.complete&&image.current.naturalWidth===0)setFailed(previous=>previous.includes(current.id)?previous:[...previous,current.id])
  },[asset?.id])
  const bounds=asset?.bounds??[0,0,asset?.width??1,asset?.height??1]
  const visibleHeight=bounds[3]-bounds[1],visibleWidth=bounds[2]-bounds[0]
  const position={left:`${placement.xPercent}%`,bottom:`${placement.bottomPercent}%`,height:`${placement.heightPercent}%`,aspectRatio:`${visibleWidth}/${visibleHeight}`,zIndex:placement.zIndex,transform:`translateX(-50%)${placement.flipX?' scaleX(-1)':''}`} as CSSProperties
  return <div className={styles.sprite} style={position} data-character={asset?.identity??'missing'} data-asset-id={asset?.id??'missing'}>
    {asset?<img ref={image} src={asset.src} alt={asset.label} draggable={false} onError={()=>setFailed(previous=>[...previous,asset!.id])}
      style={{height:`${asset.height/visibleHeight*100}%`,bottom:`${-(asset.height-bounds[3])/visibleHeight*100}%`,left:`${-bounds[0]/visibleWidth*100}%`}}/>
      :<div className={styles.characterPlaceholder}>人物素材缺失</div>}
  </div>
}

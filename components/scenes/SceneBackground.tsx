'use client'
import {useEffect,useRef,useState} from 'react'
import {assetIndex} from '../../lib/assets'
import styles from './scene.module.css'
export function SceneBackground({assetId,fit='cover',focalXPercent=50,focalYPercent=50}:{assetId:string;fit?:'cover'|'contain';focalXPercent?:number;focalYPercent?:number}) {
  return <Background key={assetId} assetId={assetId} fit={fit} focalXPercent={focalXPercent} focalYPercent={focalYPercent}/>
}
function Background({assetId,fit,focalXPercent,focalYPercent}:Required<Parameters<typeof SceneBackground>[0]>) {
  const [failed,setFailed]=useState(false),asset=assetIndex[assetId]
  const image=useRef<HTMLImageElement>(null)
  // A cached/early 404 can finish before React attaches onError during hydration.
  useEffect(()=>{if(image.current?.complete&&image.current.naturalWidth===0)setFailed(true)},[])
  return <div className={styles.background}>{asset&&!failed?<img ref={image} src={asset.src} alt={asset.label} style={{objectFit:fit,objectPosition:`${focalXPercent}% ${focalYPercent}%`}} onError={()=>setFailed(true)} fetchPriority="high"/>:<div className={styles.placeholder} role="img" aria-label="场景加载失败">场景未能载入 · 统一纯色回退</div>}</div>
}

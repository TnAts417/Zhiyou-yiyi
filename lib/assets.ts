import data from './visuals/assets-data.json' with {type:'json'}

export type CharacterIdentity = 'defense' | 'prosecution' | 'judge'
export interface VisualAsset {
  id: string; label: string; src: string; type: 'background' | 'character' | 'ui' | 'effect'
  width: number; height: number; alpha: boolean
  identity?: CharacterIdentity; variant?: string; bounds?: number[]
}
export const assets = data as VisualAsset[]
export const assetIndex: Readonly<Record<string, VisualAsset>> = Object.fromEntries(assets.map(asset => [asset.id, asset]))
export const backgrounds = assets.filter(asset => asset.type === 'background')
export const characterAssets = assets.filter(asset => asset.type === 'character')
export const characterLabels: Record<CharacterIdentity, string> = {defense:'律师', prosecution:'检察官', judge:'法官'}

/** Character identity is independent of side and speaker. Missing emotion falls back to neutral. */
export function characterAsset(identity: CharacterIdentity, emotion = 'neutral') {
  const aliases: Record<string,string> = {thoughtful:'thoughtful', confident:'confident', surprised:'surprised', neutral:'neutral'}
  return assetIndex[`${identity}-${aliases[emotion] ?? emotion}`] ?? assetIndex[`${identity}-neutral`]
}

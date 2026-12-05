import {z} from 'zod'
import {assetIndex} from '../assets'

const percent = z.number().finite().min(0).max(100)
const assetId = (type: 'background' | 'character') => z.string().refine(id => assetIndex[id]?.type === type, '资源 ID 不存在或类别不匹配')
export const spriteSchema = z.object({
  id:z.string().min(1).max(32), assetId:assetId('character'), visible:z.boolean(),
  xPercent:percent, bottomPercent:z.number().finite().min(-20).max(70),
  heightPercent:z.number().finite().min(10).max(120), flipX:z.boolean(), zIndex:z.number().int().min(1).max(9),
}).strict()
export const sceneSchema = z.object({
  id:z.string().min(1).max(40), backgroundAssetId:assetId('background'), fit:z.enum(['cover','contain']),
  focalXPercent:percent, focalYPercent:percent,
  sprites:z.array(spriteSchema).max(3).refine(items => new Set(items.map(item => item.id)).size === items.length,'角色槽 ID 重复'),
  dialogue:z.object({widthPercent:z.number().finite().min(40).max(96), bottomPercent:z.number().finite().min(0).max(70), xPercent:percent}).strict(),
}).strict()
export type SpritePlacement = z.infer<typeof spriteSchema>
export type SceneVisualConfig = z.infer<typeof sceneSchema>
const sprite = (id:string, xPercent:number, heightPercent=68): SpritePlacement => ({id,assetId:`${id}-neutral`,xPercent,heightPercent,bottomPercent:12,visible:true,flipX:false,zIndex:3})
const scene = (id:string, backgroundAssetId:string, sprites:SpritePlacement[]=[]): SceneVisualConfig => ({id,backgroundAssetId,fit:'cover',focalXPercent:50,focalYPercent:50,sprites,dialogue:{widthPercent:90,bottomPercent:3,xPercent:50}})
export const sceneDefaults: Record<string,SceneVisualConfig> = {
  'case-hall':scene('case-hall','case-hall'),
  courtroom:scene('courtroom','courtroom',[sprite('defense',25),sprite('prosecution',75)]),
  investigation:scene('investigation','investigation-hall'),
  archive:scene('archive','archive',[sprite('defense',70,65)]),
  witness:scene('witness','witness-room',[sprite('prosecution',48,60)]),
  counterexample:scene('counterexample','counterexample'),
  forum:scene('forum','forum',[sprite('defense',28,62),sprite('prosecution',72,62)]),
  verdict:scene('verdict','verdict-document'),
}
export const sceneLabels: Record<string,string> = {'case-hall':'案件大厅',courtroom:'主法庭',investigation:'调查大厅',archive:'研究档案馆',witness:'证人访谈室',counterexample:'反例陈列馆',forum:'观点交流所',verdict:'认知文书纸面'}
export const sceneStorageKey = 'zhiyouyiyi.dev.scene-presets.v1'
const knownScene = (value:SceneVisualConfig) => Object.hasOwn(sceneDefaults,value.id)
export const scenePresetSchema = z.object({schemaVersion:z.literal(1),scenes:z.array(sceneSchema.refine(knownScene,'场景 ID 不存在')).min(1).max(8)
  .refine(items => new Set(items.map(item => item.id)).size === items.length,'场景 ID 重复')}).strict()
export function parseScenePresets(text:string): {schemaVersion:1; scenes:SceneVisualConfig[]} {
  if (text.length > 100_000) throw new Error('配置文件超过 100KB 限制')
  const parsed = scenePresetSchema.safeParse(JSON.parse(text))
  if (!parsed.success) throw new Error(parsed.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).slice(0,4).join('；'))
  return parsed.data
}
export function exportScenePresets(scenes:SceneVisualConfig[]) {
  return JSON.stringify(scenePresetSchema.parse({schemaVersion:1,scenes}),null,2)
}
export function copySceneDefaults(): Record<string,SceneVisualConfig> {return structuredClone(sceneDefaults)}

import {notFound} from 'next/navigation'
import EffectPreview from '../../../components/effects/EffectPreview'

export const metadata = {title:'特殊演出测试 · 知有异议', robots:{index:false, follow:false}}

export default function EffectsPage() {
  if (process.env.NODE_ENV !== 'development') notFound()
  return <EffectPreview/>
}

import UISkeleton from '../features/ui-skeleton/UISkeleton'
import {modelMode} from '../lib/ai'
export const dynamic='force-dynamic'
export const metadata={title:'知有异议 · 思辨法庭',description:'从案卷走进法庭，调查证物，重新审视你的问题。'}
export default function Page(){return <UISkeleton mode={modelMode()}/>}

import {notFound} from 'next/navigation'
import SceneWorkbench from '../../../components/dev/SceneWorkbench'
export const metadata={title:'场景组合工作台 · 知有异议',robots:{index:false,follow:false}}
export default function ScenesPage(){if(process.env.NODE_ENV!=='development')notFound();return <SceneWorkbench/>}

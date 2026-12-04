import Court from '../components/Court'
import {modelMode} from '../lib/ai'
export const dynamic='force-dynamic'
export default function Page(){return <Court mode={modelMode()}/>}

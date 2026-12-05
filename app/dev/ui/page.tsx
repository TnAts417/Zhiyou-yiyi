import {notFound} from 'next/navigation'
import UIGallery from '../../../components/dev/UIGallery'
export const metadata={title:'公共 UI 档案 · 知有异议',robots:{index:false,follow:false}}
export default function UIPage(){if(process.env.NODE_ENV!=='development')notFound();return <UIGallery/>}

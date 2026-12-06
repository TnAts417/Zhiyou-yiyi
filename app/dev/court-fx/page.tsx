import {notFound} from 'next/navigation';
import CourtFXLab from '../../../features/ui-skeleton/CourtFXLab';
export default function CourtFXPage(){if(process.env.NODE_ENV!=='development')notFound();return <CourtFXLab/>}

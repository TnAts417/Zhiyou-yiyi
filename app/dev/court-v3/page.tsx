import { notFound } from 'next/navigation';
import CourtLab from '../../../features/ui-skeleton/CourtLab';
export default function CourtCalibrationPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <CourtLab />;
}

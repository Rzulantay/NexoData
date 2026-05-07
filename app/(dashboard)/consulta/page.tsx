import { Metadata } from 'next';
import ConsultaView from '@/components/consulta/ConsultaView';

export const metadata: Metadata = { title: 'Consulta de Personas' };

export default function ConsultaPage() {
  return <ConsultaView />;
}

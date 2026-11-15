import { ClientAppLoader } from './ClientAppLoader';

/**
 * Catch-all: любой адрес, которого нет среди страниц Next.js (/login, /register),
 * обслуживает клиентское приложение на react-router-dom.
 */
export default function CatchAllPage() {
  return <ClientAppLoader />;
}

import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    const session = sessionStorage.getItem('es_session');
    setOk(!!session);
  }, []);
  if (ok === null) return null;
  if (!ok) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

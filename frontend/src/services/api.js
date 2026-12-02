import { auth } from './firebase';

export async function api(path, options = {}) {
  const token = auth?.currentUser ? await auth.currentUser.getIdToken() : null;
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`/api${path}`, { ...options, headers });
  } catch {
    throw new Error('No se pudo conectar con el servidor de ApoyoTec. Comprueba que el backend esté iniciado en el puerto 3001.');
  }

  const body = await response.text();
  let data;
  try { data = body ? JSON.parse(body) : {}; }
  catch { data = null; }

  if (!response.ok) {
    if (response.status === 502 || response.status === 503 || response.status === 504) {
      throw new Error('El servidor de ApoyoTec no está disponible. Comprueba que el backend esté iniciado en el puerto 3001.');
    }
    if (data?.message) {
      if (response.status === 500) {
        throw new Error('El backend encontró un error (HTTP 500). Revisa la terminal del backend y la configuración de Firestore.');
      }
      throw new Error(data.message);
    }
    throw new Error(`No se pudo completar la operación (HTTP ${response.status}). Comprueba la terminal del backend.`);
  }
  if (data === null && body.trim() !== 'null') {
    throw new Error('El servidor devolvió una respuesta inesperada. Comprueba que el backend esté iniciado en el puerto 3001.');
  }
  return data;
}

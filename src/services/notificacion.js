import { apiFetch } from './api'

export async function obtenerNotificaciones() {
  const datos = await apiFetch(
    '/notifications',
    {},
    'No se pudo obtener el historial de notificaciones',
  )
  const notificaciones = Array.isArray(datos)
    ? datos
    : datos.notifications

  if (!Array.isArray(notificaciones)) {
    throw new Error('El servidor devolvió un historial de notificaciones inválido.')
  }

  return notificaciones
}

export async function obtenerConteoNoLeidas() {
  const datos = await apiFetch(
    '/notifications/unread-count',
    {},
    'No se pudo obtener el conteo de notificaciones no leídas',
  )
  const conteo = datos.unreadCount ?? datos.count ?? datos.unread

  if (!Number.isInteger(conteo) || conteo < 0) {
    throw new Error('El servidor devolvió un conteo de notificaciones inválido.')
  }

  return conteo
}

export async function marcarNotificacionLeida(id) {
  return apiFetch(
    `/notifications/${encodeURIComponent(id)}/read`,
    { method: 'PUT' },
    'No se pudo marcar la notificación como leída',
  )
}

export async function marcarTodasComoLeidas() {
  return apiFetch(
    '/notifications/read-all',
    { method: 'PUT' },
    'No se pudieron marcar todas las notificaciones como leídas',
  )
}

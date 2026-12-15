export const API_URL = import.meta.env.VITE_API_URL

function detalleDeValidacion(detalles) {
  if (!Array.isArray(detalles)) return ''

  return detalles
    .map((detalle) => {
      if (typeof detalle === 'string') return detalle
      if (typeof detalle?.message !== 'string') return ''
      return detalle.field
        ? `${detalle.field}: ${detalle.message}`
        : detalle.message
    })
    .filter(Boolean)
    .join(' | ')
}

// fetch centralizado de la API. pensado para el cold start del servidor
// en Render (plan free): duerme tras ~15 min y el despertar tarda hasta
// ~1 minuto, así que NO hay timeout corto — la request espera lo que haga
// falta. agrega el token automáticamente cuando hay sesión.
export async function apiFetch(ruta, opciones = {}, mensajeError = 'Ocurrió un error inesperado') {
  const cabeceras = { ...opciones.headers }
  const token = localStorage.getItem('token')
  if (token) {
    cabeceras.Authorization = `Bearer ${token}`
  }

  let respuesta
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      headers: cabeceras,
    })
  } catch (e) {
    // TypeError = fallo de red (servidor caído o aún despertando, sin
    // internet): nunca mostrar el error crudo al usuario
    if (e instanceof TypeError) {
      throw new Error(
        'No se pudo conectar con el servidor. Intenta de nuevo en unos segundos.',
        { cause: e },
      )
    }
    throw e
  }

  // 204 = sin contenido (DELETEs): no hay json que leer
  if (respuesta.status === 204) return null

  const cuerpo = await respuesta.text()
  let datos = {}
  if (cuerpo) {
    try {
      datos = JSON.parse(cuerpo)
    } catch (e) {
      if (respuesta.ok) {
        throw new Error('El servidor devolvió una respuesta inválida.', {
          cause: e,
        })
      }
      datos = { error: cuerpo }
    }
  }

  if (!respuesta.ok) {
    // guardamos el status para que la app pueda detectar un 401
    // (sesión expirada) y los errores de negocio (409, 404, etc.)
    const datosError =
      datos && typeof datos === 'object' ? datos : { error: datos }
    const mensaje =
      [datosError.error, datosError.message].find(
        (valor) => typeof valor === 'string' && valor.trim(),
      ) ||
      detalleDeValidacion(datosError.details) ||
      mensajeError
    const error = new Error(mensaje)
    error.status = respuesta.status
    // el cuerpo completo queda disponible para errores de negocio que
    // traen datos extra (ej. 409 de manage incluye memberEditUntil, y los
    // 429 de cuota incluyen reason/resetsAt); Retry-After llega por header
    error.datos = datosError
    error.retryAfter = respuesta.headers.get('Retry-After')
    throw error
  }

  return datos
}

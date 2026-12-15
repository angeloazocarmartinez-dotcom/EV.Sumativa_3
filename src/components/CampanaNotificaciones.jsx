import { useCallback, useEffect, useRef, useState } from 'react'
import {
  marcarNotificacionLeida,
  marcarTodasComoLeidas,
  obtenerConteoNoLeidas,
  obtenerNotificaciones,
} from '../services/notificacion'

function mensajeNotificacion(notificacion) {
  if (typeof notificacion.message === 'string') return notificacion.message
  if (typeof notificacion.title === 'string') return notificacion.title
  if (typeof notificacion.type === 'string') return notificacion.type
  return 'Tienes una notificación nueva.'
}

function fechaNotificacion(valor) {
  if (!valor) return ''
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return ''
  return fecha.toLocaleString('es-CL', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

function idNotificacion(notificacion) {
  return notificacion.id || notificacion._id
}

function notificacionLeida(notificacion) {
  if (typeof notificacion.read === 'boolean') return notificacion.read
  if (typeof notificacion.isRead === 'boolean') return notificacion.isRead
  return Boolean(notificacion.readAt)
}

function CampanaNotificaciones({ alExpirarSesion }) {
  const [abierta, setAbierta] = useState(false)
  const [noLeidas, setNoLeidas] = useState(null)
  const [errorConteo, setErrorConteo] = useState('')
  const [notificaciones, setNotificaciones] = useState([])
  const [cargandoHistorial, setCargandoHistorial] = useState(false)
  const [errorHistorial, setErrorHistorial] = useState('')
  const [intentoHistorial, setIntentoHistorial] = useState(0)
  const [marcando, setMarcando] = useState({})
  const [marcandoTodas, setMarcandoTodas] = useState(false)
  const [errorAccion, setErrorAccion] = useState('')
  const conteoEnVuelo = useRef(false)
  const solicitudConteo = useRef(0)
  const panelRef = useRef(null)

  const actualizarConteo = useCallback(async (forzar = false) => {
    if (conteoEnVuelo.current && !forzar) return
    conteoEnVuelo.current = true
    const solicitud = ++solicitudConteo.current
    setErrorConteo('')

    try {
      const conteo = await obtenerConteoNoLeidas()
      if (solicitud === solicitudConteo.current) setNoLeidas(conteo)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      if (solicitud === solicitudConteo.current) setErrorConteo(e.message)
    } finally {
      if (solicitud === solicitudConteo.current) {
        conteoEnVuelo.current = false
      }
    }
  }, [alExpirarSesion])

  useEffect(() => {
    const inicial = setTimeout(actualizarConteo, 0)
    const intervalo = setInterval(actualizarConteo, 60000)
    const actualizarAlVolver = () => {
      if (document.visibilityState === 'visible') actualizarConteo()
    }
    document.addEventListener('visibilitychange', actualizarAlVolver)

    return () => {
      clearTimeout(inicial)
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', actualizarAlVolver)
    }
  }, [actualizarConteo])

  useEffect(() => {
    if (!abierta) return

    let activa = true

    obtenerNotificaciones()
      .then((lista) => {
        if (activa) setNotificaciones(lista)
      })
      .catch((e) => {
        if (!activa) return
        if (e.status === 401) {
          alExpirarSesion?.()
          return
        }
        setErrorHistorial(e.message)
      })
      .finally(() => {
        if (activa) setCargandoHistorial(false)
      })

    return () => {
      activa = false
    }
  }, [abierta, intentoHistorial, alExpirarSesion])

  useEffect(() => {
    if (!abierta) return

    function cerrarAlHacerClickFuera(evento) {
      if (!panelRef.current?.contains(evento.target)) setAbierta(false)
    }

    function cerrarConEscape(evento) {
      if (evento.key === 'Escape') setAbierta(false)
    }

    document.addEventListener('mousedown', cerrarAlHacerClickFuera)
    document.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.removeEventListener('mousedown', cerrarAlHacerClickFuera)
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }, [abierta])

  function alternarCampana() {
    const abrir = !abierta
    if (abrir) {
      setCargandoHistorial(true)
      setErrorHistorial('')
      actualizarConteo()
    }
    setAbierta(abrir)
  }

  function actualizarHistorial() {
    setCargandoHistorial(true)
    setErrorHistorial('')
    setIntentoHistorial((actual) => actual + 1)
  }

  async function marcarLeida(notificacion) {
    const id = idNotificacion(notificacion)
    if (!id || marcando[id] || marcandoTodas) return

    setMarcando((actual) => ({ ...actual, [id]: true }))
    setErrorAccion('')

    try {
      await marcarNotificacionLeida(id)
      setNotificaciones((actuales) =>
        actuales.map((item) =>
          idNotificacion(item) === id
            ? { ...item, read: true, isRead: true }
            : item,
        ),
      )
      setNoLeidas((actual) =>
        actual === null ? actual : Math.max(0, actual - 1),
      )
      actualizarConteo(true)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setErrorAccion(e.message)
    } finally {
      setMarcando((actual) => ({ ...actual, [id]: false }))
    }
  }

  async function marcarTodasLeidas() {
    if (marcandoTodas) return

    setMarcandoTodas(true)
    setErrorAccion('')

    try {
      await marcarTodasComoLeidas()
      setNotificaciones((actuales) =>
        actuales.map((item) => ({ ...item, read: true, isRead: true })),
      )
      setNoLeidas(0)
      actualizarConteo(true)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setErrorAccion(e.message)
    } finally {
      setMarcandoTodas(false)
    }
  }

  const hayNoLeidas =
    noLeidas > 0 || notificaciones.some((item) => !notificacionLeida(item))
  const hayMarcando = Object.values(marcando).some(Boolean)

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={alternarCampana}
        aria-label={
          noLeidas > 0
            ? `Notificaciones, ${noLeidas} sin leer`
            : 'Notificaciones'
        }
        aria-expanded={abierta}
        aria-controls="panel-notificaciones"
        title="Notificaciones"
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-cft-carbon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cft-naranja"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.8}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.311 6.022 23.848 23.848 0 0 0 5.454 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
          />
        </svg>
        {noLeidas > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white"
          >
            {noLeidas > 99 ? '99+' : noLeidas}
          </span>
        )}
      </button>

      {abierta && (
        <section
          id="panel-notificaciones"
          aria-label="Historial de notificaciones"
          className="absolute top-full right-0 z-30 mt-3 flex max-h-[min(32rem,75vh)] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl"
        >
          <header className="flex items-center justify-between gap-2 border-b border-neutral-100 px-4 py-3">
            <h2 className="font-semibold text-cft-carbon">Notificaciones</h2>
            <div className="flex shrink-0 items-center gap-1">
              {hayNoLeidas && (
                <button
                  type="button"
                  onClick={marcarTodasLeidas}
                  disabled={
                    cargandoHistorial || marcandoTodas || hayMarcando
                  }
                  className="rounded-full px-2.5 py-1.5 text-xs font-medium text-cft-naranja transition-colors hover:bg-cft-durazno/20 disabled:opacity-50"
                >
                  {marcandoTodas ? 'Guardando…' : 'Marcar todas'}
                </button>
              )}
              <button
                type="button"
                onClick={actualizarHistorial}
                disabled={cargandoHistorial || marcandoTodas || hayMarcando}
                className="rounded-full px-2.5 py-1.5 text-xs font-medium text-neutral-500 transition-colors hover:bg-neutral-100 disabled:opacity-50"
              >
                Actualizar
              </button>
            </div>
          </header>

          {(errorConteo || errorHistorial || errorAccion) && (
            <div
              role="alert"
              className="border-b border-red-100 bg-red-50 px-4 py-3 text-xs text-red-700"
            >
              {errorAccion || errorHistorial || errorConteo}
            </div>
          )}

          <div className="overflow-y-auto">
            {cargandoHistorial ? (
              <p role="status" className="px-4 py-8 text-center text-sm text-neutral-500">
                Cargando notificaciones…
              </p>
            ) : errorHistorial ? (
              <p className="px-4 py-8 text-center text-sm text-neutral-500">
                No se pudo cargar el historial.
              </p>
            ) : notificaciones.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-neutral-500">
                No tienes notificaciones.
              </p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {notificaciones.map((notificacion, indice) => (
                  <li
                    key={idNotificacion(notificacion) || indice}
                    className={`flex items-start gap-3 px-4 py-3 ${
                      notificacionLeida(notificacion)
                        ? 'bg-white'
                        : 'bg-cft-durazno/10'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm ${
                          notificacionLeida(notificacion)
                            ? 'text-neutral-600'
                            : 'font-medium text-cft-carbon'
                        }`}
                      >
                        {mensajeNotificacion(notificacion)}
                      </p>
                      {fechaNotificacion(notificacion.createdAt) && (
                        <time className="mt-1 block text-xs text-neutral-400">
                          {fechaNotificacion(notificacion.createdAt)}
                        </time>
                      )}
                    </div>
                    {!notificacionLeida(notificacion) &&
                      idNotificacion(notificacion) && (
                        <button
                          type="button"
                          onClick={() => marcarLeida(notificacion)}
                          disabled={
                            marcando[idNotificacion(notificacion)] ||
                            marcandoTodas
                          }
                          className="shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold text-cft-naranja transition-colors hover:bg-white disabled:cursor-wait disabled:opacity-50"
                        >
                          {marcando[idNotificacion(notificacion)]
                            ? 'Guardando…'
                            : 'Marcar leída'}
                        </button>
                      )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

export default CampanaNotificaciones

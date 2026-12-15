import { useEffect, useState } from 'react'
import {
  actualizarPerfil,
  obtenerPerfil,
} from '../services/usuario'
import MisCompaneros from './MisCompaneros'

const inputClass =
  'w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-sm text-cft-carbon outline-none transition-colors placeholder:text-neutral-400 focus:border-cft-naranja focus:bg-white focus:ring-2 focus:ring-cft-naranja/20'

const labelClass = 'mb-1.5 block text-sm font-medium text-neutral-700'

function contarSiDisponible(valor) {
  return Number.isInteger(valor) && valor >= 0 ? valor : null
}

function Perfil({ alExpirarSesion, alActualizarPerfil }) {
  const [perfil, setPerfil] = useState(null)
  const [siguiendo, setSiguiendo] = useState(null)
  const [seguidores, setSeguidores] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [formulario, setFormulario] = useState({
    name: '',
    lastName: '',
    rut: '',
  })
  const [errorEdicion, setErrorEdicion] = useState('')
  const [mensajeEdicion, setMensajeEdicion] = useState('')

  useEffect(() => {
    let activa = true

    async function cargarPerfil() {
      setCargando(true)
      setError('')
      setPerfil(null)
      setSiguiendo(null)
      setSeguidores(null)

      try {
        const usuario = await obtenerPerfil()
        if (!usuario) throw new Error('El servidor no devolvió los datos del perfil.')
        if (!activa) return

        setPerfil(usuario)
        setSiguiendo(contarSiDisponible(usuario.followingCount))
        setSeguidores(contarSiDisponible(usuario.followersCount))
      } catch (e) {
        if (!activa) return
        if (e.status === 401) {
          alExpirarSesion?.()
          return
        }
        setError(e.message)
      } finally {
        if (activa) setCargando(false)
      }
    }

    cargarPerfil()
    return () => {
      activa = false
    }
  }, [intento, alExpirarSesion])

  if (cargando) {
    return (
      <div role="status" className="py-16 text-center text-sm text-neutral-500">
        Cargando tu perfil…
      </div>
    )
  }

  if (error) {
    return (
      <section
        role="alert"
        className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
      >
        <h1 className="text-xl font-bold text-cft-carbon">No se pudo cargar tu perfil</h1>
        <p className="mt-2 text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={() => setIntento((actual) => actual + 1)}
          className="mt-5 rounded-full bg-cft-naranja px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cft-coral"
        >
          Reintentar
        </button>
      </section>
    )
  }

  const inicial = perfil.name?.[0]?.toUpperCase() || 'U'

  function iniciarEdicion() {
    setFormulario({
      name: perfil.name || '',
      lastName: perfil.lastName || '',
      rut: perfil.rut || '',
    })
    setErrorEdicion('')
    setMensajeEdicion('')
    setEditando(true)
  }

  function cancelarEdicion() {
    setEditando(false)
    setErrorEdicion('')
  }

  async function guardarCambios(evento) {
    evento.preventDefault()
    setGuardando(true)
    setErrorEdicion('')

    try {
      const respuesta = await actualizarPerfil(formulario)
      const usuarioActualizado = {
        ...perfil,
        ...(respuesta?.user || formulario),
      }
      setPerfil(usuarioActualizado)
      alActualizarPerfil?.(usuarioActualizado)
      setEditando(false)
      setMensajeEdicion('Tus datos se actualizaron correctamente.')
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setErrorEdicion(e.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section className="mx-auto max-w-3xl">
      <header className="mb-7">
        <p className="text-sm font-semibold text-cft-naranja">Tu cuenta</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-cft-carbon">
          Mi perfil
        </h1>
      </header>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex flex-col items-center gap-4 bg-gradient-to-br from-cft-durazno/30 to-white px-6 py-8 text-center sm:flex-row sm:text-left">
          <div
            aria-hidden="true"
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cft-naranja to-cft-coral text-3xl font-bold text-white shadow-md"
          >
            {inicial}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-cft-carbon">
              {perfil.name} {perfil.lastName}
            </h2>
            <p className="mt-1 text-sm text-neutral-500">{perfil.email}</p>
          </div>
        </div>

        {editando ? (
          <form onSubmit={guardarCambios} className="space-y-5 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="perfil-nombre" className={labelClass}>
                  Nombre
                </label>
                <input
                  id="perfil-nombre"
                  type="text"
                  autoComplete="given-name"
                  value={formulario.name}
                  onChange={(e) =>
                    setFormulario((actual) => ({
                      ...actual,
                      name: e.target.value,
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label htmlFor="perfil-apellido" className={labelClass}>
                  Apellido
                </label>
                <input
                  id="perfil-apellido"
                  type="text"
                  autoComplete="family-name"
                  value={formulario.lastName}
                  onChange={(e) =>
                    setFormulario((actual) => ({
                      ...actual,
                      lastName: e.target.value,
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label htmlFor="perfil-rut" className={labelClass}>
                  RUT
                </label>
                <input
                  id="perfil-rut"
                  type="text"
                  autoComplete="off"
                  value={formulario.rut}
                  onChange={(e) =>
                    setFormulario((actual) => ({
                      ...actual,
                      rut: e.target.value,
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label htmlFor="perfil-email" className={labelClass}>
                  Correo electrónico
                </label>
                <input
                  id="perfil-email"
                  type="email"
                  value={perfil.email || ''}
                  className={`${inputClass} cursor-not-allowed bg-neutral-100`}
                  readOnly
                  aria-describedby="perfil-email-ayuda"
                />
                <p id="perfil-email-ayuda" className="mt-1 text-xs text-neutral-500">
                  El correo electrónico no se puede modificar.
                </p>
              </div>
            </div>

            {errorEdicion && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {errorEdicion}
              </p>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={cancelarEdicion}
                disabled={guardando}
                className="rounded-full border border-neutral-300 px-5 py-2.5 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardando}
                className="rounded-full bg-cft-naranja px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cft-coral disabled:cursor-wait disabled:opacity-60"
              >
                {guardando ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <dl className="grid gap-px bg-neutral-200 sm:grid-cols-2">
              {[
                ['Nombre', perfil.name],
                ['Apellido', perfil.lastName],
                ['RUT', perfil.rut],
                ['Correo electrónico', perfil.email],
              ].map(([etiqueta, valor]) => (
                <div key={etiqueta} className="bg-white px-6 py-4">
                  <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                    {etiqueta}
                  </dt>
                  <dd className="mt-1 break-words text-sm font-semibold text-cft-carbon">
                    {valor || 'No disponible'}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="flex justify-end border-t border-neutral-200 px-6 py-4">
              <button
                type="button"
                onClick={iniciarEdicion}
                className="rounded-full bg-cft-naranja px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cft-coral"
              >
                Editar datos
              </button>
            </div>
          </>
        )}

        {mensajeEdicion && (
          <p
            role="status"
            className="border-t border-emerald-100 bg-emerald-50 px-6 py-3 text-center text-sm text-emerald-700"
          >
            {mensajeEdicion}
          </p>
        )}

        <dl className="grid grid-cols-2 border-t border-neutral-200">
          <div className="px-6 py-5 text-center">
            <dt className="text-sm text-neutral-500">Seguidores</dt>
            <dd className="text-2xl font-bold text-cft-carbon">
              {seguidores ?? '—'}
            </dd>
          </div>
          <div className="border-l border-neutral-200 px-6 py-5 text-center">
            <dt className="text-sm text-neutral-500">Siguiendo</dt>
            <dd className="text-2xl font-bold text-cft-carbon">
              {siguiendo ?? '—'}
            </dd>
          </div>
        </dl>
        {(seguidores === null || siguiendo === null) && (
          <p className="border-t border-neutral-100 px-6 py-3 text-center text-xs text-neutral-500">
            Los contadores se actualizarán al cargar las listas de seguidores y
            personas que sigues.
          </p>
        )}
      </div>

      <div className="mt-12 border-t border-neutral-200 pt-10">
        <MisCompaneros
          alExpirarSesion={alExpirarSesion}
          alCambiarSiguiendo={setSiguiendo}
          alCambiarSeguidores={setSeguidores}
        />
      </div>
    </section>
  )
}

export default Perfil

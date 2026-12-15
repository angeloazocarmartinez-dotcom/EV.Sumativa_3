import { apiFetch } from './api'

// GET /users → devuelve la lista de usuarios registrados
export async function obtenerUsuarios() {
  const datos = await apiFetch('/users', {}, 'No se pudieron obtener los usuarios')
  return datos.users
}

// todas las llamadas de amigos exigen token (apiFetch lo agrega solo)

// GET /users/search?q=<texto> → { users } con { id, name, lastName }
// (mínimo 2 caracteres, máximo 20 resultados, nunca incluye el correo)
export async function buscarUsuarios(texto) {
  const datos = await apiFetch(
    `/users/search?q=${encodeURIComponent(texto)}`,
    {},
    'No se pudieron buscar usuarios',
  )
  return datos.users
}

// GET /users/me/following → { following } con las personas que sigo
export async function obtenerSiguiendo() {
  const datos = await apiFetch(
    '/users/me/following',
    {},
    'No se pudo obtener la lista de personas que sigues',
  )
  return datos.following
}

// GET /users/me/followers → { followers } con las personas que me siguen
export async function obtenerSeguidores() {
  const datos = await apiFetch(
    '/users/me/followers',
    {},
    'No se pudo obtener la lista de seguidores',
  )
  return datos.followers
}

// POST /users/:id/follow → { following: true, followersCount }
// 409 = ya lo sigo (el estado queda correcto igual)
export async function seguirUsuario(usuarioId) {
  return apiFetch(
    `/users/${usuarioId}/follow`,
    { method: 'POST' },
    'No se pudo seguir al usuario',
  )
}

// DELETE /users/:id/follow → { following: false, followersCount }
// 409 = no lo sigo (el estado queda correcto igual)
export async function dejarDeSeguirUsuario(usuarioId) {
  return apiFetch(
    `/users/${usuarioId}/follow`,
    { method: 'DELETE' },
    'No se pudo dejar de seguir al usuario',
  )
}

// POST /auth/login → inicia sesión y devuelve { user, token }
export async function iniciarSesion(credenciales) {
  return apiFetch(
    '/auth/login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credenciales),
    },
    'No se pudo iniciar sesión',
  )
}

// GET /auth/me → { user } con los datos del usuario autenticado
export async function obtenerPerfil() {
  const datos = await apiFetch(
    '/auth/me',
    {},
    'No se pudo obtener tu perfil',
  )
  return datos.user
}

// PUT /auth/me solo acepta name, lastName y rut; email no se puede modificar
export async function actualizarPerfil({ name, lastName, rut }) {
  return apiFetch(
    '/auth/me',
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, lastName, rut }),
    },
    'No se pudo actualizar tu perfil',
  )
}

// POST /auth/register → crea un usuario y devuelve { user, token }
export async function registrarUsuario(usuario) {
  return apiFetch(
    '/auth/register',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }, // avisamos que enviamos JSON
      body: JSON.stringify(usuario), // el body debe viajar como texto
    },
    'No se pudo registrar el usuario',
  )
}

/** Todas las rutas en un lugar: ningún componente escribe URLs a mano. */
export const paths = {
  home: '/',
  login: '/entrar',
  register: '/registro',
  projects: '/proyectos',
  newProject: '/proyectos/nuevo',
  project: (id: string) => `/proyectos/${id}`,
  editProject: (id: string) => `/proyectos/${id}/editar`,
  measure: (id: string) => `/proyectos/${id}/medir`,
  relief: (id: string) => `/proyectos/${id}/relieve`,
  profile: '/perfil',
  kit: '/componentes',
}

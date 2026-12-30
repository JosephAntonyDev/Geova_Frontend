import { QueryClient } from '@tanstack/react-query'
import { beforeEach, describe, expect, it } from 'vitest'
import { dropProject, PROJECTS_KEY, putProject } from './cache'
import type { Project } from './types'

const project = (id: string, name = id) => ({ id, name }) as Project
let client: QueryClient
const ids = () => client.getQueryData<Project[]>(PROJECTS_KEY)?.map(({ id }) => id)

beforeEach(() => {
  client = new QueryClient()
})

describe('caché de proyectos', () => {
  it('no da por completa una lista que nunca se cargó', () => {
    putProject(client, project('nuevo'))
    expect(ids()).toBeUndefined()
    dropProject(client, 'nuevo')
    expect(ids()).toBeUndefined()
  })

  it('agrega al inicio, reemplaza sin duplicar y quita', () => {
    client.setQueryData(PROJECTS_KEY, [project('a'), project('b')])
    putProject(client, project('nuevo'))
    expect(ids()).toEqual(['nuevo', 'a', 'b'])
    putProject(client, project('a', 'Editado'))
    expect(ids()).toEqual(['nuevo', 'a', 'b'])
    expect(client.getQueryData<Project[]>(PROJECTS_KEY)?.[1]?.name).toBe('Editado')
    dropProject(client, 'nuevo')
    expect(ids()).toEqual(['a', 'b'])
  })
})

import * as THREE from 'three'
import type { Finish, Layout } from '../layout'
import type { SiteSim } from '../SiteSim'
import type { Assets } from './assets'
import { groundRibbon, mergedMesh, rod, solidGeometry } from './geometry'

const standard = (options: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...options })

/** Acabado de cada pieza y metros que cubre su textura. */
function finishes({ textures }: Assets): Record<Finish, { material: THREE.Material; tile: number }> {
  const { block, blockNormal, concrete } = textures
  const plaster = (color: string) => ({ material: standard({ map: concrete, color }), tile: 3 })
  return {
    block: { material: standard({ map: block, normalMap: blockNormal, color: '#d9d6cf' }), tile: 0.8 },
    concrete: { material: standard({ map: concrete, color: '#d8d4cb' }), tile: 2 },
    wood: { material: standard({ map: concrete, color: '#c08a50' }), tile: 0.7 },
    steel: { material: standard({ color: '#8d979f', metalness: 0.7, roughness: 0.42 }), tile: 1 },
    glass: { material: standard({ color: '#1b2a36', metalness: 0.2, roughness: 0.08 }), tile: 1 },
    sack: { material: standard({ map: concrete, color: '#e3d3ae' }), tile: 0.8 },
    black: { material: standard({ color: '#15171a', roughness: 0.55 }), tile: 1 },
    ochre: plaster('#f0b45e'),
    teal: plaster('#7dbcb3'),
    white: plaster('#fbf6ea'),
    brick: plaster('#c9694a'),
  }
}

/** Muros, losas, tarimas y casas, agrupados por acabado. */
export function createPieces(layout: Layout, assets: Assets) {
  const group = new THREE.Group()
  const materials = finishes(assets)
  for (const finish of Object.keys(materials) as Finish[]) {
    const { material, tile } = materials[finish]
    const parts = layout.pieces.filter((piece) => piece.finish === finish).map((piece) => solidGeometry(piece, tile))
    if (parts.length) group.add(mergedMesh(parts, material))
    else material.dispose()
  }
  return group
}

/** Montón de grava o arena, con su talud irregular. */
function pile(radius: number, height: number) {
  const geometry = new THREE.ConeGeometry(radius, height, 40, 9)
  const position = geometry.getAttribute('position')
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index) + height / 2, position.getZ(index)]
    const angle = Math.atan2(z, x)
    const bulge = 1 + 0.1 * Math.sin(angle * 3 + y * 2) + 0.05 * Math.sin(angle * 7 + 1)
    const soft = Math.min(y, height * 0.86 + Math.sin(angle * 2) * 0.03)
    position.setXYZ(index, x * bulge, soft, z * bulge)
  }
  geometry.computeVertexNormals()
  return geometry
}

const place = (geometry: THREE.BufferGeometry, x: number, y: number, z: number, yaw = 0) =>
  geometry.rotateY(yaw).translate(x, y, z)

export function createProps(sim: SiteSim, { textures }: Assets) {
  const { layout, ground } = sim
  const group = new THREE.Group()
  const steel = standard({ color: '#23272b', roughness: 0.6, metalness: 0.4 })
  const rust = standard({ color: '#7a4327', roughness: 0.85 })

  const bars = layout.rebar.flatMap(({ x, z, from, to }) =>
    [
      [-0.07, -0.07],
      [0.07, -0.07],
      [-0.07, 0.07],
      [0.07, 0.07],
    ].map(([dx, dz], index) =>
      rod([x + dx!, from, z + dz!], [x + dx! * 1.5, to - index * 0.07, z + dz! * 1.3], 0.009, 5),
    ),
  )
  group.add(mergedMesh(bars, rust))

  for (const { x, z, radius, height, kind } of layout.piles) {
    const gravel = kind === 'gravel'
    const material = standard({
      map: gravel ? textures.concrete : textures.dirt,
      normalMap: textures.dirtNormal,
      normalScale: new THREE.Vector2(2, 2),
      color: gravel ? '#c4c5c4' : '#f3d9ab',
      roughness: 1,
    })
    group.add(mergedMesh([place(pile(radius, height), x, ground.height(x, z) - 0.06, z)], material))
  }

  const barrels = layout.barrels.flatMap(({ x, z }) => {
    const y = ground.height(x, z)
    return [
      place(new THREE.CylinderGeometry(0.29, 0.29, 0.88, 20), x, y + 0.44, z),
      ...[0.3, 0.58, 0.87].map((ring) => place(new THREE.TorusGeometry(0.29, 0.014, 6, 24).rotateX(Math.PI / 2), x, y + ring, z)),
    ]
  })
  group.add(mergedMesh(barrels, standard({ color: '#1f5a9c', roughness: 0.5, metalness: 0.25 })))

  const cones = layout.cones.map(({ x, z }) => ({ x, z, y: ground.height(x, z) }))
  group.add(
    mergedMesh(
      cones.flatMap(({ x, y, z }) => [
        place(new THREE.CylinderGeometry(0.035, 0.15, 0.62, 18), x, y + 0.34, z),
        place(new THREE.BoxGeometry(0.4, 0.04, 0.4), x, y + 0.02, z, x),
      ]),
      standard({ color: '#e8591c', roughness: 0.6 }),
    ),
    mergedMesh(
      cones.map(({ x, y, z }) => place(new THREE.CylinderGeometry(0.082, 0.107, 0.13, 18), x, y + 0.4, z)),
      standard({ color: '#f5f3ec', roughness: 0.5 }),
      { cast: false },
    ),
  )

  // Tinacos: cilindros con hombros redondeados
  const tanks = layout.posts
    .filter((post) => post.bottom > 2)
    .map((post) => {
      const h = post.top - post.bottom
      const r = post.radius
      const profile = [
        [0, 0],
        [r, 0],
        [r, h * 0.72],
        [r * 0.82, h * 0.88],
        [r * 0.32, h * 0.93],
        [r * 0.32, h],
        [0, h],
      ].map(([px, py]) => new THREE.Vector2(px, py))
      return new THREE.LatheGeometry(profile, 24).translate(post.x, post.bottom, post.z)
    })
  group.add(mergedMesh(tanks, standard({ color: '#17191c', roughness: 0.62 })))

  // Postes de luz con sus cables
  const poles = layout.poles.map(({ x, z }) => rod([x, -0.4, z], [x, 8.5, z], 0.15, 10, 0.1))
  const arms = layout.poles.flatMap(({ x, z }) => [rod([x, 7.9, z - 0.95], [x, 7.9, z + 0.95], 0.05, 6)])
  group.add(mergedMesh([...poles, ...arms], standard({ map: textures.concrete, color: '#a39d92' })))
  const cables = layout.poles.slice(1).flatMap((pole, index) => {
    const from = layout.poles[index]!
    return [-0.85, 0, 0.85].flatMap((offset) => {
      const points = Array.from({ length: 9 }, (_, step) => {
        const t = step / 8
        return new THREE.Vector3(from.x + (pole.x - from.x) * t, 7.98 - 4 * 0.55 * t * (1 - t), pole.z + offset)
      })
      return points.slice(1).flatMap((point, step) => [points[step]!, point])
    })
  })
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cables), new THREE.LineBasicMaterial({ color: '#22262a' })))

  group.add(createMixer(sim, steel))
  return group
}

/** Revolvedora de concreto. */
function createMixer({ layout: { mixer }, ground }: SiteSim, steel: THREE.Material) {
  const group = new THREE.Group()
  const drum = new THREE.LatheGeometry(
    [
      [0, -0.45],
      [0.2, -0.44],
      [0.4, -0.12],
      [0.42, 0.12],
      [0.25, 0.44],
      [0.23, 0.46],
      [0.2, 0.44],
      [0.36, 0.1],
      [0.3, -0.1],
      [0, -0.3],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    28,
  )
    .rotateX(0.85)
    .translate(0, 1, 0)
  group.add(mergedMesh([drum], standard({ color: '#d98a12', roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide })))
  const wheel = (x: number) => new THREE.CylinderGeometry(0.2, 0.2, 0.09, 20).rotateZ(Math.PI / 2).translate(x, 0.2, -0.32)
  group.add(
    mergedMesh(
      [
        rod([-0.5, 0, 0.42], [-0.44, 1.05, 0], 0.028),
        rod([0.5, 0, 0.42], [0.44, 1.05, 0], 0.028),
        rod([-0.5, 0.2, -0.32], [-0.44, 1.05, 0], 0.028),
        rod([0.5, 0.2, -0.32], [0.44, 1.05, 0], 0.028),
        rod([-0.5, 0.2, -0.32], [0.5, 0.2, -0.32], 0.028),
        rod([-0.5, 0.02, 0.42], [0.5, 0.02, 0.42], 0.028),
        new THREE.BoxGeometry(0.3, 0.32, 0.26).translate(0.62, 0.78, 0),
        wheel(-0.56),
        wheel(0.56),
      ],
      steel,
    ),
  )
  group.position.set(mixer.x, ground.height(mixer.x, mixer.z), mixer.z)
  group.rotation.y = mixer.yaw
  return group
}

/** Letrero de obra con el nombre real del proyecto. */
export function createSign({ layout: { sign }, ground }: SiteSim, name: string, category: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 640
  const draw = canvas.getContext('2d')!
  const font = (size: number, weight = 800) => `${weight} ${size}px "Archivo Variable", system-ui, sans-serif`
  draw.fillStyle = '#f7f5ef'
  draw.fillRect(0, 0, 1024, 640)
  draw.fillStyle = '#031328'
  draw.fillRect(0, 0, 1024, 150)
  draw.fillStyle = '#f4a419'
  draw.fillRect(0, 150, 1024, 18)
  draw.font = font(74)
  draw.fillText('OBRA EN PROCESO', 56, 102, 912)
  draw.fillStyle = '#031328'
  let size = 118
  do draw.font = font((size -= 6))
  while (size > 56 && draw.measureText(name).width > 912)
  draw.fillText(name, 56, 345, 912)
  draw.fillStyle = '#3d4d65'
  draw.font = font(56, 550)
  draw.fillText(category, 56, 440, 912)
  draw.font = font(44, 550)
  draw.fillText('Levantamiento topográfico con Geova', 56, 560, 912)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const group = new THREE.Group()
  const face = standard({ map: texture, roughness: 0.6 })
  const edge = standard({ color: '#c4bfb2' })
  const board = new THREE.Mesh(new THREE.BoxGeometry(2, 1.25, 0.04), [edge, edge, edge, edge, face, face])
  board.position.y = 1.45
  board.castShadow = true
  group.add(
    board,
    mergedMesh([rod([-0.8, -0.3, -0.05], [-0.8, 2.05, -0.05], 0.035, 8), rod([0.8, -0.3, -0.05], [0.8, 2.05, -0.05], 0.035, 8)], standard({ color: '#8a6a43' })),
  )
  group.position.set(sign.x, ground.height(sign.x, sign.z), sign.z)
  group.rotation.y = sign.yaw
  return group
}

export function createTruck({ layout: { truck }, ground }: SiteSim, { models }: Assets) {
  const model = models.truck.scene
  const box = new THREE.Box3().setFromObject(model)
  const size = box.getSize(new THREE.Vector3())
  const group = new THREE.Group()
  const long = Math.max(size.x, size.z)
  model.scale.multiplyScalar(4.9 / long)
  if (size.x > size.z) model.rotation.y += Math.PI / 2
  model.updateMatrixWorld(true)
  box.setFromObject(model)
  const center = box.getCenter(new THREE.Vector3())
  model.position.sub(new THREE.Vector3(center.x, box.min.y, center.z))
  model.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = object.receiveShadow = true
      object.material.metalness = 0.15
      object.material.roughness = 0.45
    }
  })
  group.add(model)
  group.position.set(truck.x, ground.height(truck.x, truck.z) + 0.03, truck.z)
  group.rotation.y = truck.yaw
  return group
}

/** Mojoneras, hilo y rayas de cal: dejan claro qué se está midiendo. */
export function createBoundary({ lot, ground }: SiteSim) {
  const group = new THREE.Group()
  const { corners } = lot
  const next = (index: number) => corners[(index + 1) % corners.length]!

  const stakes = corners.map(({ x, z }) => new THREE.BoxGeometry(0.12, 0.34, 0.12).translate(x, ground.height(x, z) + 0.09, z))
  const caps = corners.map(({ x, z }) => new THREE.BoxGeometry(0.125, 0.05, 0.125).translate(x, ground.height(x, z) + 0.27, z))
  group.add(mergedMesh(stakes, standard({ color: '#d9d5ca' })), mergedMesh(caps, standard({ color: '#c8322b' })))

  const lime = new THREE.MeshStandardMaterial({ color: '#f4f2ea', roughness: 1, transparent: true, opacity: 0.82 })
  group.add(mergedMesh(corners.map((corner, index) => groundRibbon(corner, next(index), 0.07, ground.height)), lime, { cast: false }))

  // El lindero en curso, resaltado; cada uno se enciende por separado
  const glow = new THREE.MeshBasicMaterial({ color: '#f4a419', transparent: true, opacity: 0.85, depthWrite: false })
  const edges = corners.map((corner, index) => {
    const mesh = new THREE.Mesh(groundRibbon(corner, next(index), 0.2, ground.height, 0.022), glow)
    mesh.visible = false
    group.add(mesh)
    return mesh
  })
  return { group, edges, glow }
}

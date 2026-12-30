import * as THREE from 'three'
import { hash } from '../ground'
import type { SiteSim } from '../SiteSim'
import { hiddenSolids } from '../layout'
import type { Assets } from './assets'

/** Recortes dentro de `vegetacion.webp` (2048 × 1024) y su tamaño real en metros. */
const TREES = [
  { x: 0, y: 0, w: 800, h: 640, width: 4.3, height: 3.44 },
  { x: 800, y: 0, w: 800, h: 640, width: 5.47, height: 4.38 },
]
const SHRUBS = [
  { x: 0, y: 640, w: 512, h: 384, width: 3.15, height: 2.36 },
  { x: 512, y: 640, w: 512, h: 384, width: 2.69, height: 2.01 },
  { x: 1024, y: 640, w: 512, h: 384, width: 2.26, height: 1.7 },
  { x: 1536, y: 640, w: 512, h: 384, width: 1.92, height: 1.44 },
]

/** ¿Hay lugar para una planta, sin meterse a una casa, la calle o el terreno? */
function createClearing(sim: SiteSim) {
  const { lot, layout, ground } = sim
  const solids = [...layout.pieces, ...hiddenSolids(layout)].filter((piece) => piece.top > 0.05 && piece.bottom < 1)
  return (x: number, z: number, margin: number) =>
    Math.abs(z - ground.streetZ) > 4.6 + margin &&
    !(Math.abs(x) < lot.half.x + 0.4 + margin && Math.abs(z) < lot.half.z + 0.4 + margin) &&
    Math.hypot(x - ground.mound.x, z - ground.mound.z) > 2.6 + margin &&
    !layout.posts.some((post) => Math.hypot(x - post.x, z - post.z) < post.radius + margin + 0.15) &&
    !solids.some((piece) => {
      const [cos, sin] = [Math.cos(piece.yaw ?? 0), Math.sin(piece.yaw ?? 0)]
      const [dx, dz] = [x - piece.x, z - piece.z]
      return Math.abs(dx * cos - dz * sin) < piece.width / 2 + margin && Math.abs(dx * sin + dz * cos) < piece.depth / 2 + margin
    })
}

/**
 * Árboles y arbustos: recortes de modelos reales que siempre miran a la cámara. A esta distancia
 * se ven como el modelo completo y cuestan dos triángulos en lugar de cien mil.
 */
export function createPlants(sim: SiteSim, { textures }: Assets) {
  const clear = createClearing(sim)
  const { radius } = sim.lot
  const origin: number[] = []
  const size: number[] = []
  const rect: number[] = []

  const add = (x: number, z: number, sprite: (typeof TREES)[number], scale: number, seed: number) => {
    origin.push(x, sim.ground.height(x, z) - 0.05, z)
    const flip = hash(seed, 5) > 0.5
    size.push(sprite.width * scale, sprite.height * scale)
    const [u, v, w, h] = [sprite.x / 2048, 1 - (sprite.y + sprite.h) / 1024, sprite.w / 2048, sprite.h / 1024]
    rect.push(flip ? u + w : u, v, flip ? -w : w, h)
  }

  for (let index = 0; index < 260; index++) {
    const angle = hash(index, 1) * Math.PI * 2
    const away = radius + 11 + hash(index, 2) ** 1.4 * 78
    const [x, z] = [Math.cos(angle) * away, Math.sin(angle) * away]
    if (!clear(x, z, 2.4)) continue
    add(x, z, TREES[index % 2]!, 1.15 + hash(index, 3) * 0.95, index)
  }
  for (let index = 0; index < 190; index++) {
    const angle = hash(index, 11) * Math.PI * 2
    const away = radius + 3.5 + hash(index, 12) ** 1.3 * 40
    const [x, z] = [Math.cos(angle) * away, Math.sin(angle) * away]
    if (!clear(x, z, 0.75) || sim.ground.grass(x, z) < 0.35) continue
    add(x, z, SHRUBS[index % 4]!, 0.32 + hash(index, 13) * 0.42, index + 500)
  }

  const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.index = quad.index
  geometry.setAttribute('position', quad.getAttribute('position'))
  geometry.setAttribute('uv', quad.getAttribute('uv'))
  geometry.setAttribute('origin', new THREE.InstancedBufferAttribute(new Float32Array(origin), 3))
  geometry.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(size), 2))
  geometry.setAttribute('rect', new THREE.InstancedBufferAttribute(new Float32Array(rect), 4))
  geometry.instanceCount = origin.length / 3

  const material = new THREE.MeshBasicMaterial({ map: textures.plants, alphaTest: 0.32, side: THREE.DoubleSide })
  material.alphaToCoverage = true
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 origin;\nattribute vec2 size;\nattribute vec4 rect;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = rect.xy + uv * rect.zw;')
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        vec2 toCamera = normalize(cameraPosition.xz - origin.xz);
        vec3 transformed = origin + vec3(toCamera.y, 0.0, -toCamera.x) * position.x * size.x;
        transformed.y += position.y * size.y;
        `,
      )
  }
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  return { mesh, material }
}

const BLADES = 7

function tuft() {
  const position: number[] = []
  const color: number[] = []
  const index: number[] = []
  for (let blade = 0; blade < BLADES; blade++) {
    const angle = (blade / BLADES) * Math.PI * 2 + hash(blade, 1)
    const [x, z] = [Math.cos(angle) * 0.05 * hash(blade, 2), Math.sin(angle) * 0.05 * hash(blade, 2)]
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)]
    const height = 0.6 + hash(blade, 3) * 0.4
    const lean = 0.16 + hash(blade, 4) * 0.26
    const base = position.length / 3
    const width = 0.026
    const point = (t: number, side: number) =>
      position.push(x + dx * lean * t * t - dz * width * side * (1 - t * 0.55), height * t, z + dz * lean * t * t + dx * width * side * (1 - t * 0.55))
    point(0, -1)
    point(0, 1)
    point(0.55, -1)
    point(0.55, 1)
    point(1, 0)
    for (const shade of [0.42, 0.42, 0.8, 0.8, 1.15]) color.push(shade, shade, shade)
    index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
  // Normales hacia arriba: el pasto toma la misma luz que el suelo
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  geometry.setIndex(index)
  return geometry
}

/** Matas de pasto que se mueven con el viento, solo cerca de donde se camina. */
export function createGrass(sim: SiteSim, count: number) {
  const clear = createClearing(sim)
  const wind = { value: 0 }
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace(
      '#include <begin_vertex>',
      /* glsl */ `
      #include <begin_vertex>
      vec2 root = instanceMatrix[3].xz;
      float sway = sin(wind * 1.7 + root.x * 0.6 + root.y * 0.4) + 0.5 * sin(wind * 3.9 + root.x * 2.0);
      transformed.xz += vec2(0.05, 0.03) * sway * position.y * position.y;
      `,
    )
  }
  const spots: { x: number; z: number; seed: number }[] = []
  const reach = sim.lot.radius + 17
  for (let seed = 0; spots.length < count && seed < count * 6; seed++) {
    const angle = hash(seed, 21) * Math.PI * 2
    const away = Math.sqrt(hash(seed, 22)) * reach
    const [x, z] = [Math.cos(angle) * away, Math.sin(angle) * away]
    if (sim.ground.grass(x, z) > 0.28 + hash(seed, 23) * 0.35 && clear(x, z, 0.12)) spots.push({ x, z, seed })
  }
  const mesh = new THREE.InstancedMesh(tuft(), material, spots.length)
  const helper = new THREE.Object3D()
  const color = new THREE.Color()
  spots.forEach(({ x, z, seed }, index) => {
    const scale = 0.16 + hash(seed, 24) ** 2 * 0.3
    helper.position.set(x, sim.ground.height(x, z) - 0.01, z)
    helper.rotation.y = hash(seed, 25) * 6.3
    helper.scale.set(scale * 1.25, scale, scale * 1.25)
    helper.updateMatrix()
    mesh.setMatrixAt(index, helper.matrix)
    mesh.setColorAt(index, color.setHSL(0.17 + hash(seed, 26) * 0.07, 0.42, 0.27 + hash(seed, 27) * 0.15))
  })
  mesh.receiveShadow = true
  mesh.matrixAutoUpdate = false
  mesh.computeBoundingSphere()
  return { mesh, wind }
}

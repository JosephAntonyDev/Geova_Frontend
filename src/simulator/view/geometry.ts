import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Solid } from '../solids'

const matrix = new THREE.Matrix4()
const rotation = new THREE.Quaternion()
const up = new THREE.Vector3(0, 1, 0)

/**
 * Caja con las texturas a escala real: un block mide lo mismo en un muro largo que en uno corto.
 * `tile` son los metros que cubre la imagen.
 */
export function solidGeometry({ x, z, width, depth, bottom, top, yaw = 0 }: Solid, tile: number) {
  const height = top - bottom
  const geometry = new THREE.BoxGeometry(width, height, depth)
  const uv = geometry.getAttribute('uv')
  // Caras de BoxGeometry, en orden: ±x, ±y, ±z, con cuatro vértices cada una
  const spans = [
    [depth, height],
    [depth, height],
    [width, depth],
    [width, depth],
    [width, height],
    [width, height],
  ]
  for (let index = 0; index < uv.count; index++) {
    const [u, v] = spans[Math.floor(index / 4)]!
    uv.setXY(index, (uv.getX(index) * u!) / tile, (uv.getY(index) * v! + bottom) / tile)
  }
  matrix.compose(new THREE.Vector3(x, (bottom + top) / 2, z), rotation.setFromAxisAngle(up, yaw), new THREE.Vector3(1, 1, 1))
  return geometry.applyMatrix4(matrix)
}

/** Une muchas piezas en una sola malla: una llamada de dibujo en vez de cientos. */
export function mergedMesh(parts: THREE.BufferGeometry[], material: THREE.Material, { cast = true, receive = true } = {}) {
  const plain = parts.map((part) => (part.index ? part.toNonIndexed() : part))
  const mesh = new THREE.Mesh(mergeGeometries(plain), material)
  parts.forEach((part) => part.dispose())
  mesh.castShadow = cast
  mesh.receiveShadow = receive
  mesh.matrixAutoUpdate = false
  return mesh
}

/** Cilindro entre dos puntos: varillas, patas, cables. */
export function rod(from: THREE.Vector3Tuple, to: THREE.Vector3Tuple, radius: number, sides = 6, radiusTo = radius) {
  const a = new THREE.Vector3(...from)
  const b = new THREE.Vector3(...to)
  const geometry = new THREE.CylinderGeometry(radiusTo, radius, a.distanceTo(b), sides)
  rotation.setFromUnitVectors(up, b.clone().sub(a).normalize())
  matrix.compose(a.add(b).multiplyScalar(0.5), rotation, new THREE.Vector3(1, 1, 1))
  return geometry.applyMatrix4(matrix)
}

/** Listón pegado al suelo entre dos puntos, siguiendo sus ondulaciones. */
export function groundRibbon(
  from: { x: number; z: number },
  to: { x: number; z: number },
  width: number,
  height: (x: number, z: number) => number,
  lift = 0.012,
  step = 0.35,
) {
  const length = Math.hypot(to.x - from.x, to.z - from.z)
  const segments = Math.max(1, Math.ceil(length / step))
  const side = { x: (-(to.z - from.z) / length) * (width / 2), z: ((to.x - from.x) / length) * (width / 2) }
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (let i = 0; i <= segments; i++) {
    const [x, z] = [from.x + ((to.x - from.x) * i) / segments, from.z + ((to.z - from.z) * i) / segments]
    for (const sign of [-1, 1]) {
      const [px, pz] = [x + side.x * sign, z + side.z * sign]
      position.push(px, height(px, pz) + lift, pz)
      uv.push((sign + 1) / 2, (length * i) / segments)
    }
    if (i < segments) {
      const base = i * 2
      index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** Libera la memoria de video de todo lo que cuelga de un objeto. */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line)) return
    object.geometry.dispose()
    for (const material of [object.material].flat() as THREE.Material[]) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose()
      material.dispose()
    }
  })
}

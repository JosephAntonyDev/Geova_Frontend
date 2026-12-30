import * as THREE from 'three'
import { streetHalf } from '../ground'
import type { SiteSim } from '../SiteSim'
import type { Assets } from './assets'
import { groundRibbon, mergedMesh } from './geometry'

const SEGMENTS = 150
/** La malla es fina junto al terreno y se abre hacia los cerros. */
const spread = (t: number) => 20 * t + 210 * t ** 5

export function createGroundMesh(sim: SiteSim, { textures }: Assets) {
  const { ground } = sim
  const geometry = new THREE.PlaneGeometry(2, 2, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2)
  const position = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  const cover = new Float32Array(position.count)
  for (let index = 0; index < position.count; index++) {
    const x = spread(position.getX(index))
    const z = spread(position.getZ(index))
    position.setXYZ(index, x, ground.height(x, z), z)
    uv.setXY(index, x / 2.4, z / 2.4)
    cover[index] = ground.grass(x, z)
  }
  geometry.setAttribute('cover', new THREE.BufferAttribute(cover, 1))
  geometry.computeVertexNormals()

  const material = new THREE.MeshStandardMaterial({
    map: textures.dirt,
    normalMap: textures.dirtNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 1,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grassMap = { value: textures.grass }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float cover;\nvarying float vCover;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCover = cover;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D grassMap;\nvarying float vCover;')
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        // Dos escalas de la misma foto y un moteado amplio esconden la repetición
        vec3 dirt = mix(texture2D(map, vMapUv).rgb, texture2D(map, vMapUv * 0.27 + 0.31).rgb, 0.42);
        vec3 grass = mix(texture2D(grassMap, vMapUv * 0.62).rgb, texture2D(grassMap, vMapUv * 0.13).rgb, 0.4);
        float patches = texture2D(grassMap, vMapUv * 0.041).g;
        float detail = texture2D(grassMap, vMapUv * 0.62).g;
        float green = smoothstep(0.3, 0.62, vCover + (detail - 0.2) * 0.7 + (patches - 0.2) * 0.5);
        grass *= vec3(0.98, 1.16, 0.72);
        diffuseColor.rgb *= mix(dirt, grass, green) * mix(0.8, 1.22, smoothstep(0.08, 0.34, patches));
        `,
      )
  }

  const mesh = new THREE.Mesh(geometry, material)
  mesh.receiveShadow = true
  mesh.matrixAutoUpdate = false
  return mesh
}

/** Calle de asfalto con su raya, frente al terreno. */
export function createStreet({ ground }: SiteSim, { textures }: Assets) {
  const group = new THREE.Group()
  const ends = [
    { x: -150, z: ground.streetZ },
    { x: 150, z: ground.streetZ },
  ] as const
  const surface = groundRibbon(...ends, streetHalf * 2, ground.height, 0.03, 3)
  const uv = surface.getAttribute('uv')
  for (let index = 0; index < uv.count; index++) uv.setXY(index, uv.getX(index) * 2.5, uv.getY(index) / 2.4)
  const asphalt = new THREE.MeshStandardMaterial({ map: textures.concrete, color: '#6d6e70', roughness: 0.96 })
  group.add(mergedMesh([surface], asphalt, { cast: false }))

  const dashes = Array.from({ length: 26 }, (_, index) => {
    const x = (index - 13) * 5
    return groundRibbon({ x, z: ground.streetZ }, { x: x + 2.4, z: ground.streetZ }, 0.13, ground.height, 0.045, 3)
  })
  group.add(mergedMesh(dashes, new THREE.MeshStandardMaterial({ color: '#e6c25a', roughness: 0.9 }), { cast: false }))
  return group
}

import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import block from '../assets/block.webp'
import blockNormal from '../assets/block-normal.webp'
import truck from '../assets/camioneta.glb?url'
import skyDay from '../assets/cielo-dia.webp'
import skyDusk from '../assets/cielo-tarde.webp'
import concrete from '../assets/concreto.webp'
import grass from '../assets/pasto.webp'
import dirt from '../assets/tierra.webp'
import dirtNormal from '../assets/tierra-normal.webp'
import worker from '../assets/trabajador.glb?url'
import plants from '../assets/vegetacion.webp'

const TEXTURES = { block, blockNormal, concrete, grass, dirt, dirtNormal, plants }
const MODELS = { truck, worker }

export type Light = 'day' | 'dusk'

export interface Assets {
  textures: Record<keyof typeof TEXTURES, THREE.Texture>
  models: Record<keyof typeof MODELS, GLTF>
}

export async function loadAssets(anisotropy: number): Promise<Assets> {
  const images = new THREE.TextureLoader()
  const models = new GLTFLoader()
  const texture = async ([name, url]: [string, string]) => {
    const loaded = await images.loadAsync(url)
    loaded.wrapS = loaded.wrapT = name === 'plants' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping
    if (!name.endsWith('Normal')) loaded.colorSpace = THREE.SRGBColorSpace
    loaded.anisotropy = name === 'plants' ? 1 : anisotropy
    return [name, loaded] as const
  }
  const [textures, gltf] = await Promise.all([
    Promise.all(Object.entries(TEXTURES).map(texture)),
    Promise.all(Object.entries(MODELS).map(async ([name, url]) => [name, await models.loadAsync(url)] as const)),
  ])
  return { textures: Object.fromEntries(textures), models: Object.fromEntries(gltf) } as Assets
}

export async function loadSky(light: Light) {
  const sky = await new THREE.TextureLoader().loadAsync(light === 'day' ? skyDay : skyDusk)
  sky.colorSpace = THREE.SRGBColorSpace
  sky.wrapS = THREE.RepeatWrapping
  sky.generateMipmaps = false
  sky.minFilter = THREE.LinearFilter
  return sky
}

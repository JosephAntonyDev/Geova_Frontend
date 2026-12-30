import * as THREE from 'three'
import { loadSky, type Light } from './assets'

interface Mood {
  sun: THREE.ColorRepresentation
  sunPower: number
  ambient: number
  exposure: number
  fog: THREE.ColorRepresentation
  /** Color del suelo que rebota hacia las sombras. */
  bounce: THREE.ColorRepresentation
  /** Tinte de árboles y arbustos, que traen su luz ya horneada. */
  plants: THREE.ColorRepresentation
  /** Altura del sol en la fotografía del cielo, en grados. */
  elevation: number
  skyGain: number
}

/** Mediodía con el tema claro; última hora de la tarde con el oscuro. */
export const MOODS: Record<Light, Mood> = {
  day: {
    sun: '#fff0d8',
    sunPower: 3.7,
    ambient: 2,
    exposure: 1.14,
    fog: '#b9c6d4',
    bounce: '#8d7a5d',
    plants: '#ffffff',
    elevation: 50,
    skyGain: 1.25,
  },
  dusk: {
    sun: '#ffb574',
    sunPower: 3.6,
    ambient: 2,
    exposure: 1.05,
    fog: '#b59c88',
    bounce: '#5b4a3c',
    plants: '#b7a08c',
    elevation: 17,
    skyGain: 0.82,
  },
}

/** Posición del sol dentro de la fotografía, como fracción de la vuelta completa. */
const SUN_IN_PHOTO = 0.6
/** De dónde viene la luz: poniente y un poco al sur, para que la obra quede iluminada de frente. */
const SUN_AZIMUTH = Math.atan2(0.62, -0.78)

export class Sky {
  readonly sun = new THREE.DirectionalLight()
  readonly dome: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>
  readonly direction = new THREE.Vector3()
  private environment: THREE.WebGLRenderTarget | null = null

  private readonly renderer: THREE.WebGLRenderer
  private readonly scene: THREE.Scene

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, span: number) {
    this.renderer = renderer
    this.scene = scene
    // La fotografía cubre del cenit a unos grados bajo el horizonte
    const geometry = new THREE.SphereGeometry(420, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.53)
    this.dome = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: true }),
    )
    this.dome.renderOrder = -1
    this.dome.frustumCulled = false
    // En la esfera, u avanza de −x hacia +z: se gira para que el sol de la foto coincida con la luz
    this.dome.rotation.y = -(SUN_AZIMUTH - (Math.PI - SUN_IN_PHOTO * Math.PI * 2))

    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    const camera = this.sun.shadow.camera
    Object.assign(camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 90 })
    this.sun.shadow.normalBias = 0.035
    this.sun.shadow.bias = -0.0004
    this.sun.shadow.radius = 2.2
    scene.add(this.dome, this.sun, this.sun.target)
  }

  async apply(light: Light) {
    const texture = await loadSky(light)
    const mood = MOODS[light]
    const { material } = this.dome
    material.map?.dispose()
    material.map = texture
    material.color.setScalar(mood.skyGain)
    material.needsUpdate = true

    const elevation = THREE.MathUtils.degToRad(mood.elevation)
    this.direction.set(
      Math.cos(SUN_AZIMUTH) * Math.cos(elevation),
      Math.sin(elevation),
      Math.sin(SUN_AZIMUTH) * Math.cos(elevation),
    )
    this.sun.position.copy(this.direction).multiplyScalar(45)
    this.sun.color.set(mood.sun)
    this.sun.intensity = mood.sunPower
    this.renderer.toneMappingExposure = mood.exposure
    this.scene.fog = new THREE.Fog(mood.fog, 42, 260)
    this.scene.environmentIntensity = mood.ambient
    this.bakeEnvironment(mood)
    return mood
  }

  /** El cielo también ilumina: se guarda una versión borrosa para las sombras y los reflejos. */
  private bakeEnvironment(mood: Mood) {
    const stage = new THREE.Scene()
    const dome = this.dome.clone()
    const floor = new THREE.Mesh(
      new THREE.SphereGeometry(400, 16, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: mood.bounce, side: THREE.BackSide }),
    )
    stage.add(floor, dome)
    const generator = new THREE.PMREMGenerator(this.renderer)
    const next = generator.fromScene(stage, 0.02, 1, 1000)
    this.scene.environment = next.texture
    this.environment?.dispose()
    this.environment = next
    generator.dispose()
    floor.geometry.dispose()
    floor.material.dispose()
  }

  dispose() {
    this.environment?.dispose()
    this.sun.shadow.map?.dispose()
  }
}

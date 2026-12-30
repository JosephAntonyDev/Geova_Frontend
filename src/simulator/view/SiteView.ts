import * as THREE from 'three'
import type { SiteSim } from '../SiteSim'
import { hitPost, hitSolid, rayFrom } from '../solids'
import { loadAssets, type Light } from './assets'
import { Equipment } from './equipment'
import { disposeTree } from './geometry'
import { createGroundMesh, createStreet } from './ground'
import { Crew } from './people'
import { createBoundary, createPieces, createProps, createSign, createTruck } from './site'
import { MOODS, Sky } from './sky'
import { createGrass, createPlants } from './vegetation'

/** «lens»: lo que ve la cámara del equipo. «site»: el equipo visto desde atrás. */
export type Vantage = 'lens' | 'site'

/** Lugar en pantalla de una etiqueta, en píxeles; null si queda fuera de cuadro. */
export type Anchor = { x: number; y: number } | null

interface Options {
  name: string
  category: string
  light: Light
  vantage: Vantage
  /** Sin vaivenes para quien pide menos movimiento. */
  calm: boolean
}

/** Cámara detrás y un poco a un lado del equipo. */
const CLOSE = { yaw: 0.34, pitch: 0.38, distance: 6.4 }
const MAX_PIXEL_RATIO = 1.75
const MIN_PIXEL_RATIO = 0.6
/** Tope de 72 cuadros por segundo: en pantallas de 144 Hz dibujar más solo gasta batería. */
const MIN_FRAME = 1 / 75
/** En reposo solo se mueven el pasto y las personas: bastan 30. */
const IDLE_FRAME = 1 / 32
const lerpTo = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)

/** Dibuja un `SiteSim`. Todo lo pesado se arma una vez; por cuadro solo se mueven unas cuantas piezas. */
export class SiteView {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(50, 1, 0.05, 460)
  private readonly equipment = new Equipment()
  private readonly sky: Sky
  private readonly beam: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>
  private readonly dot: THREE.Sprite
  private readonly ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>
  private readonly sim: SiteSim
  private readonly options: Options

  private crew: Crew | null = null
  private wind: { value: number } | null = null
  private plants: THREE.MeshBasicMaterial | null = null
  private boundary: ReturnType<typeof createBoundary> | null = null
  private width = 1
  private height = 1
  private pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO)
  /** Ritmo de los últimos cuadros, para ajustar la resolución. */
  private readonly pace = { time: 0, frames: 0, before: 0, previous: 1, settled: false }
  private still = 0
  private time = 0
  /** Tiempo acumulado desde el último cuadro dibujado. */
  private owed = 0
  private disposed = false

  private orbit = { ...CLOSE }
  private zoom = 1
  private eye = { ...CLOSE, yaw: 0, x: 0, y: 0, z: 0 }

  constructor(canvas: HTMLCanvasElement, sim: SiteSim, options: Options) {
    this.sim = sim
    this.options = options
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.shadowMap.autoUpdate = false
    this.sky = new Sky(this.renderer, this.scene, sim.lot.radius + 13)

    const red = new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, fog: false })
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 1, 6, 1, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2), red)
    this.dot = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }),
    )
    this.dot.renderOrder = 5
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.5, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#f4a419', transparent: true, depthWrite: false }),
    )
    this.scene.add(this.equipment.root, this.beam, this.dot, this.ring)
    this.eye.yaw = sim.yaw
    Object.assign(this.eye, { x: sim.x, y: sim.floor, z: sim.z })
  }

  async load() {
    const { sim, scene, options } = this
    const [assets] = await Promise.all([
      loadAssets(Math.min(8, this.renderer.capabilities.getMaxAnisotropy())),
      this.sky.apply(options.light),
      document.fonts.load('800 74px "Archivo Variable"'),
    ])
    if (this.disposed) return

    const plants = createPlants(sim, assets)
    const grass = createGrass(sim, matchMedia('(pointer: coarse)').matches ? 2600 : 4200)
    this.boundary = createBoundary(sim)
    this.crew = new Crew(sim, assets)
    this.wind = grass.wind
    this.plants = plants.material
    this.plants.color.set(MOODS[options.light].plants)
    scene.add(
      createGroundMesh(sim, assets),
      createStreet(sim, assets),
      createPieces(sim.layout, assets),
      createProps(sim, assets),
      createSign(sim, options.name, options.category),
      createTruck(sim, assets),
      this.boundary.group,
      this.crew.root,
      plants.mesh,
      grass.mesh,
    )
    // Lo que no se mueve no necesita recalcular su matriz en cada cuadro
    scene.updateMatrixWorld(true)
    this.crew.moveTo(sim, 0)
    this.renderer.shadowMap.needsUpdate = true
    await this.renderer.compileAsync(scene, this.camera)
  }

  async setLight(light: Light) {
    if (light === this.options.light) return
    this.options.light = light
    await this.sky.apply(light)
    this.plants?.color.set(MOODS[light].plants)
    this.wake()
    this.renderer.shadowMap.needsUpdate = true
  }

  setVantage(vantage: Vantage) {
    this.options.vantage = vantage
    this.zoom = 1
    this.wake()
  }

  /** Lindero que se resalta en el suelo. Con −1 ya se midió todo: la cámara sube a ver el terreno completo. */
  setEdge(index: number) {
    this.boundary?.edges.forEach((edge, position) => (edge.visible = index < 0 || position === index))
    Object.assign(this.orbit, index < 0 ? { ...CLOSE, pitch: 0.72, distance: this.sim.lot.radius * 2.3 + 2 } : CLOSE)
    this.wake()
  }

  setReading(value: string, label: string) {
    this.equipment.show(value, label)
  }

  resize(width: number, height: number) {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.camera.aspect = this.width / this.height
    this.camera.updateProjectionMatrix()
    this.applySize()
    this.wake()
    // Cambiar el tamaño borra el lienzo: se repinta en el mismo cuadro para que no parpadee
    if (this.crew) this.renderer.render(this.scene, this.camera)
  }

  private applySize() {
    this.renderer.setPixelRatio(this.pixelRatio)
    this.renderer.setSize(this.width, this.height, false)
  }

  /** Arrastrar: con la cámara se apunta; en el terreno se rodea al equipo. */
  drag(dx: number, dy: number) {
    const scale = (this.camera.fov * Math.PI) / 180 / this.height
    if (this.options.vantage === 'lens') this.sim.look(dx * scale, dy * scale)
    else {
      this.orbit.yaw -= dx * scale * 3.2
      this.orbit.pitch = THREE.MathUtils.clamp(this.orbit.pitch + dy * scale * 2.4, 0.04, 1.35)
    }
    this.wake()
  }

  zoomBy(factor: number) {
    if (this.options.vantage === 'lens') this.zoom = THREE.MathUtils.clamp(this.zoom * factor, 1, 4)
    else this.orbit.distance = THREE.MathUtils.clamp(this.orbit.distance / factor, 2.2, 26)
    this.wake()
  }

  wake() {
    this.still = 0
  }

  /** Se llama en cada cuadro, después de avanzar la simulación. */
  render(dt: number) {
    const { sim, crew } = this
    if (!crew) return
    this.time += dt
    crew.moveTo(sim, sim.travelTime * 0.92)

    const active = sim.traveling || sim.speed > 0.02 || crew.moving || Object.values(sim.controls).some(Boolean)
    this.still = active ? 0 : this.still + dt
    this.owed += dt
    if (this.owed < (this.still > 1.2 ? IDLE_FRAME : MIN_FRAME)) return
    const step = this.owed
    this.owed = 0

    this.adapt(step)
    crew.update(sim, step)
    if (this.wind && !this.options.calm) this.wind.value = this.time
    this.equipment.update(sim)
    this.moveCamera(step)
    this.moveLaser()
    if (this.still < 0.5) this.renderer.shadowMap.needsUpdate = true
    this.sky.dome.position.copy(this.camera.position)
    this.renderer.render(this.scene, this.camera)
  }

  private moveCamera(dt: number) {
    const { sim, camera, eye, orbit, options } = this
    const lens = options.vantage === 'lens'
    this.equipment.root.visible = !lens

    // En pantallas verticales se abre el ángulo para que quepa lo mismo a lo ancho
    const wanted = lens ? 46 : 50
    const across = 2 * Math.atan(Math.tan((wanted * Math.PI) / 360) * Math.max(1, 0.92 / camera.aspect)) * (180 / Math.PI)
    const fov = Math.min(78, across) / (lens ? this.zoom : 1)
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov += (fov - camera.fov) * lerpTo(12, dt)
      camera.updateProjectionMatrix()
    }

    if (lens) {
      camera.position.set(sim.x, sim.headY, sim.z)
      camera.rotation.set(sim.pitch, sim.yaw, (-sim.roll * Math.PI) / 180, 'YXZ')
      eye.yaw = sim.yaw
      Object.assign(eye, { x: sim.x, y: sim.floor, z: sim.z })
      return
    }

    const follow = lerpTo(9, dt)
    eye.yaw += Math.atan2(Math.sin(sim.yaw - eye.yaw), Math.cos(sim.yaw - eye.yaw)) * lerpTo(5, dt)
    eye.x += (sim.x - eye.x) * follow
    eye.y += (sim.floor - eye.y) * follow
    eye.z += (sim.z - eye.z) * follow

    // Si un muro queda entre la cámara y el equipo, la cámara sube para librarlo; si no alcanza, se acerca
    const yaw = eye.yaw + orbit.yaw
    const pivot = { x: eye.x, y: eye.y + 1.15, z: eye.z }
    let pitch = orbit.pitch
    let reach = this.clearance(pivot, yaw, pitch)
    while (reach < orbit.distance * 0.8 && pitch < 1.05) {
      pitch += 0.09
      reach = this.clearance(pivot, yaw, pitch)
    }
    eye.pitch += (pitch - eye.pitch) * lerpTo(pitch === orbit.pitch ? 14 : 5, dt)
    eye.distance += (Math.max(1.1, reach) - eye.distance) * lerpTo(5, dt)

    const back = { x: Math.sin(yaw) * Math.cos(eye.pitch), y: Math.sin(eye.pitch), z: Math.cos(yaw) * Math.cos(eye.pitch) }
    camera.position.set(pivot.x + back.x * eye.distance, pivot.y + back.y * eye.distance, pivot.z + back.z * eye.distance)
    camera.position.y = Math.max(camera.position.y, sim.ground.height(camera.position.x, camera.position.z) + 0.25)
    // Mira un poco adelante del equipo, para que se vean los dos extremos
    const ahead = Math.min(2.2, eye.distance * 0.3)
    camera.lookAt(pivot.x - Math.sin(eye.yaw) * ahead, pivot.y, pivot.z - Math.cos(eye.yaw) * ahead)
  }

  /** Metros libres hacia atrás del equipo antes de topar con un muro. */
  private clearance(pivot: { x: number; y: number; z: number }, yaw: number, pitch: number) {
    const ray = rayFrom(pivot.x, pivot.y, pivot.z, yaw + Math.PI, pitch)
    let reach = this.orbit.distance
    for (const solid of this.sim.layout.pieces) {
      const hit = hitSolid(ray, solid)
      if (hit !== null && hit < reach + 0.3) reach = hit - 0.3
    }
    for (const post of this.sim.layout.posts) {
      const hit = post.radius > 0.4 ? hitPost(ray, post) : null
      if (hit !== null && hit < reach + 0.3) reach = hit - 0.3
    }
    return reach
  }

  private moveLaser() {
    const { sim, beam, dot, ring, camera } = this
    const { laser, stand } = sim
    const reaches = laser.hit !== 'none' && laser.distance < 30
    // Sale del LiDAR, que va justo debajo del lente
    beam.position.set(sim.x, sim.headY - 0.052, sim.z)
    dot.position.set(laser.x, laser.y, laser.z)
    beam.lookAt(dot.position)
    beam.scale.z = -(reaches ? beam.position.distanceTo(dot.position) : 24)
    beam.visible = this.options.vantage === 'site'
    beam.material.opacity = laser.hit === 'target' ? 0.75 : 0.45
    dot.visible = reaches
    const away = camera.position.distanceTo(dot.position)
    dot.scale.setScalar((away * Math.tan((camera.fov * Math.PI) / 360) * 2 * 30) / this.height)

    ring.visible = sim.measuring && (sim.hint === 'walk' || this.options.vantage === 'site')
    const pulse = sim.hint === 'walk' && !this.options.calm ? 0.5 + 0.5 * Math.sin(this.time * 4) : 0
    ring.position.set(stand.at.x, sim.ground.height(stand.at.x, stand.at.z) + 0.035, stand.at.z)
    ring.scale.setScalar(1 + pulse * 0.25)
    ring.material.opacity = sim.hint === 'walk' ? 0.95 - pulse * 0.35 : 0.5
  }

  private readonly projected = new THREE.Vector3()

  /** Dónde queda en pantalla un punto del terreno. */
  anchor(x: number, y: number, z: number): Anchor {
    this.projected.set(x, y, z).project(this.camera)
    const { x: px, y: py, z: depth } = this.projected
    if (depth > 1 || Math.abs(px) > 1 || Math.abs(py) > 1) return null
    return { x: ((px + 1) / 2) * this.width, y: ((1 - py) / 2) * this.height }
  }

  /**
   * Baja la resolución si la tarjeta gráfica no alcanza a dibujar fluido. Si bajarla no acelera
   * nada, el freno es otro (ahorro de batería, pantalla de 30 Hz): se restaura y no se insiste.
   */
  private adapt(dt: number) {
    const { pace } = this
    if (pace.settled || this.still > 1 || dt > 0.2) return
    pace.time += dt
    pace.frames += 1
    if (pace.time < 0.8) return
    const average = pace.time / pace.frames
    pace.time = pace.frames = 0

    if (pace.before && average > pace.before * 0.9) {
      this.pixelRatio = pace.previous
      pace.settled = true
      this.applySize()
    } else if (average > 1 / 45 && this.pixelRatio > MIN_PIXEL_RATIO) {
      pace.before = average
      pace.previous = this.pixelRatio
      this.pixelRatio = Math.max(MIN_PIXEL_RATIO, this.pixelRatio * 0.8)
      this.applySize()
    } else pace.before = 0
  }

  dispose() {
    this.disposed = true
    disposeTree(this.scene)
    this.sky.dispose()
    this.renderer.dispose()
    // Los navegadores limitan cuántos lienzos 3D hay vivos: se suelta de inmediato
    this.renderer.forceContextLoss()
  }
}

/** Punto del láser: centro blanco con halo rojo. */
function glowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const draw = canvas.getContext('2d')!
  const gradient = draw.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, '#ffffff')
  gradient.addColorStop(0.16, '#fff1ee')
  gradient.addColorStop(0.3, '#ff3b28')
  gradient.addColorStop(0.55, 'rgba(255, 42, 26, 0.38)')
  gradient.addColorStop(1, 'rgba(255, 42, 26, 0)')
  draw.fillStyle = gradient
  draw.fillRect(0, 0, 64, 64)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

import * as THREE from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { lerp, smoothstep } from '../ground'
import type { SiteSim } from '../SiteSim'
import type { Assets } from './assets'
import { mergedMesh } from './geometry'

/** El modelo mide 1.79 m; así queda de 1.74 m con casco. */
const SCALE = 0.97
const a = new THREE.Vector3()
const b = new THREE.Vector3()
const swing = new THREE.Quaternion()
const world = new THREE.Quaternion()

class Person {
  readonly root = new THREE.Group()
  readonly bones: Record<string, THREE.Object3D> = {}
  private readonly mixer: THREE.AnimationMixer
  private readonly clips: THREE.AnimationClip[]
  private current: THREE.AnimationAction | null = null

  constructor({ models }: Assets, vest: string, trousers: string) {
    const model = clone(models.worker.scene)
    model.scale.setScalar(SCALE)
    model.traverse((object) => {
      this.bones[object.name] = object
      if (!(object instanceof THREE.Mesh)) return
      object.castShadow = true
      object.frustumCulled = false
      const material = (object.material as THREE.MeshStandardMaterial).clone()
      material.metalness = 0
      material.roughness = 0.82
      if (material.name === 'Worker_Vest') material.color.set(vest)
      if (/^Brown2?$/.test(material.name)) material.color.set(trousers)
      if (material.name === 'Worker_Yellow') material.color.set('#f2b10c')
      object.material = material
    })
    this.root.add(model)
    this.mixer = new THREE.AnimationMixer(model)
    this.clips = models.worker.animations
  }

  play(name: string, speed = 1) {
    const clip = this.clips.find((candidate) => candidate.name === name)
    if (!clip) return
    const next = this.mixer.clipAction(clip)
    next.timeScale = speed
    if (next === this.current) return
    next.reset().fadeIn(0.22).play()
    this.current?.fadeOut(0.22)
    this.current = next
  }

  update(dt: number) {
    this.mixer.update(dt)
  }

  /** Gira un hueso para que su punta quede hacia un lugar del mundo. */
  private point(bone: string, tip: string, target: THREE.Vector3) {
    const from = this.bones[bone]
    const to = this.bones[tip]
    if (!from?.parent || !to) return
    from.updateWorldMatrix(true, true)
    from.getWorldPosition(a)
    to.getWorldPosition(b).sub(a).normalize()
    swing.setFromUnitVectors(b, a.negate().add(target).normalize())
    from.getWorldQuaternion(world).premultiply(swing)
    from.quaternion.copy(from.parent.getWorldQuaternion(swing).invert().multiply(world))
  }

  /** Estira un brazo hasta tomar algo, encima de la animación en curso. */
  reach(side: 'L' | 'R', target: THREE.Vector3, elbow: THREE.Vector3) {
    this.point(`UpperArm${side}`, `LowerArm${side}`, elbow)
    this.point(`LowerArm${side}`, `Wrist${side}`, target)
  }
}

/** Mira de topografía: cuadros en cruz sobre blanco, con borde ámbar. */
function targetTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 330
  const draw = canvas.getContext('2d')!
  draw.fillStyle = '#f4a419'
  draw.fillRect(0, 0, 256, 330)
  draw.fillStyle = '#fdfcf8'
  draw.fillRect(14, 14, 228, 302)
  draw.translate(128, 165)
  for (const quarter of [0, 2]) {
    draw.beginPath()
    draw.moveTo(0, 0)
    draw.arc(0, 0, 98, (quarter * Math.PI) / 2, ((quarter + 1) * Math.PI) / 2)
    draw.fillStyle = '#c8322b'
    draw.fill()
  }
  draw.lineWidth = 9
  draw.strokeStyle = '#031328'
  draw.beginPath()
  draw.arc(0, 0, 98, 0, Math.PI * 2)
  draw.stroke()
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

const POLE = 2.25

function createPole() {
  const group = new THREE.Group()
  const bands = Array.from({ length: 9 }, (_, index) =>
    new THREE.CylinderGeometry(0.017, 0.017, POLE / 9, 12).translate(0, (POLE / 9) * (index + 0.5), 0),
  )
  const paint = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.45 })
  group.add(
    mergedMesh(bands.filter((_, index) => index % 2 === 0), paint('#c8322b')),
    mergedMesh(bands.filter((_, index) => index % 2 === 1), paint('#f7f5ee')),
  )
  const texture = targetTexture()
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.44, 0.012),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5, emissive: '#ffffff', emissiveMap: texture, emissiveIntensity: 0.14 }),
  )
  plate.castShadow = true
  plate.position.z = 0.026
  group.add(plate)
  return { group, plate }
}

interface Stand {
  x: number
  z: number
  yaw: number
}

/** Quien sostiene el jalón: camina a la siguiente esquina mientras el equipo se acomoda. */
export class Crew {
  readonly root = new THREE.Group()
  private readonly holder: Person
  private readonly others: Person[]
  private readonly pole = createPole()
  private from: Stand | null = null
  private to: Stand | null = null
  private elapsed = 0
  private seconds = 1
  private readonly hand = new THREE.Vector3()
  private readonly elbow = new THREE.Vector3()

  constructor(sim: SiteSim, assets: Assets) {
    this.holder = new Person(assets, '#ef5a1a', '#3a4657')
    this.holder.play('Idle_Neutral')
    this.others = sim.layout.workers.map(({ x, z, yaw, action }, index) => {
      const person = new Person(assets, index ? '#c9d62a' : '#ef5a1a', index ? '#4b3f33' : '#5a5142')
      person.play(action, 0.8 + index * 0.1)
      person.root.position.set(x, sim.ground.height(x, z), z)
      person.root.rotation.y = yaw
      return person
    })
    this.root.add(this.holder.root, this.pole.group, ...this.others.map((person) => person.root))
  }

  /** `seconds` es lo que tarda el equipo en llegar: el jalón siempre llega antes. */
  moveTo(sim: SiteSim, seconds: number) {
    const next = { ...sim.stand.target, yaw: sim.stand.yaw }
    if (this.to && this.to.x === next.x && this.to.z === next.z && this.to.yaw === next.yaw) return
    this.from = this.to ? this.current() : null
    this.to = next
    this.elapsed = 0
    this.seconds = Math.max(0.01, seconds)
  }

  get moving() {
    return !!this.from
  }

  private current(): Stand {
    const { from, to } = this
    if (!to) return { x: 0, z: 0, yaw: 0 }
    if (!from) return to
    const t = smoothstep(0, 1, this.elapsed / this.seconds)
    const turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw))
    return { x: lerp(from.x, to.x, t), z: lerp(from.z, to.z, t), yaw: from.yaw + turn * t }
  }

  update(sim: SiteSim, dt: number) {
    this.others.forEach((person) => person.update(dt))
    if (!this.to) return
    this.elapsed += dt
    if (this.from && this.elapsed >= this.seconds) this.from = null

    const { x, z, yaw } = this.current()
    const { group, plate } = this.pole
    group.position.set(x, sim.ground.height(x, z), z)
    group.rotation.y = yaw
    plate.position.y = sim.targetY - group.position.y

    // Se para atrás del jalón y hacia afuera del terreno, sin tapar la mira
    const back = { x: -Math.sin(yaw), z: -Math.cos(yaw) }
    const outward = Math.sign(x * Math.cos(yaw) - z * Math.sin(yaw)) || 1
    const side = { x: Math.cos(yaw) * outward, z: -Math.sin(yaw) * outward }
    const { root } = this.holder
    root.position.x = x + back.x * 0.16 + side.x * 0.47
    root.position.z = z + back.z * 0.16 + side.z * 0.47
    root.position.y = sim.ground.height(root.position.x, root.position.z)

    if (this.from && this.to) {
      const distance = Math.hypot(this.to.x - this.from.x, this.to.z - this.from.z)
      this.holder.play('Walk', Math.min(2.4, Math.max(0.8, distance / this.seconds / 1.5)))
      root.rotation.y = Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z)
    } else {
      this.holder.play('Idle_Neutral', 0.7)
      root.rotation.y = yaw
    }
    this.holder.update(dt)
    root.updateMatrixWorld(true)
    this.hand.set(x, group.position.y + 1.13, z)
    this.elbow.set(x + side.x * 0.3 - back.x * 0.12, group.position.y + 0.98, z + side.z * 0.3 - back.z * 0.12)
    // Viendo hacia el equipo, el jalón le queda del lado contrario al que se paró
    this.holder.reach(outward > 0 ? 'R' : 'L', this.hand, this.elbow)
  }
}

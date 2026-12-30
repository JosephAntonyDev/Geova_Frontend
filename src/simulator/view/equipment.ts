import * as THREE from 'three'
import { HEAD_HEIGHT, type SiteSim } from '../SiteSim'
import { mergedMesh, rod } from './geometry'

const RAD = Math.PI / 180

/** El equipo Geova, modelado sobre la foto del real: cabezal, pantalla, horquilla y tripié. */
export class Equipment {
  readonly root = new THREE.Group()
  private readonly tilt = new THREE.Group()
  private readonly pan = new THREE.Group()
  private readonly head = new THREE.Group()
  private readonly canvas = document.createElement('canvas')
  private readonly texture: THREE.CanvasTexture

  constructor() {
    const yellow = new THREE.MeshStandardMaterial({ color: '#e09a14', roughness: 0.48 })
    const black = new THREE.MeshStandardMaterial({ color: '#15191d', roughness: 0.52, metalness: 0.25 })
    const lens = new THREE.MeshStandardMaterial({ color: '#05080c', roughness: 0.06, metalness: 0.5 })

    this.canvas.width = 384
    this.canvas.height = 220
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.show('', '')

    // Todo lo que cabecea, con el origen en el lente: el frente mira a −z
    const cabin = new THREE.CylinderGeometry(0.062, 0.062, 0.125, 8, 1).rotateY(Math.PI / 8).scale(1, 1, 0.8).translate(0, -0.012, 0.04)
    const crown = new THREE.CylinderGeometry(0.03, 0.062, 0.024, 8, 1).rotateY(Math.PI / 8).scale(1, 1, 0.8).translate(0, 0.062, 0.04)
    const frame = [
      new THREE.BoxGeometry(0.42, 0.026, 0.05).translate(0, -0.087, 0.04),
      new THREE.BoxGeometry(0.42, 0.044, 0.05).translate(0, -0.332, 0.04),
      new THREE.BoxGeometry(0.027, 0.22, 0.05).translate(-0.1965, -0.2, 0.04),
      new THREE.BoxGeometry(0.027, 0.22, 0.05).translate(0.1965, -0.2, 0.04),
      new THREE.BoxGeometry(0.4, 0.25, 0.03).translate(0, -0.205, 0.022),
      new THREE.CylinderGeometry(0.066, 0.056, 0.03, 28).translate(0, -0.37, 0.04),
    ]
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.366, 0.21).translate(0, -0.205, 0.052),
      new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false }),
    )
    const barrel = new THREE.CylinderGeometry(0.026, 0.026, 0.05, 24).rotateX(Math.PI / 2).translate(0, 0, -0.03)
    const glass = new THREE.SphereGeometry(0.021, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.054)
    const lidar = new THREE.BoxGeometry(0.042, 0.032, 0.02).translate(0, -0.052, -0.016)
    const eyes = [-0.01, 0.01].map((x) => new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 14).rotateX(Math.PI / 2).translate(x, -0.052, -0.028))
    this.head.add(
      mergedMesh([cabin, crown, ...frame], yellow),
      mergedMesh([barrel, lidar], black),
      mergedMesh([glass, ...eyes], lens),
      screen,
    )

    const yoke = [
      new THREE.BoxGeometry(0.022, 0.24, 0.045).translate(-0.226, -0.31, 0.04),
      new THREE.BoxGeometry(0.022, 0.24, 0.045).translate(0.226, -0.31, 0.04),
      new THREE.BoxGeometry(0.475, 0.034, 0.05).translate(0, -0.428, 0.04),
      new THREE.CylinderGeometry(0.043, 0.043, 0.05, 20).rotateZ(Math.PI / 2).translate(-0.262, -0.21, 0.04),
      new THREE.CylinderGeometry(0.027, 0.027, 0.03, 20).rotateZ(Math.PI / 2).translate(0.25, -0.21, 0.04),
      rod([-0.262, -0.18, 0.04], [-0.242, 0, 0.04], 0.006, 8),
      new THREE.CapsuleGeometry(0.024, 0.04, 6, 14).translate(-0.24, 0.03, 0.04),
      new THREE.CylinderGeometry(0.04, 0.045, 0.1, 20).translate(0, -0.5, 0.04),
    ]
    this.pan.add(this.head, mergedMesh(yoke, black))
    this.pan.position.y = HEAD_HEIGHT

    const hub = HEAD_HEIGHT - 0.55
    const legs = [0, 1, 2].flatMap((leg) => {
      const angle = (leg / 3) * Math.PI * 2 + 0.5
      const reach = (distance: number, y: number): THREE.Vector3Tuple => [Math.sin(angle) * distance, y, Math.cos(angle) * distance]
      const foot = 0.43
      return [
        rod(reach(0.05, hub - 0.01), reach(0.24, hub * 0.5), 0.021, 10),
        rod(reach(0.225, hub * 0.53), reach(foot, 0.0), 0.014, 10),
        new THREE.CylinderGeometry(0.03, 0.03, 0.05, 14).rotateZ(Math.PI / 2).rotateY(angle).translate(...reach(0.232, hub * 0.515)),
        new THREE.SphereGeometry(0.022, 12, 8).translate(...reach(foot, 0.01)),
        rod(reach(0.16, hub * 0.68), [0, hub * 0.6, 0], 0.007, 6),
      ]
    })
    const column = [
      new THREE.CylinderGeometry(0.052, 0.062, 0.12, 20).translate(0, hub + 0.01, 0),
      new THREE.CylinderGeometry(0.024, 0.024, 0.42, 16).translate(0, hub - 0.18, 0),
    ]
    this.tilt.add(this.pan, mergedMesh([...legs, ...column], black))
    this.root.add(this.tilt)
  }

  /** Lo que se lee en la pantalla del equipo. */
  show(value: string, label: string) {
    const draw = this.canvas.getContext('2d')!
    draw.fillStyle = '#05121f'
    draw.fillRect(0, 0, 384, 220)
    draw.textAlign = 'center'
    draw.fillStyle = '#f4a419'
    draw.font = '700 92px "Archivo Variable", system-ui, sans-serif'
    draw.fillText(value, 192, 128, 350)
    draw.fillStyle = '#b6c3d6'
    draw.font = '600 36px "Archivo Variable", system-ui, sans-serif'
    draw.fillText(label, 192, 184, 350)
    this.texture.needsUpdate = true
  }

  update(sim: SiteSim) {
    this.root.position.set(sim.x, sim.floor, sim.z)
    this.pan.rotation.y = sim.yaw
    this.head.rotation.x = sim.pitch
    // El desnivel se mide hacia donde mira el equipo; aquí se lleva a los ejes del terreno
    this.tilt.rotation.set(0, 0, 0)
    this.tilt.rotateY(sim.yaw)
    this.tilt.rotateX(sim.lean * RAD)
    this.tilt.rotateZ(sim.roll * RAD)
    this.tilt.rotateY(-sim.yaw)
  }
}

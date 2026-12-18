import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

export class CameraRig {
  camera = new T.PerspectiveCamera(37, 1, 0.05, 340)
  controls: OrbitControls
  home = new T.Vector3()
  center = new T.Vector3()
  roll = 0
  follow = -1
  flying = true
  elapsed = 0
  previous = new T.Vector3()
  constructor(canvas: HTMLCanvasElement, override: () => void) {
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.minDistance = 1
    this.controls.maxDistance = 110
    this.controls.zoomSpeed = 0.76
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.085
    this.controls.addEventListener('start', () => {
      this.flying = false
      override()
    })
  }
  resize(w: number, h: number) {
    const aspect = (this.camera.aspect = w / h)
    const d = aspect < 0.85 ? Math.max(54, 25 / aspect) : 26 * Math.max(1, 1.61 / aspect)
    this.center.set(aspect < 0.85 ? 4.6 : 3, 0, aspect < 0.85 ? -0.3 : 1.6)
    this.home
      .set(0, d * (aspect < 0.85 ? 0.39 : 0.436), d * (aspect < 0.85 ? 0.92 : 0.9))
      .add(this.center)
    this.camera.updateProjectionMatrix()
  }
  start(reduced: boolean) {
    this.controls.target.copy(this.center)
    this.camera.position.copy(this.home)
    if (!reduced) this.camera.position.add(new T.Vector3(-3, 1.4, 5))
    this.flying = true
    this.roll = this.camera.aspect < 0.85 ? 1.36 : 0
  }
  select(index: number) {
    this.follow = index
    this.elapsed = 0
    this.flying = true
  }
  update(
    dt: number,
    time: number,
    objects: { root: T.Group; r: number }[],
    motion: number,
    reduced: boolean,
  ) {
    const camera = this.camera,
      ctl = this.controls,
      body = objects[this.follow]
    const target = body?.root.position ?? this.center
    if (body && this.elapsed > 0) {
      const delta = target.clone().sub(this.previous)
      ctl.target.add(delta)
      camera.position.add(delta)
    }
    this.elapsed += dt
    this.previous.copy(target)
    ctl.minDistance = body ? body.r * 1.6 : 1
    if (this.flying) {
      const pos = body
        ? new T.Vector3(0, 0.35, 1)
            .normalize()
            .multiplyScalar(body.r * (this.follow === 6 ? 8.5 : 6) * Math.max(1, 1 / camera.aspect))
            .add(target)
        : this.home.clone()
      if (body && this.follow > 0) {
        const axis = target.clone().normalize()
        pos
          .sub(target)
          .applyAxisAngle(new T.Vector3(0, 1, 0), Math.atan2(-axis.x, -axis.z) + 1.15)
          .add(target)
      }
      if (!body) {
        pos.x += Math.sin(time * 0.14) * 1.5 * motion
        pos.y += Math.sin(time * 0.21) * 0.65 * motion
      }
      const ease = reduced ? 1 : 1 - Math.exp(-dt * 3.5)
      ctl.target.lerp(target, ease)
      camera.position.lerp(pos, ease)
    }
    ctl.update(dt)
    const roll = camera.aspect < 0.85 && this.follow < 0 && this.flying ? 1.36 : 0
    this.roll += (roll - this.roll) * (reduced ? 1 : 1 - Math.exp(-dt * 4))
    camera.rotateZ(this.roll)
    camera.updateMatrixWorld()
  }
}

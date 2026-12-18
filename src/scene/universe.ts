import { Journey } from './journey'
import { faces } from '../ui/classic'
import { themes } from './themes'
import * as T from 'three'
import { space } from './sky'
import { stars } from './stars'
import { bodies, makeBody } from './bodies'
import { CameraRig } from './camera'
import { signal, performanceInfo, type Config } from '../state/config'

export function universe(
  host: HTMLDivElement,
  config: () => Config,
  onVisit: (i: number) => void,
  onManual: () => void,
) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context })
  host.append(canvas)
  const scene = new T.Scene(),
    rig = new CameraRig(canvas, onManual),
    cam = rig.camera
  const journey = new Journey(rig)
  let classic = false,
    hidden = false
  const loader = new T.TextureLoader()
  const sky = space(scene, loader.load('./sky.jpg')),
    dust = stars(scene)
  const objects = bodies.map((b, i) => {
    const body = makeBody(b, scene, loader)
    const face = document.createElement('div')
    face.className = 'face'
    face.setAttribute('aria-hidden', 'true')
    face.textContent = faces[i]
    host.append(face)
    return { ...body, face }
  })
  objects.forEach(({ label }, i) => {
    host.append(label)
    label.onclick = () => onVisit(i)
  })
  const pointer = new T.Vector2(),
    ray = new T.Raycaster()
  function hit(e: PointerEvent) {
    pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
    ray.setFromCamera(pointer, cam)
    const object = ray.intersectObjects(
      objects.map((b) => b.surface),
      false,
    )[0]?.object
    return object ? objects.findIndex((b) => b.surface === object) : -1
  }
  let downX = 0,
    downY = 0
  canvas.onpointerdown = (e) => {
    downX = e.clientX
    downY = e.clientY
  }
  canvas.onpointerup = (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6) {
      const index = hit(e)
      if (index >= 0) onVisit(index)
    }
  }
  canvas.onpointermove = (e) => {
    canvas.style.cursor = hit(e) >= 0 ? 'pointer' : 'grab'
  }
  let auto = innerWidth < 760 ? 'Medium' : 'High',
    quality = '',
    lowFrames = 0
  function resize() {
    quality = config().quality === 'Auto' ? auto : config().quality
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        quality === 'High' ? 1.75 : quality === 'Medium' ? 1.2 : 0.78,
        2400 / innerWidth,
      ),
    )
    renderer.setSize(innerWidth, innerHeight)
    rig.resize(innerWidth, innerHeight)
    sky.aspect.value = cam.aspect
    dust.material.uniforms.ratio.value = renderer.getPixelRatio()
  }
  resize()
  rig.start(config().reduced)
  window.addEventListener('resize', resize)
  const shock = new T.Mesh(
    new T.RingGeometry(0.987, 1, 128),
    new T.MeshBasicMaterial({
      color: '#ffb6a1',
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  )
  shock.rotation.x = -Math.PI / 2
  scene.add(shock)
  let pace = 1,
    light = 1,
    strength = 1
  let beats = 0,
    age = 2
  let last = 0,
    time = 0,
    frames = 0,
    stamp = 0
  const point = new T.Vector3(),
    inverse = new T.Quaternion()
  renderer.setAnimationLoop((ms) => {
    if (document.hidden) return
    const dt = Math.min(0.055, (ms - last) / 1000)
    last = ms
    const c = config()
    const mood = c.mood === 'Auto' ? (c.reactive && signal.mood) || 'Auto' : c.mood
    const theme = themes[mood as keyof typeof themes] ?? themes.Auto
    const mix = 1 - Math.exp(-dt * 0.78)
    const tint = dust.material.uniforms.tint.value
    sky.tint.value.lerp(theme[0], mix)
    tint.lerp(theme[1], mix)
    pace += (theme[2] - pace) * mix
    light += (theme[3] - light) * mix
    strength += (theme[4] - strength) * mix
    const motion = c.reduced ? 0 : c.motion * pace
    if (quality !== (c.quality === 'Auto' ? auto : c.quality)) resize()
    const intensity = c.reactive ? c.reaction * strength * (c.reduced ? 0.2 : 1) : 0
    const drive = signal.energy * intensity,
      bass = signal.bass * intensity
    time += dt * motion * (1 + 0.65 * drive)
    age += dt
    if (beats !== signal.beats) {
      beats = signal.beats
      if (age > 0.42) age = 0
    }
    shock.visible = c.effects && !c.reduced && age < 1 && intensity > 0
    shock.material.opacity = 0.42 * intensity * (1 - age) ** 2
    shock.scale.setScalar(1.9 + age * 12)
    const u = dust.material.uniforms
    sky.t.value = u.time.value = time
    u.hi.value = signal.high * intensity * 1.85 + signal.pulse * intensity * 0.4
    sky.power.value = c.sky === 'Void' ? 0.08 : c.sky === 'Stardust' ? 0.48 : 1 + drive * 0.38
    dust.rotation.y += dt * motion * (0.0035 + drive * 0.009 + signal.pulse * intensity * 0.018)
    dust.geometry.setDrawRange(
      0,
      Math.floor((quality === 'High' ? 9000 : quality === 'Medium' ? 5500 : 2500) * c.density),
    )
    const small = innerWidth < 720
    for (const [i, b] of objects.entries()) {
      const { radius, root, surface, ring, glow } = b
      b.angle +=
        (dt * motion * c.speed * (1 + drive * 1.6 + signal.pulse * intensity) * 0.085) /
        (1 + radius * 0.57)
      root.position.set(radius * Math.cos(b.angle), 0, radius * Math.sin(b.angle))
      surface.rotation.y += dt * motion * (0.09 + i * 0.014) * (i === 2 ? -1 : 1)
      const m = surface.material.uniforms
      m.t.value = time
      if (i) {
        m.lightDir.value.copy(root.position).negate().normalize()
        m.hue.value.copy(tint)
        m.light.value = c.light * light * (1 + drive * 0.32)
        m.energy.value = drive + signal.mid * intensity
        if (ring)
          ring.material.uniforms.drive.value = signal.mid * intensity + signal.pulse * intensity
        if (ring)
          ring.material.uniforms.sun.value
            .copy(m.lightDir.value)
            .applyQuaternion(inverse.copy(ring.quaternion).invert())
      }
      if (!i) {
        m.bass.value = bass
        surface.scale.setScalar(b.r * (1 + 0.105 * bass))
        glow.scale.setScalar(b.r * 6.4 * (1 + 0.15 * bass))
      }
      glow.material.uniforms.t.value = time
      glow.material.uniforms.gain.value =
        c.glow * (i ? 0.55 + drive : 0.98 + 0.04 * Math.sin(time * 2.3) + bass * 0.45)
      b.path.visible = c.effects
    }
    if (journey.active)
      journey.update(dt, objects, c.camera * motion, drive, signal.pulse * intensity)
    else rig.update(dt, time, objects, motion * c.camera, c.reduced)
    sky.offset.value.set(0.028 * Math.sin(cam.rotation.y), 0.028 * Math.cos(cam.rotation.x + 1.7))
    const boxes: number[][] = []
    const disks = objects.map((b) => {
      const p = point.copy(b.root.position).project(cam)
      return [
        ((p.x + 1) * innerWidth) / 2,
        ((1 - p.y) * innerHeight) / 2,
        (innerHeight * 0.5 * cam.projectionMatrix.elements[5] * b.r) /
          cam.position.distanceTo(b.root.position),
      ]
    })
    for (const [i, b] of objects.entries()) {
      const p = point.copy(b.root.position).project(cam)
      const scale =
        (innerHeight * 0.5 * cam.projectionMatrix.elements[5] * b.r) /
        cam.position.distanceTo(b.root.position)
      const x = (p.x + 1) * innerWidth * 0.5,
        y = (1 - p.y) * innerHeight * 0.5 - scale - (small ? 24 : 32)
      b.face.hidden = !classic || p.z > 1 || p.z < 0 || scale < 11
      if (!b.face.hidden) {
        b.face.style.fontSize = Math.min(95, scale * 0.67) + 'px'
        b.face.style.transform =
          'translate(' +
          x +
          'px,' +
          (1 - p.y) * innerHeight * 0.5 +
          'px) translate(-50%,-50%) scale(' +
          (1 + signal.pulse * intensity * 0.18) +
          ')'
      }
      const show =
        !hidden &&
        !journey.active &&
        c.labels &&
        p.z < 1 &&
        p.z > 0 &&
        x > 38 &&
        x < innerWidth - 38 &&
        y > (small ? 116 : 80) &&
        y < innerHeight - (small ? 192 : 145) &&
        (rig.follow < 0 || i === rig.follow) &&
        !disks.some(([a, b, r], j) => i !== j && Math.hypot(a - x, b - y) < r + 12) &&
        !boxes.some(([a, b]) => Math.abs(a - x) < (small ? 53 : 76) && Math.abs(b - y) < 36)
      b.label.hidden = !show
      if (show) {
        b.label.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)'
        boxes.push([x, y])
      }
    }
    renderer.render(scene, cam)
    frames++
    if (ms - stamp > 1500) {
      const fps = Math.round((frames * 1000) / (ms - stamp))
      Object.assign(performanceInfo, {
        fps,
        quality,
        calls: renderer.info.render.calls,
        ...renderer.info.memory,
      })
      if (c.quality === 'Auto' && fps < 38 && ms - stamp < 2000) {
        if (++lowFrames >= 2) {
          auto = auto === 'High' ? 'Medium' : 'Low'
          lowFrames = 0
        }
      } else lowFrames = 0
      frames = 0
      stamp = ms
    }
  })
  return {
    select: (i: number) => rig.select(i),
    journey,
    classic: (v: boolean) => {
      classic = v
    },
    hide: (v: boolean) => {
      hidden = v
    },
    dispose() {
      renderer.setAnimationLoop(null)
      window.removeEventListener('resize', resize)
      rig.controls.dispose()
      scene.traverse((obj) => {
        if (
          obj instanceof T.Mesh ||
          obj instanceof T.Sprite ||
          obj instanceof T.Points ||
          obj instanceof T.Line
        ) {
          obj.geometry.dispose()
          const m = obj.material
          m.map?.dispose()
          m.uniforms?.map?.value.dispose()
          m.dispose()
        }
      })
      renderer.dispose()
      host.replaceChildren()
    },
  }
}

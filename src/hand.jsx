import React, { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { skins } from './data'

// Each finger has its own local frame. Y points toward the tip and Z toward the back of the hand.
const fingers = [
  [1.73, -1.96, 0.89, 0.86, 0.5, -0.39, -0.51],
  [1.36, -0.03, 0.169, 1, 0.46, 0, 0.05],
  [0.46, 0.14, 0.064, 1.08, 0.48, 0.06, 0],
  [-0.46, 0.04, -0.093, 1.01, 0.44, 0, -0.04],
  [-1.32, -0.29, -0.206, 0.82, 0.388, -0.14, -0.12],
].map(([x, y, a, l, r, z, twist], i) => ({
  x,
  y,
  a,
  l,
  r,
  z,
  twist,
  c: Math.cos(a),
  s: Math.sin(a),
  length: (i ? 3.92 : 3.34) * l,
}))
function center(f, v) {
  return f.z + 0.1 * Math.sin(v * 1.1) - 0.042 * v
}
const blend = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0)
  return Math.min(a, b) - (h * h * 0.25) / k
}
const sq = (x) => x * x
const gauss = (x) => Math.exp(-x * x)
function field(x, y, z, shade) {
  let d = 10,
    tone = 1
  if (y < 1.4) {
    const v = Math.min(0, Math.max(-3.64, y))
    const w = 1.83 - 0.49 * gauss((v + 4) / 1.44)
    const u = x / w,
      h = 0.576 + 0.17 * gauss((v + 2.55) / 1.5)
    const palm = Math.sqrt(sq(u) + sq((y - v) / 0.82) + sq((z + 0.13) / h)) - 1
    const wrist = Math.sqrt(sq((x + 0.05) / 1.29) + sq(Math.max(y + 3.9, 0)) + sq((z + 0.18) / 0.78)) - 1
    d = blend(palm * 0.78, wrist * 0.8, 0.24)
    if (z > 0.05) d -= 0.032 * Math.cos((x + 0.45) * 6.92) * gauss((y + 1.4) / 1.6)
  }
  for (let i = 0; i < 5; i++) {
    const f = fingers[i],
      dx = x - f.x,
      dy = y - f.y
    const u = dx * f.c - dy * f.s
    if (Math.abs(u) > 0.97) continue
    const v = dx * f.s + dy * f.c
    if (v < -1.6 || v > f.length + 0.55) continue
    const t = Math.max(-0.55, Math.min(f.length - 0.39, v)),
      q = t / f.length
    const b = z - center(f, t)
    const joint = gauss((q - 0.47) * 12) + 0.65 * gauss((q - 0.73) * 17)
    const radius = f.r * (1 - 0.218 * q + 0.023 * joint + 0.019 * Math.cos(q * 13))
    let a = Math.sqrt(sq(u) + sq((v - t) * 0.94) + sq(b * 1.05)) - radius
    if (b > 0) {
      const lines =
        gauss((q - 0.47) * 24) * (1 + Math.cos(q * 295 + u * u * 12)) +
        0.66 * gauss((q - 0.73) * 35) * (1 + Math.cos(q * 300 + u * 2))
      a += 0.008 * lines - 0.045 * joint
      if (shade && a < 0.065)
        tone = Math.min(tone, 1 - 0.1 * joint - 0.07 * lines - 0.11 * gauss((q - 0.82) * 9))
    }
    d = blend(d, a, i === 0 ? 0.37 : v < 0.33 ? 0.24 : 0.042)
  }
  return shade ? tone : d
}
// Surface nets join the knuckles, palm and wrist into one smooth skin.
function sculpt() {
  const step = 0.065,
    nx = 127,
    ny = 172,
    nz = 45,
    n = nx * ny * nz,
    stride = nx * ny
  const dist = new Float32Array(n),
    ids = new Int32Array(n).fill(-1)
  const pos = [],
    faces = [],
    color = []
  const X = (x) => x * step - 3.1,
    Y = (y) => y * step - 6.1,
    Z = (z) => z * step - 1.6
  for (let z = 0, i = 0; z < nz; z++)
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) dist[i] = field(X(x), Y(y), Z(z))
  const offsets = [0, 1, nx, nx + 1, stride, stride + 1, stride + nx, stride + nx + 1]
  const axes = [1, nx, stride]
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const k = x + nx * y + stride * z
        if (Math.abs(dist[k]) > 0.21) continue
        let px = 0,
          py = 0,
          pz = 0,
          count = 0
        for (let j = 0; j < 8; j++) {
          const h = k + offsets[j],
            a = dist[h]
          for (let axis = 0; axis < 3; axis++) {
            if (j & (1 << axis)) continue
            const b = dist[h + axes[axis]]
            if (a < 0 === b < 0) continue
            const t = a / (a - b)
            px += (j & 1) + (axis === 0 ? t : 0)
            py += ((j >> 1) & 1) + (axis === 1 ? t : 0)
            pz += (j >> 2) + (axis === 2 ? t : 0)
            count++
          }
        }
        if (!count) continue
        px = X(x + px / count)
        py = Y(y + py / count)
        pz = Z(z + pz / count)
        const a = (ids[k] = pos.length / 3),
          shade = field(px, py, pz, true)
        color.push((0.8 + 0.2 * shade) * 0.77, shade * 0.65, (shade * 0.96 + 0.04) * 0.64)
        pos.push(px, py, pz)
        for (let i = 0; i < 3; i++) {
          if (dist[k] < 0 === dist[k + axes[i]] < 0) continue
          const u = axes[(i + 1) % 3],
            v = axes[(i + 2) % 3],
            b = ids[k - u],
            c = ids[k - u - v],
            d = ids[k - v]
          if (b < 0 || c < 0 || d < 0) continue
          if (dist[k] < 0) faces.push(a, b, c, a, c, d)
          else faces.push(a, d, c, a, c, b)
        }
      }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}
let sculpture
function nailGeo(f, shape, size) {
  const g = new T.BufferGeometry(),
    pts = [],
    uv = [],
    faces = []
  const length = [0.95, 1.25, 1.56][size] * (f.r / 0.46),
    w = f.r * 0.665
  for (let j = 0; j <= 50; j++) {
    const t = j / 50,
      curve = Math.max(0, (t - 0.25) / 0.75)
    const end = [
      (1 - curve ** 1.8) ** 0.64,
      1 - 0.07 * curve,
      Math.sqrt(1 - curve ** 4.6),
      1 - 0.36 * curve,
      1 - curve ** 1.46,
    ][shape]
    const width = Math.max(0.006, Math.min(1, Math.sqrt(1 - sq(Math.max(0, 1 - t / 0.24)))) * end)
    for (let k = 0; k <= 24; k++) {
      const u = k / 12 - 1,
        x = u * w * width,
        y = t * length
      const z =
        0.018 + 0.044 * Math.sin(t * 2.7) - 0.14 * sq(x / w) - 0.07 * t * t - 0.017 * Math.pow(1 - t, 6)
      pts.push(x, y, z)
      uv.push(k / 24, t)
      const a = j * 25 + k
      if (k && j) faces.push(a - 26, a - 25, a, a - 26, a, a - 1)
    }
  }
  g.setIndex(faces)
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
function polish(hex, finish) {
  const el = document.createElement('canvas')
  el.width = 256
  el.height = 512
  const g = el.getContext('2d')
  g.fillStyle = hex
  g.fillRect(0, 0, 256, 512)
  if (finish === 2) {
    g.fillStyle = '#fffaf1'
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(256, 0)
    g.lineTo(256, 213)
    g.quadraticCurveTo(128, 22, 0, 213)
    g.fill()
  }
  if (finish === 5)
    for (let i = 0; i < 2100; i++) {
      g.fillStyle = i % 2 ? '#ffebc5' : '#ffffffae'
      g.fillRect(Math.random() * 256, Math.random() * 512, Math.random() * 4, Math.random() * 5)
    }
  const tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  return new T.MeshPhysicalMaterial({
    map: tex,
    side: T.DoubleSide,
    roughness: finish === 1 ? 0.79 : finish === 4 ? 0.15 : 0.235,
    clearcoat: finish === 1 ? 0 : 1,
    clearcoatRoughness: 0.065,
    metalness: finish === 4 ? 0.95 : finish === 3 ? 0.34 : 0.045,
    iridescence: finish === 3 ? 1 : 0,
    sheen: finish === 3 ? 1 : 0,
    sheenColor: 0xffe6ec,
  })
}
function dispose(obj) {
  obj.traverse((o) => {
    if (o.geometry && o.geometry !== sculpture) o.geometry.dispose()
    if (o.material) {
      o.material.map?.dispose()
      o.material.dispose()
    }
  })
}
function build(scene, state) {
  const skin = new T.MeshStandardMaterial({
    color: skins[state.skin],
    roughness: 0.58,
    vertexColors: true,
    side: T.DoubleSide,
  })
  skin.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 surfacePoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n surfacePoint=position;',
      )
    shader.fragmentShader =
      'varying vec3 surfacePoint;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 float pore=fract(sin(dot(floor(surfacePoint*115.),vec3(3.127,78.233,37.719)))*43758.54);
 diffuseColor.rgb*=0.942+0.116*pore;`,
      )
  }
  const group = new T.Group()
  sculpture ??= sculpt()
  const hand = new T.Mesh(sculpture, skin)
  group.add(hand)
  fingers.forEach((f, i) => {
    const frame = new T.Group()
    frame.position.set(f.x, f.y, f.z)
    frame.rotation.z = -f.a
    group.add(frame)
    const y = f.length - (0.83 * f.r) / 0.46
    const nail = new T.Mesh(nailGeo(f, state.shape, state.size), polish(state.c[i], state.finish))
    nail.position.set(Math.sin(f.twist) * f.r * 0.73, y, center(f, y) - f.z + f.r * 0.826 * Math.cos(f.twist))
    nail.rotation.y = f.twist
    nail.rotation.x = -0.096
    frame.add(nail)
    if (state.ring && (i === 1 || i === 3)) {
      const metal = new T.MeshStandardMaterial({
        color: state.ring === 1 ? 0xe7ac4e : 0xe9ebf2,
        metalness: 1,
        roughness: 0.17,
      })
      const band = (v, w) => {
        const ring = new T.Mesh(new T.TorusGeometry(f.r * 1.02, w, 14, 72), metal)
        ring.rotation.x = Math.PI / 2
        ring.position.set(0, v, center(f, v) - f.z)
        frame.add(ring)
      }
      band(0.82, 0.042)
      if (i === 3) {
        band(0.97, 0.026)
        band(0.67, 0.025)
        for (let j = -6; j <= 6; j++) {
          const gem = new T.Mesh(
            new T.OctahedronGeometry(0.055),
            new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.45 }),
          )
          gem.position.set(0.475 * Math.sin(j / 5), 0.82, 0.475 * Math.cos(j / 5) + 0.043)
          frame.add(gem)
        }
      }
    }
  })
  scene.add(group)
  return group
}
export default function Hand({ look, zoom, reset, canvas, t }) {
  const ref = useRef(),
    view = useRef(),
    [fallback, F] = useState(false)
  useEffect(() => {
    let renderer
    try {
      renderer = new T.WebGLRenderer({
        canvas: ref.current,
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      })
    } catch {
      F(true)
      return
    }
    const scene = new T.Scene(),
      cam = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 80)
    cam.position.z = 20
    const env = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment(),
      texture = env.fromScene(room, 0.023)
    scene.environment = texture.texture
    scene.environmentIntensity = 0.62
    const light = new T.DirectionalLight(0xfff9f2, 1.2)
    light.position.set(-5, 7, 6)
    scene.add(light)
    const rim = new T.DirectionalLight(0xffedd7, 1.4)
    rim.position.set(4, 2, -3)
    scene.add(rim)
    const pivot = new T.Group()
    scene.add(pivot)
    const v = (view.current = { x: -0.22, y: 0.29, zoom: 1, pivot })
    const el = (canvas.current = ref.current)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    function draw() {
      const w = el.clientWidth,
        h = el.clientHeight
      if (!w || !h) return
      const size = Math.max(4.56, (3.98 * h) / w) / (v.zoom * (1 + Math.max(0, 0.84 - v.scroll) * 0.41))
      cam.position.y = Math.max(0, (v.zoom - 1) * 2.6)
      cam.left = (-size * w) / h
      cam.right = (size * w) / h
      cam.top = size
      cam.bottom = -size
      cam.updateProjectionMatrix()
      pivot.rotation.set(v.x, v.y + (v.scroll - 0.9) * 1.47, -0.63 + v.scroll * 0.55, 'ZXY')
      renderer.render(scene, cam)
    }
    function scroll() {
      const r = el.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight) return
      v.scroll = matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 0.9
        : Math.max(0, Math.min(1, 1 - r.top / innerHeight))
      draw()
    }
    v.scroll = 0.9
    v.draw = draw
    const obs = new ResizeObserver(() => {
      renderer.setSize(el.clientWidth, el.clientHeight, false)
      scroll()
    })
    obs.observe(el)
    window.addEventListener('scroll', scroll, { passive: true })
    let drag
    el.onpointerdown = (e) => {
      drag = [e.clientX, e.clientY, v.x, v.y]
      el.setPointerCapture(e.pointerId)
    }
    el.onpointermove = (e) => {
      if (drag) {
        v.y = drag[3] + (e.clientX - drag[0]) * 0.012
        v.x = Math.max(-0.9, Math.min(0.9, drag[2] + (e.clientY - drag[1]) * 0.007))
        draw()
      }
    }
    el.onlostpointercapture = () => (drag = null)
    el.onkeydown = (e) => {
      if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
        v.y += e.key === 'ArrowRight' ? 0.2 : -0.2
        draw()
      }
    }
    return () => {
      obs.disconnect()
      window.removeEventListener('scroll', scroll)
      dispose(scene)
      room.dispose()
      texture.dispose()
      env.dispose()
      renderer.dispose()
      view.current = null
    }
  }, [])
  useEffect(() => {
    const v = view.current
    if (!v) return
    if (v.hand) {
      dispose(v.hand)
      v.pivot.remove(v.hand)
    }
    v.hand = build(v.pivot, look)
    v.hand.position.set(-0.48, -1.12, 0)
    v.draw()
  }, [look])
  useEffect(() => {
    const v = view.current
    if (v) {
      v.zoom = zoom
      v.draw()
    }
  }, [zoom])
  useEffect(() => {
    const v = view.current
    if (v) {
      v.x = -0.22
      v.y = 0.29
      v.draw()
    }
  }, [reset])
  if (fallback) return <Flat {...{ look, canvas, t, zoom }} />
  return <canvas tabIndex="0" aria-label="3D" ref={ref} />
}
function Flat({ look, canvas, t, zoom }) {
  useEffect(() => {
    const g = canvas.current.getContext('2d')
    g.clearRect(0, 0, 800, 900)
    g.save()
    g.translate(400, 450)
    g.scale(zoom, zoom)
    g.translate(-400, -450)
    for (let i = 0; i < 5; i++) {
      g.save()
      g.translate(116 + 142 * i, 390 + Math.abs(i - 2) * 56)
      g.scale(1, [0.78, 1, 1.2][look.size])
      const w = [0, 55, 14, 34, 0][look.shape],
        h = look.shape === 4 ? -190 : -125
      g.beginPath()
      g.moveTo(-60, 45)
      g.quadraticCurveTo(-62, h * 0.67, -w, h)
      g.lineTo(w, h)
      g.quadraticCurveTo(62, h * 0.67, 60, 45)
      g.bezierCurveTo(60, 125, -60, 125, -60, 45)
      const grad = g.createLinearGradient(-60, 0, 60, 0)
      grad.addColorStop(0, look.c[i])
      grad.addColorStop(0.24, look.finish === 1 ? look.c[i] : '#fff7ed')
      grad.addColorStop(0.37, look.c[i])
      grad.addColorStop(1, look.c[i])
      g.fillStyle = grad
      g.fill()
      g.restore()
    }
    g.restore()
  }, [look, zoom])
  return (
    <>
      <canvas width="800" height="900" ref={canvas} />
      <p className="flat">
        {t(
          'Aperçu 2D · WebGL indisponible|Prévia 2D · WebGL indisponível|2D preview · WebGL unavailable|Vista 2D · WebGL no disponible',
        )}
      </p>
    </>
  )
}

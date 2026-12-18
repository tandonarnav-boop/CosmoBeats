import * as T from 'three'
import { solar, halo } from './sky'

export const bodies = [
  [
    'Sun',
    1.86,
    0,
    0,
    '#ff7621',
    'A star powered by hydrogen fusion. Its light takes about eight minutes to reach Earth.',
    'The conductor',
  ],
  [
    'Mercury',
    0.36,
    -3.32,
    1.94,
    '#edcfbc',
    'The smallest planet completes a trip around the Sun in just 88 Earth days.',
    'The sprinter',
  ],
  [
    'Venus',
    0.64,
    -3.17,
    -6.8,
    '#ffa453',
    'Sulfuric acid clouds hide a rocky world with a slow, backward spin.',
    'The dreamer',
  ],
  [
    'Earth',
    0.84,
    5.36,
    4.07,
    '#429cff',
    'Liquid oceans cover most of this world. A thin atmosphere scatters sunlight into blue skies.',
    'The listener',
  ],
  [
    'Mars',
    0.54,
    -8.48,
    -3.74,
    '#ff6336',
    'Iron oxides give this cold desert its rusty glow. Mars has two small moons.',
    'The drummer',
  ],
  [
    'Jupiter',
    1.8,
    8.63,
    -6.2,
    '#ffca95',
    'The largest planet has a storm called the Great Red Spot, wider than Earth.',
    'The giant',
  ],
  [
    'Saturn',
    1.34,
    10.38,
    4.78,
    '#ffce90',
    'Countless pieces of water ice travel in thin rings around this gas giant.',
    'The dancer',
  ],
  [
    'Uranus',
    0.85,
    -4.1,
    8.05,
    '#6dfaff',
    'This ice giant rolls around the Sun tilted nearly onto its side.',
    'The wanderer',
  ],
  [
    'Neptune',
    0.86,
    17.1,
    -9.64,
    '#538aff',
    'Powerful winds sweep methane clouds across the most distant planet.',
    'The poet',
  ],
] as const
export type Body = (typeof bodies)[number]

function rings(radius: number, ice: boolean) {
  const material = new T.ShaderMaterial({
    uniforms: { drive: { value: 0 }, sun: { value: new T.Vector3() }, ice: { value: ice ? 1 : 0 } },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p; uniform float drive,ice; uniform vec3 sun;
 void main(){
 float r=length(p);
 float stripe=sin(r*99.)*.06+sin(r*46.)*.08+sin(r*215.)*.09*(1.-smoothstep(.005,.02,fwidth(r)));
 float a=.18+.48*smoothstep(1.32,1.55,r)+stripe;
 if(r>1.9 && r<1.99)a*=.12;
 if(r>1.99)a*=.63;
 if(r>2.25)a*=.23;
 if(ice>.5)a=(.11+.06*sin(r*92.))*step(1.5,r);
 float shadow=1.-.82*step(0.,dot(-p,sun))*(1.-smoothstep(.94,1.05,length(cross(p,sun))));
 vec3 col=mix(vec3(1.,.85,.68),vec3(.45,.87,1.),ice);
 gl_FragColor=vec4(col*(.92+stripe+drive*.22)*shadow,a+drive*.08);
 }`,
  })
  const mesh = new T.Mesh(new T.RingGeometry(1.21, ice ? 1.85 : 2.36, 192), material)
  mesh.scale.setScalar(radius)
  mesh.rotation.set(ice ? 0.24 : -1.18, ice ? 1.26 : 0.34, 0, 'YXZ')
  if (!ice) {
    mesh.rotation.set(1.24, 0.06, 0.31, 'ZXY')
  }
  return mesh
}

export function makeBody(data: Body, scene: T.Scene, loader: T.TextureLoader) {
  const [name, r, x, z, color] = data
  const isSun = name === 'Sun',
    ice = name === 'Uranus'
  const root = new T.Group(),
    map = loader.load('./' + name.toLowerCase() + '.jpg')
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 4
  const surface = isSun
    ? solar(map)
    : new T.Mesh(
        new T.SphereGeometry(1, 80, 56),
        new T.ShaderMaterial({
          uniforms: {
            map: { value: map },
            lightDir: { value: new T.Vector3() },
            rim: { value: new T.Color(color) },
            light: { value: 1 },
            energy: { value: 0 },
            hue: { value: new T.Vector3(1, 1, 1) },
            t: { value: 0 },
          },
          vertexShader: `varying vec3 N,V; varying vec2 v;
 void main(){v=uv;N=mat3(modelMatrix)*normal;vec4 p=modelMatrix*vec4(position,1.);V=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
          fragmentShader: `varying vec3 N,V; varying vec2 v;
 uniform sampler2D map;uniform vec3 lightDir,rim,hue;uniform float light,energy,t;
 void main(){
 vec3 n=normalize(N),eye=normalize(V);
 float d=dot(n,lightDir);
 float fres=1.-max(0.,dot(n,eye));
 vec3 albedo=texture2D(map,v).rgb;
 float diff=pow(max(0.,d+.21),.65);
 float key=pow(max(0.,dot(n,normalize(vec3(-.5,.8,.35)))),2.);
 vec3 color=albedo*(vec3(.1,.11,.18)+key*.35+diff*light*vec3(1.17,1.06,.99));
 color+=pow(fres,3.8)*(.23+.74*max(d,0.)+.22*key)*sqrt(rim)*(.9+energy+.08*sin(t*1.5+v.y*13.));
 color+=vec3(.11,.09,.19)*pow(fres,2.)*(1.-diff);
 gl_FragColor=vec4(color*mix(vec3(1.),hue,.31),1.);
 }`,
        }),
      )
  surface.scale.setScalar(r)
  surface.rotation.order = 'ZXY'
  surface.rotation.z = ice ? 1.43 : name === 'Saturn' ? 0.31 : name === 'Earth' ? -0.36 : -0.1
  surface.rotation.y = name === 'Earth' ? 1.55 : 0
  const ring = name === 'Saturn' || ice ? rings(r, ice) : null
  const glow = halo(color, isSun)
  glow.scale.setScalar(r * (isSun ? 6.4 : 3.3))
  root.add(surface, glow)
  if (ring) root.add(ring)
  scene.add(root)
  const radius = Math.hypot(x, z),
    angle = Math.atan2(z, x)
  const path = new T.LineLoop(
    new T.BufferGeometry().setFromPoints(
      Array.from(
        { length: 360 },
        (_, i) =>
          new T.Vector3(
            radius * Math.cos((i * Math.PI) / 180),
            0,
            radius * Math.sin((i * Math.PI) / 180),
          ),
      ),
    ),
    new T.LineBasicMaterial({
      color: 0xc6c5ff,
      transparent: true,
      opacity: 0.21,
      depthWrite: false,
    }),
  )
  if (!isSun) scene.add(path)
  const label = document.createElement('button')
  label.textContent = name
  label.className = 'planet'
  label.setAttribute('aria-label', 'Visit ' + name)
  root.position.set(x, 0, z)
  return { name, r, root, angle, radius, surface, glow, ring, path, label }
}

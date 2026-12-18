import * as T from 'three'
export function stars(scene: T.Scene) {
  const geometry = new T.BufferGeometry(),
    points = [],
    sizes = []
  for (let i = 0; i < 18000; i++) {
    const p = new T.Vector3().randomDirection().multiplyScalar(36 + Math.random() * 102)
    if (i % 6 === 0) p.multiplyScalar(0.21)
    points.push(...p.toArray())
    sizes.push(Math.random())
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('size', new T.Float32BufferAttribute(sizes, 1))
  const dust = new T.Points(
    geometry,
    new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        hi: { value: 0 },
        ratio: { value: 1 },
        tint: { value: new T.Vector3(1, 1, 1) },
      },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `attribute float size;uniform float time,hi,ratio;varying float a,h;
 void main(){vec3 p=position;float phase=size*900.+time*(.4+size);p.y+=.23*sin(phase);
 vec4 pos=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*pos;
 a=(.5+.4*sin(phase))*(.7+size*.45+hi);h=size;
 gl_PointSize=ratio*(1.25+pow(size,11.)*6.+hi*2.)*min(1.6,75./max(1.,-pos.z));}`,
      fragmentShader: `varying float a,h;uniform vec3 tint;void main(){
 vec2 p=abs(gl_PointCoord-.5)*2.;float d=length(p);
 float glow=exp(-d*d*7.)+.6*exp(-d*4.)+max(0.,1.-d)*exp(-min(p.x,p.y)*19.);
 gl_FragColor=vec4(mix(vec3(.63,.78,1.),vec3(1.,.89,.83),fract(h*27.))*tint,glow*a);}`,
    }),
  )
  scene.add(dust)
  return dust
}

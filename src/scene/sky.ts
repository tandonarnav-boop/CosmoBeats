import * as T from 'three'

export function space(scene: T.Scene, texture: T.Texture) {
  const uniforms = {
    map: { value: texture },
    t: { value: 0 },
    aspect: { value: 1 },
    offset: { value: new T.Vector2() },
    tint: { value: new T.Vector3(1, 1, 1) },
    power: { value: 1 },
  }
  const bg = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `varying vec2 v;uniform sampler2D map; uniform float t,aspect,power; uniform vec2 offset;uniform vec3 tint;
 void main(){
 vec2 uv=(v-.5)*.91*min(vec2(1.),vec2(aspect/1.66,1.66/aspect))+.5+offset;
 uv+=.006*vec2(sin(t*.17+uv.y*11.),cos(uv.x*14.+t*.12));
 vec3 clouds=texture2D(map,uv).rgb;
 vec3 gas=texture2D(map,uv*.76+.12+vec2(.021*sin(t*.08),.016*cos(t*.13))).rgb;
 vec3 color=vec3(.009,.011,.027)+(clouds*.83+gas*.28)*power*tint;
 gl_FragColor=vec4(color*(1.-.85*dot(v-.5,v-.5)),1.);
 }`,
    }),
  )
  bg.frustumCulled = false
  bg.renderOrder = -5
  scene.add(bg)
  return uniforms
}
export function solar(tex: T.Texture) {
  return new T.Mesh(
    new T.SphereGeometry(1, 80, 64),
    new T.ShaderMaterial({
      uniforms: { map: { value: tex }, t: { value: 0 }, bass: { value: 0 } },
      vertexShader: `varying vec2 v; varying vec3 norm,eye;void main(){
 v=uv;norm=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 v;varying vec3 norm,eye;uniform sampler2D map;uniform float t,bass;
 void main(){
 float z=max(0.,dot(normalize(norm),normalize(eye)));
 float a=texture2D(map,v+vec2(.002*sin(t*.65+v.y*45.),0.)).r;
 float b=texture2D(map,v*2.+vec2(.006*t,a*.015)).r;
 float h=a*.85+b*.6+z*.24+bass*.26;
 vec3 c=mix(vec3(.98,.16,.012),vec3(1.,.74,.16),smoothstep(.32,1.13,h));
 c+=vec3(.15,.27,.56)*smoothstep(.94,1.46,h)+vec3(.15,.38,.16)*pow(1.-z,3.);
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  )
}
export function halo(color: string, solar = false) {
  // Expand a quad in view space, so the coronal filaments remain camera-facing.
  return new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: {
        t: { value: 0 },
        gain: { value: 1 },
        tint: { value: new T.Color(color) },
        star: { value: solar ? 1 : 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v;
 void main(){
 v=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
 p.xy+=position.xy*length(modelMatrix[0].xyz);
 gl_Position=projectionMatrix*p;
 }`,
      fragmentShader: `varying vec2 v;uniform float t,gain,star;uniform vec3 tint;
 void main(){
 float r=length(v);
 if(r>.5)discard;
 float x=max(0.,r*(star>.5?6.4:3.3)-1.);
 float a=atan(v.y,v.x);
 float turbulence=sin(41.*a+sin(a*17.+t)*3.+t)+sin(a*73.-t*1.4+x*11.)*.61+sin(a*157.+t*2.)*.48;
 float rays=exp(-x*7.)*(.41+.16*turbulence)+exp(-x*2.15)*(.37+.06*turbulence)+.22*exp(-x*25.);
 vec3 flare=vec3(1.,.39,.065)*rays+vec3(.6,.36,.12)*exp(-x*30.);
 vec3 air=sqrt(tint)*(.44*exp(-x*14.)+.12*exp(-x*5.));
 gl_FragColor=vec4(mix(air,flare,star)*gain*(1.-smoothstep(.37,.5,r)),1.);
 }`,
    }),
  )
}

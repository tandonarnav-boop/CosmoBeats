import * as T from 'three'
import {solar,space,halo} from './sky'
export function universe(host:HTMLDivElement){
 const renderer=new T.WebGLRenderer({antialias:true})
 const canvas=renderer.domElement
 host.append(canvas)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(43,1,.1,500)
 const loader=new T.TextureLoader()
 const sky=space(scene,loader.load('./sky.jpg')),sun=solar(loader.load('./sun.jpg'))
 const flare=halo('#ff7926',true)
 scene.add(sun,flare)
 cam.position.set(2,1,11)
 function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
 renderer.setSize(innerWidth,innerHeight)
 cam.aspect=sky.aspect.value=innerWidth/innerHeight
 cam.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize)
 renderer.setAnimationLoop(ms=>{
 const t=ms*.001
 sky.t.value=sun.material.uniforms.t.value=t
 sun.rotation.y=t*.12;flare.material.opacity=.93+.07*Math.sin(t*2)
 renderer.render(scene,cam)
 })
 return ()=>{renderer.setAnimationLoop(null);window.removeEventListener('resize',resize);renderer.dispose();canvas.remove()}
}

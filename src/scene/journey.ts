import {Vector3,MathUtils} from 'three'
import type {CameraRig} from './camera'
import type {Group} from 'three'

const order=[3,6,5,4,0,8,7,2,1]
type Subject={root:Group;r:number}
export class Journey{
 phase=0
 active=false
 paused=false
 private start=new Vector3()
 private aim=new Vector3()
 constructor(private rig:CameraRig){}
 begin(){
 this.active=true;this.paused=false;this.phase=0
 this.start.copy(this.rig.camera.position)
 this.aim.copy(this.rig.controls.target)
 this.rig.follow=-1;this.rig.flying=false
 }
 update(dt:number,bodies:Subject[],speed:number,drive:number,pulse:number){
 const {camera,controls}=this.rig
 if(this.paused)return
 const index=Math.floor(this.phase/10)%order.length,local=this.phase%10
 const current=order[index],body=bodies[current],center=body.root.position
 const view=center.clone().negate().normalize()
 const azimuth=Math.atan2(view.x,view.z)+.66+local*.117
 const dist=body.r*(current===6?8.7:5.9)*Math.max(1,1/camera.aspect)*(1+.22*Math.cos(local*.59)-.035*drive)
 const end=new Vector3(Math.sin(azimuth),.32+.16*Math.cos(local*.8),Math.cos(azimuth)).multiplyScalar(dist).add(center)
 const blend=MathUtils.smootherstep(local,0,4.8)
 camera.position.lerpVectors(this.start,end,blend)
 // Rise above the orbital plane in transit to avoid flying through intervening planets.
 camera.position.y+=Math.sin(blend*Math.PI)*5
 controls.target.lerpVectors(this.aim,center,blend)
 controls.minDistance=.2
 controls.update(dt);camera.updateMatrixWorld()
 this.phase+=dt*speed*(1+.22*drive+.23*pulse)
 if(this.phase%10<local){
 this.start.copy(camera.position)
 this.aim.copy(controls.target)
 }
 }
}

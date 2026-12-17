// Offline texture baker. Uses the macOS image converter only at authoring time.
import {writeFileSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {deflateSync,crc32} from 'node:zlib'
let seed=4928
const random=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
const table=Float32Array.from({length:65536},random)
const {floor,abs,pow,sin,cos,exp,sqrt,PI}=Math
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>x*x*(3-2*x)
function n(x,y){
 const a=floor(x),b=floor(y),i=a+b*389,u=smooth(x-a),v=smooth(y-b)
 return (table[i&65535]*(1-u)+table[i+1&65535]*u)*(1-v)+(table[i+389&65535]*(1-u)+table[i+390&65535]*u)*v
}
function f(x,y,count=7,r=.54){
 let sum=0,a=.5
 for(let k=0;k<count;k++){
 sum+=a*(n(x,y)-.5);let t=1.76*x+1.01*y+37;y=1.76*y-1.01*x+17;x=t;a*=r
 }
 return sum
}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*clamp(t))
const scale=(a,t)=>a.map(v=>v*t)
const word=x=>{let b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
function chunk(tag,d){let t=Buffer.concat([Buffer.from(tag),d]);return Buffer.concat([word(d.length),t,word(crc32(t))])}
function bake(name,w,h,fn,stars=0){
 const data=Buffer.alloc((w*3+1)*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let c=fn(x/w,y/h,x,y)
 for(let k=0;k<3;k++)data[y*(w*3+1)+x*3+1+k]=255*clamp(c[k]/255)
 }
 for(let i=0;i<stars;i++){
 let x=random()*w|0,y=random()*h|0,j=y*(w*3+1)+x*3+1
 let bright=pow(random(),6)*125+10+data[j+2]*random()*.45
 for(let k=0;k<3;k++)data[j+k]=Math.min(255,data[j+k]+bright)
 }
 const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([word(w),word(h),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))])
 writeFileSync('.local/'+name+'.png',png)
 execFileSync('sips',['-s','format','jpeg','-s','formatOptions','93','.local/'+name+'.png','--out','public/'+name+'.jpg'])
}
function cloud(u,v){
 const x=u*6+8,y=v*4+5
 const a=f(x,y,6),b=f(x+21,y-a*1.6),c=f(x*3+b*2,y*3+a*2,8,.62)
 const d=v-.87+.78*u+.08*sin(u*9)+.13*a+.05*b
 const dust=f(x*9+c*2,y*9+b*3,6,.67)
 const density=(.4+.85*a+.62*b+.58*c+.42*dust)
 const lane=exp(-d*d*24), core=exp(-d*d*230)
 const light=pow(Math.max(0,density),2)*(.14+1.15*lane+1.55*core)*(.8+random()*.35)
 let hue=mix([43,79,209],[159,66,203],.48+1.8*b+.44*sin(u*14+1)+d)
 hue=mix(hue,[248,157,206],core*(.35+c)+light*.25)
 const shadow=.35+.65*smooth(clamp((.14+c+.6*dust)*4))
 return hue.map((h,i)=>[3,4,14][i]+(h*light*shadow+[12,9,32][i]*lane)+[5,5,12][i]*random()*.45)
}
if(!process.argv[2]||process.argv[2]==='sky'){
 bake('sky',2560,1536,cloud,89000)
 bake('drift',320,320,(u,v)=>{
 let x=u-.5,y=v-.5,d=sqrt(x*x+y*y),t=Math.atan2(y,x)+d*10
 const a=f(d*6+sin(t)*.9,cos(t)+d*6,8,.67)
 return mix([13,6,44],mix([100,87,255],[255,136,193],.52+.5*sin(t)),(.7+a*2)*exp(-d*d*6)).map(h=>h+225*exp(-d*d*370))
 },2300)
 bake('sun',1024,512,(u,v)=>{
 const a=f(u*24,v*12),b=f(u*96+a*3,v*48,6,.64),p=f(u*230+b*2,v*115+a*4)
 return scale([255,255,255],.52+a*.63+b*.82+p*.63+random()*.08)
 })
}


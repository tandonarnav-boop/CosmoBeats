import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Orbit,Clapperboard,Smile,Settings2,Maximize,Plus} from 'lucide-react'
import '@fontsource-variable/manrope/index.css'
import '@fontsource-variable/space-grotesk/index.css'
import './style.css'
import {universe} from './scene/universe'
import {bodies} from './scene/bodies'
import {defaults} from './state/config'
function App(){
 const host=useRef<HTMLDivElement>(null)
 const [selected,select]=useState(-1)
 const engine=useRef<ReturnType<typeof universe>>(null)
 function visit(i:number){select(i);engine.current?.select(i)}
 useEffect(()=>{
 engine.current=universe(host.current!,()=>defaults,visit,()=>{})
 return ()=>engine.current?.dispose()
 },[])
 return <><div id="universe" ref={host}/>
 <header>
 <div className="brand"><img src="./mark.svg"/>CosmoBeats<small>2.0</small></div>
 <nav className="glass"><button className="active"><Orbit/>Explore</button><button><Clapperboard/>Journey</button><button><Smile/>Classic</button></nav>
 <div className="actions"><button className="glass"><Plus/>Add music</button><button><Settings2/></button><button><Maximize/></button></div>
 </header>
 {selected>=0&&<aside className="glass sheet"><h2>{bodies[selected][0]}</h2><p>{bodies[selected][5]}</p><button onClick={()=>visit(-1)}>Return to system</button></aside>}</>
}
createRoot(document.querySelector('#root')!).render(<App/>)

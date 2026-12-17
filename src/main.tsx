import {useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Orbit,Clapperboard,Smile,Settings2,Maximize,Plus} from 'lucide-react'
import '@fontsource-variable/manrope/latin.css'
import '@fontsource-variable/space-grotesk/latin.css'
import './style.css'
import {universe} from './scene/universe'
function App(){
 const host=useRef<HTMLDivElement>(null)
 useEffect(()=>universe(host.current!),[])
 return <><div id="universe" ref={host}/>
 <header>
 <div className="brand"><img src="./mark.svg"/>CosmoBeats<small>2.0</small></div>
 <nav className="glass"><button className="active"><Orbit/>Explore</button><button><Clapperboard/>Journey</button><button><Smile/>Classic</button></nav>
 <div className="actions"><button className="glass"><Plus/>Add music</button><button><Settings2/></button><button><Maximize/></button></div>
 </header></>
}
createRoot(document.querySelector('#root')!).render(<App/>)

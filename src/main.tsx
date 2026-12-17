import {moods} from './audio/mood'
import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Sparkles,Orbit,Clapperboard,Smile,Settings,Maximize,Plus,ChartNoAxesColumn,X,AudioLines,SlidersHorizontal,House} from 'lucide-react'
import '@fontsource-variable/manrope/index.css'
import '@fontsource-variable/space-grotesk/index.css'
import './style.css'
import {universe} from './scene/universe'
import {bodies} from './scene/bodies'
import {defaults} from './state/config'
import {player,audio} from './audio/player'
import {Player,Library,Icon} from './ui/Player'
import {Analysis} from './ui/Analysis'

function App(){
 const host=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null)
 const [selected,select]=useState(-1),[panel,setPanel]=useState(''),[message,notice]=useState('')
 const [config,setConfig]=useState(defaults),[,refresh]=useState(0)
 const engine=useRef<ReturnType<typeof universe>>(null),current=useRef(config)
 current.current=config
 const open=(title:string)=>setPanel(p=>p===title?'':title)
 const add=()=>input.current?.click()
 function visit(i:number){select(i);setPanel(i<0?'':'Planet');engine.current?.select(i)}
 useEffect(()=>{
 player.update=()=>refresh(n=>n+1)
 player.notice=notice
 const stop=player.start()
 engine.current=universe(host.current!,()=>current.current,visit,()=>{})
 function drop(e:DragEvent){e.preventDefault();if(e.dataTransfer)player.add(e.dataTransfer.files)}
 function drag(e:DragEvent){e.preventDefault()}
 window.addEventListener('dragover',drag);window.addEventListener('drop',drop)
 return ()=>{engine.current?.dispose();stop();window.removeEventListener('dragover',drag);window.removeEventListener('drop',drop)}
 },[])
 useEffect(()=>{
 if(!message)return
 const timeout=setTimeout(()=>notice(''),4600)
 return ()=>clearTimeout(timeout)
 },[message])
 useEffect(()=>{
 function key(e:KeyboardEvent){
 if(e.metaKey||e.ctrlKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test((e.target as Element).tagName))return
 if(e.code==='Space'&&(e.target as Element).tagName==='BUTTON')return
 switch(e.key.toLowerCase()){
 case ' ':e.preventDefault();void player.toggle();break
 case 'arrowleft':player.seek(audio.currentTime-5);break
 case 'arrowright':player.seek(audio.currentTime+5);break
 case 'm':player.mute();break
 case 'l':open('Music library');break
 case 'a':open('Audio analysis');break
 case 'escape':if(panel&&panel!=='Planet')setPanel('');else visit(-1);break
 case '0':visit(-1);break
 }
 }
 window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
 },[panel])
 function fullscreen(){void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notice('Fullscreen is unavailable in this browser.'))}
 return <><div id="universe" ref={host}/>
 <input hidden type="file" ref={input} accept="audio/*" multiple onChange={e=>{if(e.target.files)player.add(e.target.files);e.target.value=''}}/>
 <header>
 <div className="brand"><img src="./mark.svg" alt=""/>CosmoBeats<small>2.0</small></div>
 <nav className="glass"><button className="active" onClick={()=>visit(-1)}><Orbit/>Explore</button><button><Clapperboard/>Journey</button><button><Smile/>Classic</button></nav>
 <div className="actions"><button className="glass" onClick={add} aria-label="Add music"><Plus/><span>Add music</span></button><Icon title="Settings" click={()=>open('Settings')}><Settings/></Icon><Icon title="Fullscreen" click={fullscreen}><Maximize/></Icon></div>
 </header>
 <div className="dock glass">
 <Icon title="Audio reactive" active={config.reactive} click={()=>setConfig({...config,reactive:!config.reactive})}><AudioLines/></Icon>
 <Icon title="Audio analysis" active={panel==='Audio analysis'} click={()=>open('Audio analysis')}><ChartNoAxesColumn/></Icon>
 <Icon title="Mood theme" active={panel==='Mood theme'} click={()=>open('Mood theme')}><Sparkles/></Icon>
 <Icon title="Universe Creator"  active={panel==='Universe Creator'} click={()=>open('Universe Creator')}><SlidersHorizontal/></Icon>
 <Icon title="System view" click={()=>visit(-1)}><House/></Icon></div>
 <Player library={()=>open('Music library')}/>
 {panel&&<aside className="glass sheet" aria-label={panel}>
 <div className="row heading"><h2>{panel==='Planet'?bodies[selected][0]:panel}</h2><Icon title="Close panel" click={()=>setPanel('')}><X/></Icon></div>
 {panel==='Planet'&&<><p>{bodies[selected][5]}</p><button className="primary" onClick={()=>visit(-1)}>Return to system</button></>}
 {panel==='Music library'&&<Library add={add}/>}
 {panel==='Audio analysis'&&<Analysis/>}
 {panel==='Mood theme'&&<><p>Auto follows the local mood estimate when audio reactions are on. Choose a theme to override it.</p>
 {['Auto',...moods].map(m=><button key={m} className={config.mood===m?'active':''} onClick={()=>setConfig({...config,mood:m})}>{m}</button>)}</>}
 </aside>}
 {message&&<div role="status" className="toast glass">{message}</div>}
 </>
}
createRoot(document.querySelector('#root')!).render(<App/>)

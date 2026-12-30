import {useEffect,useRef,useState} from 'react'
import {Anchor,ArrowRight,ArrowUpRight,BookOpen,ChevronRight,CodeXml,Compass,Download,FolderOpen,Github,House,Linkedin,Mail,Map,MapPin,Navigation,ShipWheel,SkipForward,UserRound,X} from 'lucide-react'
import {projects,github,linkedin} from './data/projects'
import {ports,byId} from './route'
import {mountWorld} from './world'
import Helm from './Helm'
import Surf from './Surf'
import Contact from './Contact'
import portrait from './assets/portrait.png'

const tabs=[['home','Home',House],['about','About',UserRound],['skills','Skills',CodeXml],['projects','Projects',FolderOpen],['contact','Contact',Mail]]
function PortList({all,go,visited}){
  return <>
    <h2>{all?'Voyage map':'Project islands'}</h2>
    {all&&<div className="chart" aria-label="Interactive sailing route">
      <svg viewBox="0 0 340 130" preserveAspectRatio="none" aria-hidden="true">
        <path d="M15 65H325" stroke="white" strokeDasharray="4 4" strokeWidth="2"/>
        <path d="M61 0V48M61 82V130" stroke="#c86543" strokeWidth="12"/>
      </svg>
      {ports.slice(1).map((p,i)=><button className="dot" title={p.label} aria-label={'Sail to '+p.name} key={p.id} onClick={()=>go(p)} style={{left:5-p.z*.181+'%',top:50+p.x*1.37+(i%4<2?8:-8)+'%'}}>{i+1}</button>)}
      <i className="here"/>
    </div>}
    {ports.slice(1).map((port,i)=>{
      if(!all&&port.project===undefined)return null
      const project=projects[port.project]
      const title=({about:'East Blue',skills:'Beyond Reverse Mountain',farm:'New World',contact:'Under the sea'})[port.id]
      return <div key={port.id}>
        {(title||(!all&&i===3))&&<h3>{title||'Grand Line'}</h3>}
        <button className="row" onClick={()=>go(port)}>
          <span className="number">{visited.includes(port.id)?'✓':String(i+1).padStart(2,'0')}</span>
          <span>{project?.name||port.label}<small>{port.name}{project?' · '+project.date.slice(0,4):''}</small></span>
          <ChevronRight/>
        </button>
      </div>
    })}
  </>
}

function Story({port}){
  const project=projects[port.project]
  if(project){
    const url=github+'/'+project.repo
    return <>
      <h2>{project.name}</h2><p>{project.summary}</p><h3>How I built it</h3><p>{project.story}</p><p>{project.detail}</p>
      <div className="tags">{project.tools.map(t=><span key={t}>{t}</span>)}</div>
      <a className="link" href={url+'/commit/'+project.sha}>GitHub commit · {project.date} <ArrowUpRight/></a>
      <div className="buttons"><a className="btn" href={url}><Github/>View code</a>{project.site&&<a href={project.site} className="btn">Website <ArrowUpRight/></a>}</div>
    </>
  }
  if(port.id==='about')return <>
    <h2>Sri Karthickeyan Ganapathy</h2>
    <p>I’m a product builder and backend engineer based in Chennai, India. I work mainly with Java, Spring Boot, PostgreSQL, JavaScript and Python.</p>
    <p>I like the engineering questions behind everyday interactions. When someone skips ahead in Aethvyr, which video segments should download first? When a teammate edits a task in Ryokai, who should see the change?</p>
    <p>My AI and machine learning background also shapes how I build. I’ve simulated field conditions to test an agriculture dashboard and trained a model to estimate spectral bands from RGB photos.</p>
    <p>I’m interested in collaborating on products that need dependable backend systems and careful interface design.</p>
    <h3>Education</h3><p>B.Tech in Artificial Intelligence and Machine Learning<br/>Saveetha Engineering College · 2022 – 2026</p>
    <div className="buttons"><a className="link" href={github}><Github/>GitHub</a><a className="link" href={linkedin}><Linkedin/>LinkedIn</a></div>
  </>
  if(port.id==='skills')return <>
    <h2>My toolkit</h2>
    <p>I work across the interface, the APIs behind it, and the data they share.</p>
    {Object.entries({'Web & mobile':['React','TypeScript','Expo','Three.js'],'Backend':['Java','Spring Boot','NestJS','FastAPI'],'Data & infrastructure':['Python','Prisma','Redis','ML.NET'],'Blockchain':['Solidity','Web3j']}).map(([group,tools])=><div key={group}><h3>{group}</h3><div className="tags">{tools.map(t=><span key={t}>{t}</span>)}</div></div>)}
  </>
  if(port.id==='treasure')return <><h2>Captain’s secret</h2><p>One Piece is my favorite anime, and Luffy is my favorite character. That’s why my portfolio starts on a ship.</p><p>There’s a rising current between the red cliffs. Follow it to Workshop Bay to explore my skills.</p></>
  return <Contact/>
}

function Joystick({engine}){
  function steer(e){
    const pad=e.currentTarget
    if(!pad.hasPointerCapture(e.pointerId))return
    const b=pad.getBoundingClientRect()
    const x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
    const scale=Math.max(30,Math.hypot(x,y))
    pad.firstChild.style.transform='translate('+30*x/scale+'px,'+30*y/scale+'px)'
    engine.current?.steer(x/scale,-y/scale)
  }
  return <button className="stick glass" aria-label="Drag to steer" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);steer(e)}} onPointerMove={steer} onLostPointerCapture={e=>{e.currentTarget.firstChild.style.transform='';engine.current?.steer(0,0)}}><i/></button>
}

export default function App(){
  const root=useRef(null),engine=useRef(null),wheel=useRef(null)
  const [panel,setPanel]=useState(''),[travel,setTravel]=useState(null),[current,setCurrent]=useState('home')
  const [zone,setZone]=useState('East Blue'),[near,setNear]=useState(null),[offline,setOffline]=useState(false)
  const [view,setView]=useState('Chase'),[chart,setChart]=useState(false)
  const [navigatorPort,select]=useState(null)
  const [visited,setVisited]=useState([])
  useEffect(()=>{
    function arrive(p){
      setCurrent(p.id);setTravel(null);setPanel(p.id==='home'?'':p.id)
      if(p.id!=='home')setVisited(old=>[...new Set([...old,p.id])])
    }
    function start(p){setTravel(p);setCurrent('');setPanel('')}
    const abort=new AbortController()
    mountWorld(root.current,{start,arrive,near:setNear,region:setZone,select,ready:setChart,helm:value=>wheel.current?.(value)},abort.signal).then(instance=>{
      if(!instance)return
      engine.current=instance
      route()
    }).catch(error=>{
      if(abort.signal.aborted)return
      console.warn('3D scene unavailable',error)
      setOffline(true)
      route()
    })
    function route(){
      const id=location.hash.slice(1)
      if(id==='map'||id==='projects')setPanel(id)
      else if(byId[id])engine.current?engine.current.go(byId[id]):arrive(byId[id])
    }
    function escape(e){if(e.key==='Escape')setPanel('')}
    window.addEventListener('hashchange',route)
    window.addEventListener('keydown',escape)
    return ()=>{abort.abort();engine.current?.destroy();engine.current=null;window.removeEventListener('keydown',escape);window.removeEventListener('hashchange',route)}
  },[])
  useEffect(()=>{engine.current?.pause(!!panel)},[panel])
  function go(port){
    document.activeElement?.blur()
    history.replaceState(null,'','#'+port.id)
    setPanel('')
    if(engine.current)engine.current.go(port)
    else{setCurrent(port.id);setPanel(port.id==='home'?'':port.id)}
  }
  function list(id){
    engine.current?.skip()
    setPanel(panel===id?'':id)
  }
  const active=panel==='projects'||byId[current]?.project!==undefined||travel?.project!==undefined?'projects':travel?.id||current
  const port=byId[panel]
  const next=ports[ports.indexOf(port)+(port?.id==='about'?2:1)]
  return <div className={'app '+(panel?'reading':'')}>
    <div ref={root} className="world">
      <div className="twilight"/><div className="depth"/>
      {ports.slice(1).map(p=><button key={p.id} hidden data-port={p.id} onClick={()=>go(p)} className="pin glass"><MapPin/>{p.label}</button>)}
      <button className="compass glass" onClick={()=>list('map')} aria-label="Open compass map">N<Navigation className="needle"/></button>
    </div>
    {!chart&&!offline&&!panel&&<div className="camera glass">
      <label>View <select aria-label="Camera view" value={view} onChange={e=>{setView(e.target.value);engine.current?.view(e.target.value);e.target.blur()}}>
        {['Chase','Helm','Top','Clay'].map(v=><option key={v}>{v}</option>)}
      </select></label></div>}
    {view==='Helm'&&!panel&&<Helm updateRef={wheel}/>}
    {!offline&&<button className="duo glass" aria-pressed={!!navigatorPort} onClick={e=>{e.currentTarget.blur();engine.current?.crew(!navigatorPort)}}>{navigatorPort?'1P':'2P'}</button>}
    {navigatorPort&&!panel&&<button className="navigator glass" onClick={()=>go(navigatorPort)}>{navigatorPort.name} · ↑ ↓ Select · ← → Orbit · Enter to sail</button>}
    <header>
      <button className="profile glass" onClick={()=>go(byId.about)}><img src={portrait} alt=""/><span>Sri Karthickeyan<small><i/>Available for work</small></span></button>
      <div className="buttons">
        <Surf/>
        <button className="glass btn" aria-label="Voyage map" onClick={()=>list('map')}><Map/><span>Map</span></button>
        <a className="glass btn" download="Sri-Karthickeyan-Resume.pdf" href="/resume.pdf"><Download/>Resume</a>
      </div>
    </header>
    {current==='home'&&!panel&&<div className="intro"><h1>Sri Karthickeyan</h1><div><span/>Full-Stack Developer<span/></div></div>}
    {!panel&&travel&&<div className="trip glass"><ShipWheel/> Sailing to {travel.name}{zone!==travel.name&&<small>{zone}</small>}<button onClick={()=>engine.current.skip()}>Skip trip <SkipForward/></button></div>}
    {!panel&&!travel&&current!=='home'&&<div className="trip glass"><Compass/>{zone}{(near||current)&&<button onClick={()=>go(near||byId[current])}>Visit {(near||byId[current]).label}<ChevronRight/></button>}</div>}
    {!panel&&!travel&&!offline&&<><Joystick engine={engine}/><div className="tips"><div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> {navigatorPort?'Pilot':'Sail'}</div><div>Drag to orbit · Space to boost</div></div></>}
    {current==='home'&&!panel&&<button className="begin" onClick={()=>go(byId.about)}>{offline?'Browse portfolio':'Start voyage'}<ArrowRight/></button>}
    {panel&&<aside key={panel} className="sheet glass" aria-label="Portfolio details">
      <button className="close" aria-label="Close" onClick={()=>setPanel('')}><X/></button>
      <div className="eyebrow"><Anchor/>{port?.name||'Ship’s log'} </div>
      {port?<><Story port={port}/>
        {next&&<button className="next" onClick={()=>go(next)}>Sail to {next.name}<ArrowRight/></button>}
        {port.project!==undefined&&<button className="link" onClick={()=>list('projects')}><BookOpen/>All projects</button>}
      </>:<PortList all={panel==='map'} go={go} visited={visited}/>}
    </aside>}
    <nav className="glass" aria-label="Quick navigation">
      {tabs.map(([id,label,Icon])=><button key={id} aria-current={id===active?'page':undefined} onClick={()=>id==='projects'?list(id):go(byId[id])}><Icon/>{label}</button>)}
    </nav>
  </div>
}

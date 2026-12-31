import {ArrowRight,BookOpen,ShipWheel,X,Footprints,ScanLine,Map} from 'lucide-react'
import {chartStations} from './chart'
import {islandNodes} from './data/islandNodes'
import {projects} from './data/projects'

export function StationPins({inspection,scans,scan}){
  const nodes=inspection?islandNodes[inspection.port.id]:[]
  return [0,1,2,3].map(i=>{
    const node=nodes[i]
    return <button key={i} hidden data-station={i} className="station" aria-label={node?.title}
      aria-pressed={inspection?.index===i} data-found={scans.includes(node?.id)} onClick={()=>scan(i)}>
      {i+1}<span>{node?.title}</span>
    </button>
  })
}

function ReliefMap({port,index,scan,scans}){
  const stations=chartStations(port)
  return <div className="relief">
    <svg viewBox="0 0 500 350" aria-hidden="true">
      <defs>
        <path id="coast" d="M56 154Q54 88 133 78T233 37Q287 10 341 66T431 110Q483 133 446 209T344 269Q300 261 253 300T134 274Q46 262 56 154Z"/>
      </defs>
      <use href="#coast" fill="#74d7cc" stroke="#b3f5ed" strokeWidth="22"/>
      <use href="#coast" fill="#9a6c48" transform="translate(0 11)" />
      <use href="#coast" fill="#ffe1a0" />
      <use href="#coast" transform="translate(26 12) scale(.89)" fill="#62a475" />
      <use href="#coast" transform="translate(66 33) scale(.73)" fill="#96c679" stroke="#c8de91" strokeWidth="4"/>
      <path stroke="#8b582b" strokeWidth="22" d="M240 267v65"/>
      <path stroke="#ffd385" strokeWidth="19" strokeDasharray="4 2" d="M240 267v65"/>
      {stations.map(n=><path key={n.id} d={'M240 270 Q245 170 '+n.x*5+' '+n.y*3.5} fill="none" stroke="#fff1b9" strokeWidth="4" strokeDasharray="6 5"/>)}
    </svg>
    {stations.map((n,i)=><button key={n.id} className="station" aria-pressed={index===i} data-found={scans.includes(n.id)}
      style={{left:n.x+'%',top:n.y+'%'}} onClick={()=>scan(i)}>{i+1}<span>{n.title}</span></button>)}
  </div>
}

export default function Inspector({inspection,scans,scan,chart,leave,walk,log,next,map}){
  const {port,index}=inspection
  const nodes=islandNodes[port.id],node=nodes[index]
  const found=nodes.filter(n=>scans.includes(n.id)).length
  return <>
    <section className="survey glass" aria-label="Island discovery">
      <button aria-label="Voyage map" onClick={map}><Map/></button>
      <div><small>{port.name} · Simulated</small><strong>{projects[port.project].name}</strong></div>
      <div className="scan-count"><div>{nodes.map((n,i)=><button key={n.id} title={n.title} aria-label={'Scan '+n.title}
        data-found={scans.includes(n.id)} aria-pressed={index===i} onClick={()=>scan(i)}/>)}</div>
        <small>{found} / {nodes.length} scanned</small>
      </div>
    </section>
    {chart&&<ReliefMap {...{port,index,scan,scans}}/>}
    {node?<section className="scan-card glass" key={node.id} aria-live="polite">
      <button className="close" aria-label="Deselect station" onClick={()=>scan(-1)}><X/></button>
      <small><ScanLine/>{node.tag} · Simulated</small>
      <h2>{node.title}</h2><p>{node.body}</p>
      <div className="tags">{node.tools.map(tool=><span key={tool}>{tool}</span>)}</div>
    </section>:<div className="scan-help">{chart?'Choose a numbered station': 'Drag to orbit · Scroll or pinch to zoom · Select a station'}</div>}
    <div className="scan-actions glass">
      <button onClick={log}><BookOpen/>Project Log</button>
      {!chart&&<button onClick={walk}><Footprints/>On foot</button>}
      <button onClick={leave}><ShipWheel/>Return to Ship</button>
      <button onClick={next}>Next Island<ArrowRight/></button>
    </div>
  </>
}

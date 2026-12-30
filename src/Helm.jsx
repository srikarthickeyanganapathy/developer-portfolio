import {useEffect,useRef} from 'react'

// Two equal-length articulated brass links connect each fixed pivot to
// a rotating crank pin. Solve the elbow analytically as the wheel turns.
export default function Helm({updateRef}){
  const drawing=useRef(null)
  useEffect(()=>{
    const wheel=drawing.current.querySelector('g')
    const rods=drawing.current.querySelectorAll('polyline')
    const pins=drawing.current.querySelectorAll('.joint')
    updateRef.current=value=>{
      const angle=value*1.32
      wheel.setAttribute('transform','rotate('+angle*180/Math.PI+' 180 152)')
      for(const [i,s] of [-1,1].entries()){
        const x=180+s*169,y=148
        const u=180+Math.cos(angle)*s*83,v=152+Math.sin(angle)*s*83
        const dx=u-x,dy=v-y,d=Math.hypot(dx,dy)
        const k=Math.sqrt(Math.max(0,94**2-d*d/4))/d*s
        const a=(x+u)/2-dy*k,b=(y+v)/2+dx*k
        rods[i].setAttribute('points',[x,y,a,b,u,v].join(' '))
        pins[i].setAttribute('cx',a);pins[i].setAttribute('cy',b)
      }
    }
    updateRef.current(0)
    return ()=>{updateRef.current=null}
  },[updateRef])
  return <div className="wheel" aria-hidden="true">
    <svg ref={drawing} viewBox="0 0 360 310">
      <defs>
        <linearGradient id="brass" x2="1" y2=".35"><stop stopColor="#9e5216"/><stop offset=".28" stopColor="#ffdd7a"/><stop offset=".47" stopColor="#fff0ab"/><stop offset=".66" stopColor="#d28323"/><stop offset="1" stopColor="#794312"/></linearGradient>
      </defs>
      <g>
        {Array.from({length:8},(_,i)=><path key={i} transform={'rotate('+i*45+' 180 152)'} d="M180 152V31" stroke="url(#brass)" strokeWidth="12" strokeLinecap="round"/>)}
        <circle cx="180" cy="152" r="89" fill="none" stroke="#53301a" strokeWidth="23"/>
        <circle cx="180" cy="152" r="89" fill="none" stroke="url(#brass)" strokeWidth="17"/>
        <circle cx="180" cy="152" r="28" fill="url(#brass)"/>
      </g>
      {[-1,1].map(i=><polyline key={i} fill="none" stroke="url(#brass)" strokeWidth="9"/>)}
      {[-1,1].map(i=><circle key={i} className="joint" r="9" fill="#f4b73c" stroke="#654029" strokeWidth="2"/>)}
    </svg>
  </div>
}

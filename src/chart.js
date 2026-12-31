import {ports,region} from './route'
import {islandNodes} from './data/islandNodes.js'

// Spread the stations around the relief chart, in the same order as the 3D pins.
export function chartStations(port){
  if(port.project===undefined)return []
  const nodes=islandNodes[port.id]
  const slots=nodes.length===4?[[24,59],[76,59],[32,27],[68,27]]:[[23,55],[50,24],[77,55]]
  return nodes.map((node,i)=>({...node,x:slots[i][0],y:slots[i][1]}))
}

// A Canvas 2D nautical chart uses the same route, steering and dock state.
export function chartRenderer(root){
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  const pins=[...root.querySelectorAll('[data-port]')]
  function setSize(w,h){
    canvas.width=w;canvas.height=h
  }
  function paint({x,z,yaw,t,blocked,auto,home,orbit,project}){
    const w=canvas.width,h=canvas.height
    const unit=Math.min(w/75,h/94)
    const sky=ctx.createLinearGradient(0,0,0,h)
    const deep=z<-466
    sky.addColorStop(0,deep?'#075580':z<-222?'#5354b6':'#107bc5')
    sky.addColorStop(1,deep?'#043151':z<-222?'#188bb7':'#29baba')
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
    if(project?.project!==undefined){
      for(const pin of pins)pin.hidden=true
      return
    }
    ctx.save();ctx.translate(w/2,h*.56);ctx.rotate(orbit)
    ctx.strokeStyle='#ffffff42';ctx.lineWidth=1
    for(let i=-130;i<=130;i+=5){
      ctx.beginPath()
      for(let j=-130;j<=130;j++)ctx.lineTo(j*unit,(i-z%5+.25*Math.sin(j*.6+t*.6))*unit)
      ctx.stroke()
    }
    ctx.translate(-x*unit,-z*unit)
    for(const sign of [-1,1]){
      ctx.fillStyle='#a54732';ctx.fillRect(6*sign*unit,-77*unit,100*unit*sign,8*unit)
    }
    ctx.setLineDash([6,10]);ctx.lineWidth=3;ctx.strokeStyle='#fff8'
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-495*unit);ctx.stroke();ctx.setLineDash([])
    for(let i=0;i<pins.length;i++){
      const p=ports[i+1],pin=pins[i]
      const left=(p.x-x)*unit,top=(p.z-z)*unit
      const px=w/2+left*Math.cos(orbit)-top*Math.sin(orbit)
      const py=h*.56+left*Math.sin(orbit)+top*Math.cos(orbit)
      pin.hidden=!!(blocked||auto||py<155||py>h-95||px<0||px>w)
      if(!pin.hidden)pin.style.transform='translate(-50%,-100%) translate('+Math.max(70,Math.min(w-70,px))+'px,'+Math.max(home?h*.315:100,py-unit*4)+'px)'
      ctx.save();ctx.translate(p.x*unit,p.z*unit)
      for(const [r,c] of [[10,'#b7ffff64'],[8.7,'#ffe797'],[7.4,p.z<-222?'#f1909b':'#56b764']]){
        ctx.fillStyle=c;ctx.beginPath()
        for(let k=0;k<64;k++){
          const a=k*Math.PI/32,s=(r+Math.sin(a*5+i)*.5)*unit
          ctx.lineTo(s*Math.cos(a),s*Math.sin(a))
        }
        ctx.fill()
      }
      ctx.fillStyle='#18334f';ctx.textAlign='center';ctx.font='bold 15px sans-serif';ctx.fillText(String(i+1),0,5)
      ctx.restore()
    }
    ctx.translate(x*unit,z*unit);ctx.rotate(-yaw)
    ctx.fillStyle='#fec54b';ctx.strokeStyle='white';ctx.lineWidth=3
    ctx.beginPath();ctx.moveTo(0,-24);ctx.lineTo(16,18);ctx.lineTo(0,10);ctx.lineTo(-16,18);ctx.closePath();ctx.fill();ctx.stroke()
    ctx.restore()
    if(home){ctx.fillStyle='white';ctx.font='600 13px sans-serif';ctx.textAlign='center';ctx.fillText(region(z)+' · Sailing chart',w/2,h*.56+48)}
  }
  return {domElement:canvas,setSize,setPixelRatio(){},dispose(){},paint}
}

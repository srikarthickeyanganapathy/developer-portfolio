import {Vector3,MathUtils} from 'three/webgpu'
import {islandNodes} from './data/islandNodes.js'

export function projectPin(point,island,camera,out){
  out.copy(point).applyMatrix4(island.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
  if(out.z>=-camera.near)return false
  out.applyMatrix4(camera.projectionMatrix)
  return Math.abs(out.x)<1&&Math.abs(out.y)<1&&Math.abs(out.z)<=1
}

export function inspection(root,canvas,camera,chart,notify){
  const markers=[...root.querySelectorAll('[data-station]')]
  const points=new Map(),projected=new Vector3()
  let island=null,index=-1,yaw=0,pitch=0,radius=1
  function cancel(){points.clear()}
  function focus(i){
    if(!island)return
    const {port,highlight}=island.userData
    const nodes=islandNodes[port.id]
    if(i!==-1&&!nodes[i])return
    index=i
    highlight?.(i)
    const offset=nodes[i]?.lookOffset
    yaw=offset?Math.atan2(offset[0],offset[2]):.24
    pitch=offset?Math.atan2(offset[1],Math.hypot(offset[0],offset[2])):.61
    radius=offset?Math.hypot(...offset):25
    notify(port,i)
  }
  function exit(){
    if(!island)return
    island.userData.highlight?.(-1)
    island=null;cancel()
    markers.forEach(m=>m.hidden=true)
    notify(null,-1)
  }
  function enter(mesh){
    if(mesh.userData.port.project===undefined)return
    island=mesh;cancel();focus(-1)
  }
  function key(e){
    if(e.type!=='keydown'||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.key==='Escape'){
      e.preventDefault()
      if(index<0)exit()
      else focus(-1)
    }else if(e.key==='Tab'){
      const count=islandNodes[island.userData.port.id].length
      // Let keyboard users tab onward to the action bar after the final station.
      if(index===count-1&&!e.shiftKey||index===0&&e.shiftKey)return
      e.preventDefault()
      focus(index<0?(e.shiftKey?count-1:0):index+(e.shiftKey?-1:1))
    }else if(/^[1-4]$/.test(e.key))focus(Number(e.key)-1)
  }
  function down(e){
    if(chart)return
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId,[e.clientX,e.clientY])
  }
  function zoom(factor){radius=MathUtils.clamp(radius*factor,7,36)}
  function move(e){
    const old=points.get(e.pointerId)
    if(!old)return
    const x=e.clientX,y=e.clientY
    if(points.size===1){
      yaw-=(x-old[0])*.008
      pitch=MathUtils.clamp(pitch+(y-old[1])*.006,.18,1.36)
    }else{
      const [a,b]=[...points.values()].find(v=>v!==old)
      zoom(Math.max(1,Math.hypot(a-old[0],b-old[1]))/Math.max(1,Math.hypot(a-x,b-y)))
    }
    points.set(e.pointerId,[x,y])
  }
  function frame(pos,target){
    const {anchors}=island.userData
    if(index<0)target.set(0,3.3,0)
    else target.copy(anchors[index])
    const d=radius*Math.max(1,Math.min(1.83,.86/camera.aspect))
    const horizontal=d*Math.cos(pitch)
    pos.set(horizontal*Math.sin(yaw),d*Math.sin(pitch),horizontal*Math.cos(yaw)).add(target)
    island.updateWorldMatrix(true,false)
    target.applyMatrix4(island.matrixWorld)
    pos.applyMatrix4(island.matrixWorld)
  }
  function project(blocked){
    if(chart||!island)return
    const {anchors}=island.userData
    markers.forEach((m,i)=>{
      m.hidden=blocked||!anchors[i]||!projectPin(anchors[i],island,camera,projected)||(1-projected.y)*root.clientHeight<100
      if(!m.hidden)m.style.transform='translate(-50%,-50%) translate('+((1+projected.x)*root.clientWidth/2)+'px,'+((1-projected.y)*root.clientHeight/2)+'px)'
    })
  }
  return {enter,exit,focus,key,cancel,down,move,up:e=>points.delete(e.pointerId),frame,project,zoom,
    get active(){return !!island},get mesh(){return island}}
}

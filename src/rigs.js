import * as T from 'three/webgpu'
import {islandNodes} from './data/islandNodes.js'

const {PI,sin,cos,abs}=Math, tau=2*PI
const gold=0xf1ad37,brass=0xd99326,ink=0x13293d,coral=0xe05a47,teal=0x34c6ab,ivory=0xffedbe
const ease=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
const hub=[0,8,-1.94]

export function rigFactory(resources){
  const box=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,9)
  const hoop=new T.TorusGeometry(1,.035,6,48)
  for(const geometry of [box,sphere,hoop])resources.add(geometry)
  const cache=new Map()
  function paint(color,lit=false){
    const key=color+':'+lit
    if(!cache.has(key)){
      cache.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.58}))
      resources.add(cache.get(key))
    }
    return cache.get(key)
  }
  return function buildRig(id){
    const nodes=islandNodes[id],rig=new T.Group(),ticks=[],anchors=nodes.map(n=>new T.Vector3(...n.anchor))
    function add(obj,[x,y,z],parent=rig){
      parent.add(obj);obj.position.set(x,y,z)
      return obj
    }
    const group=(at,parent)=>add(new T.Group(),at,parent)
    function mesh(geo,color,at,parent){
      return add(new T.Mesh(geo,color.isMaterial?color:paint(color)),at,parent)
    }
    function block(at,size,color,parent){
      const m=mesh(box,color,at,parent);m.scale.set(...size);return m
    }
    function orb(at,r,color,parent){
      const m=mesh(sphere,color,at,parent);m.scale.setScalar(r);return m
    }
    function ring(at,r,color,parent){
      const m=mesh(hoop,color,at,parent);m.scale.setScalar(r);return m
    }
    const veil=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,depthWrite:false})
    const lamp=color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.55})
    function ripple(at,r,color){
      const m=ring(at,1,veil(color,.5));m.rotation.x=PI/2
      return u=>{m.scale.setScalar(.2+u*r);m.material.opacity=.62*(1-u)}
    }
    function steam(at,count){
      for(let i=0;i<count;i++){
        const puff=orb(at,.3,veil(ivory,.3))
        ticks.push(t=>{
          const u=(t*.43+i/count)%1
          puff.position.set(at[0]+.5*u*sin(t+i),at[1]+u*3,at[2]+u*.48)
          puff.scale.setScalar(.24+.52*u);puff.material.opacity=.32*sin(u*PI)
        })
      }
    }
    function arc(a,b,height,offset,color){
      const packet=orb(a,.14,paint(color,true))
      const from=new T.Vector3(...a),to=new T.Vector3(...b)
      ticks.push(t=>{
        const u=(t*.53+offset)%1
        packet.position.lerpVectors(from,to,u);packet.position.y+=height*4*u*(1-u)
      })
    }
    if(id==='farm'){
      const mill=group([0,6.4,-1.4])
      orb([0,0,0],.25,brass,mill)
      for(let k=0;k<4;k++){
        const blade=group([0,0,0],mill);blade.rotation.z=k*PI/2
        block([0,1.77,0],[.095,3.54,.1],ink,blade)
        block([.23,2.16,0],[.48,2.76,.06],ivory,blade)
        for(let j=0;j<6;j++)block([.22,.88+.5*j,.04],[.54,.046,.04],brass,blade)
      }
      const drone=group([-3,4,2])
      block([0,0,0],[1.16,.37,.74],ink,drone)
      block([0,.18,0],[.75,.14,.57],ivory,drone)
      const props=[]
      for(const s of [-1,1]){
        block([s*.58,0,0],[.15,.16,1.36],brass,drone)
        for(const z of [-.62,.62])props.push(block([s*.58,.13,z],[.94,.04,.1],ink,drone))
      }
      const cone=mesh(new T.ConeGeometry(1.18,2.49,24,1,true),veil(teal,.21),[0,-1.34,0],drone)
      const gate=[-1.2,7,-4]
      block([-1.2,5.98,-4],[.1,2.2,.1],ink)
      orb(gate,.24,lamp(gold))
      const route=new T.CatmullRomCurve3([[-3.7,0],[3.7,0],[4,1.4],[-3.7,1.4],[-4,2.65],[3.7,2.65],[4,3.15],[-4,3.15]].map(([x,z])=>new T.Vector3(x,4.24,z)),true,'catmullrom',.14)
      for(let i=0;i<5;i++){
        const x=i*1.8-3.6,at=[x,2.59,2.63]
        block([x,1.93,2.63],[.1,1.36,.1],ink)
        const led=orb(at,.17,lamp(teal))
        arc(at,gate,2.1,i/5,ivory)
        ticks.push(t=>{led.material.emissiveIntensity=.58+.56*sin(t*3-i)})
      }
      const sweep=block([0,1.76,1.12],[.86,.09,3.62],veil(0xc8ff8a,.35))
      ticks.push((t,active)=>{
        mill.rotation.z=.64+t*.54
        route.getPointAt(t*.069%1,drone.position)
        anchors[0].copy(drone.position)
        props.forEach(p=>p.rotation.y=t*16)
        sweep.position.x=4.18*sin(t*.94)
        cone.material.opacity=active ? .23 : .09
      })
    }
    if(id==='maintenance'){
      const wheel=group([0,5,.06])
      mesh(new T.TorusGeometry(2,.39,10,48),gold,[0,0,0],wheel)
      for(let j=0;j<10;j++){
        const a=tau*j/10
        block([sin(a)*2.25,cos(a)*2.25,0],[.65,.9,.68],gold,wheel).rotation.z=-a
      }
      for(const a of [0,PI/3,2*PI/3])block([0,0,0],[.32,4,.36],brass,wheel).rotation.z=a
      orb([0,0,0],.46,ink,wheel)
      ticks.push(t=>wheel.rotation.z=-t*.53)
      for(const x of [-3,3]){
        steam([x,7.9,-1.94],5)
        const scan=ring([x,2,-1.94],1.21,paint(ivory,true))
        scan.rotation.x=PI/2
        const led=orb([x,7.6,-1.13],.25,lamp(teal))
        ticks.push(t=>{
          const u=(t*.29+(x>0 ? .5 : 0))%1
          scan.position.y=1.13+u*6.72;scan.scale.setScalar(1.31-.45*u)
          led.material.color.setHex(u>.74?brass:teal)
          led.material.emissive.copy(led.material.color)
        })
      }
    }
    if(id==='gold'){
      const coin=group([0,7.3,-1.94])
      mesh(new T.CylinderGeometry(2.25,2.25,.7,40),gold,[0,0,0],coin).rotation.x=PI/2
      for(const s of [-1,1])ring([0,0,s*.39],1.82,ivory,coin)
      const verify=ripple([0,7.2,-1.94],3.6,gold)
      ticks.push(t=>{coin.position.y=7.36+.19*sin(t);coin.rotation.y=t*.51;verify(t*.42%1)})
      const path=[[0,1.45,5],[0,1.45,.55],[0,2.55,.55],[0,3.75,.55],[0,4.95,.55],[0,6.12,.55],[0,7,-1.52]].map(v=>new T.Vector3(...v))
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),42,.048,6),brass,[0,0,0])
      for(let i=0;i<4;i++){
        const token=block([0,0,0],[.4,.34,.4],lamp(i%2?teal:gold))
        ticks.push(t=>{
          const j=(t*1.35+i*1.5)%6,k=Math.floor(j)
          token.position.lerpVectors(path[k],path[k+1],ease(j-k,0,.8))
        })
      }
    }
    if(id==='fraud'||id==='ryokai'){
      const fraud=id==='fraud',to=new T.Vector3(...hub)
      if(fraud){
        const scanner=group(hub)
        mesh(new T.TorusGeometry(2,.17,8,48),ink,[0,0,0],scanner)
        ring([0,0,0],2.18,gold,scanner)
        ticks.push(t=>{scanner.rotation.y=t*.59;scanner.rotation.x=.48*sin(t)})
      }
      for(const [i,a] of [-2,0,2].entries()){
        const from=new T.Vector3(sin(a)*3.7,5.8,cos(a)*3-1.94)
        const packet=orb([0,0,0],.215,paint(teal,true))
        const cutoff=1-2/from.distanceTo(to)
        const hit=from.clone().lerp(to,cutoff)
        const pulse=ripple(fraud?hit.toArray():hub,fraud?1.4:3,fraud?coral:ivory)
        ticks.push(t=>{
          const k=t*.54+i*.71,u=k%1,flag=fraud&&Math.floor(k)%4===1
          const v=fraud?u:1-abs(1-2*u)
          packet.material=paint(flag?coral:i%2?gold:teal,true)
          packet.position.lerpVectors(from,to,flag?Math.min(u,cutoff):v)
          if(flag&&u>cutoff){
            const f=(u-cutoff)/(1-cutoff)
            packet.position.x+=(i?1:-1)*f*2.7;packet.position.y+=f*2
          }
          pulse(fraud?(flag&&u>cutoff?(u-cutoff)/(1-cutoff):1):Math.min(1,((u+.5)%1)*3))
        })
      }
    }
    if(id==='parking'){
      const barrier=group([-3.24,2,4.33])
      block([-3.24,1.58,4.33],[.26,1.06,.27],ink)
      block([1.29,0,0],[2.58,.16,.16],coral,barrier)
      for(let i=0;i<4;i++)block([.4+i*.6,0,0],[.26,.17,.17],ivory,barrier)
      const ramp=block([-2,1.19,2.92],[1.74,.14,3.72],ink)
      ramp.rotation.x=.109
      for(const x of [-2.79,-1.21])block([x,1.27,2.92],[.05,.04,3.72],ivory).rotation.x=.109
      for(let i=0;i<3;i++){
        const y=1.85+2*i,x=[-1.98,2,0][i]
        // Stagger upper landings so the approach remains visible from above.
        const apron=2.3-i*.46
        block([0,y-.48,1.05+apron*.5],[8.96,.18,apron],ink)
        block([0,y-.48,1.07+apron],[8.98,.09,.055],brass)
        for(const lane of [-3,-1,1,3])block([lane,y-.38,1.05+apron*.5],[.05,.03,apron],ivory)
        const car=group([x,y,0])
        const color=[coral,gold,teal][i]
        block([0,0,0],[1.12,.42,2.05],color,car)
        block([0,.34,0],[.98,.37,1.12],ink,car)
        block([0,.55,0],[.94,.055,.84],color,car)
        for(const s of [-1,1]){
          block([s*.36,0,1.04],[.22,.12,.05],paint(ivory,true),car)
          for(const d of [-1,1])orb([s*.5,-.17,d*.66],.21,ink,car)
        }
        const light=orb([x,y+1.03,1.25],.178,lamp(teal))
        ticks.push(t=>{
          const u=(t*.126+i*.27)%1,travel=ease(u,.1,.39)-ease(u,.68,.97)
          car.position.z=T.MathUtils.lerp(i?apron:6.6,-.31,travel)
          car.position.x=x+(i ? .4*(1-travel) : 0)
          car.position.y=y-(i?0:.36*ease(car.position.z,3.35,5))
          light.material.color.setHex(travel>.87?coral:teal)
          light.material.emissive.copy(light.material.color)
          if(!i)barrier.rotation.z=1.51*(ease(u,0,.12)-ease(u,.29,.39)+ease(u,.68,.8)-ease(u,.96,1))
        })
      }
    }
    if(id==='ennel'){
      steam([0,5.4,-.94],6)
      const broth=orb([0,5,-.94],1,0xbb3824)
      broth.scale.set(3.26,.27,3.26)
      for(let j=0;j<18;j++){
        const bit=orb([sin(j*4)*2.17,5,-.94+sin(j*21)*1.98],.54,j%4?ivory:0x75b245)
        ticks.push(t=>bit.position.y=5.2+.18*sin(t*2.51+j))
      }
      for(const s of [-1,1]){
        const stick=group([s*.36,4.82,-1.55])
        block([0,2.2,0],[.17,4.4,.17],0x83472a,stick)
        ticks.push(t=>{stick.rotation.z=-.41-.13*sin(t*1.35+s);stick.rotation.x=.16*cos(t*1.35)})
        arc([s*3,5.26,-2.94],[0,5.32,-.94],2.24,s>0 ? .5 : 0,gold)
      }
    }
    if(id==='aethora'){
      for(const s of [-1,1]){
        const band=ring(hub,s>0?1.7:2.75,gold)
        ticks.push(t=>{band.rotation.y=t*.74*s;band.rotation.x=.55*s})
        arc([s*3,4.5,-.94],hub,1.3,0,ivory)
      }
      for(let i=0;i<3;i++){
        const pulse=ripple(hub,5.3,ivory)
        ticks.push(t=>pulse((t*.53+i/3)%1))
      }
    }
    if(id==='aethvyr'){
      const play=mesh(new T.CylinderGeometry(1.84,1.84,.42,3),lamp(ivory),[0,4.52,-.61])
      play.rotation.set(PI/2,-PI/2,0)
      const head=block([0,1.88,-.49],[.089,.87,.12],coral)
      const segments=Array.from({length:18},(_,i)=>block([-3.82+i*.45,1.88,-.64],[.38,.28,.16],ink))
      const sprockets=Array.from({length:9},(_,i)=>block([i-4,7.95,-.91],[.47,.38,.1],ink))
      ticks.push(t=>{
        const u=t*.13%1,p=u<.5?u*.85:.62+(u-.5)*.76
        head.position.x=-4.04+p*8.08
        play.material.emissiveIntensity=.29+.26*sin(t*2)
        segments.forEach((m,i)=>m.material=paint(i/18<p?ivory:i/18<p+.19?teal:ink,true))
        sprockets.forEach((m,i)=>m.material=paint(Math.floor(t*4)%9===i?gold:ink,true))
      })
    }
    if(id==='spectral'){
      const plane=block([0,5,-1.94],[.085,9.86,3.6],veil(ivory,.38))
      const body=new T.CylinderGeometry(.79,.92,1,6),tip=new T.ConeGeometry(.81,1.62,6)
      for(let i=-3;i<=3;i++){
        const tower=group([i*1.36,1,-1.94]),h=8-abs(i)*1.42
        const prism=mesh(body,lamp([0x9332f2,0x3437fd,0x1f94ff,0x2de99b,0xffd001,0xff8633,coral][i+3]),[0,h/2,0],tower)
        prism.scale.y=h
        mesh(tip,ivory,[0,h+.8,0],tower)
        ticks.push(t=>{
          const wave=(1+sin(t*2-i*.82))*.5
          tower.scale.y=.96+.093*wave;prism.material.emissiveIntensity=.07+.39*wave
        })
      }
      ticks.push(t=>plane.position.x=4.86*sin(t*.78))
    }
    if(id==='gate'){
      const door=block([0,2.32,1.11],[1.43,1.7,.13],lamp(brass))
      ticks.push(t=>door.material.emissiveIntensity=.53+.42*sin(t*2))
      for(let i=0;i<3;i++){
        const led=block([-3,2.37+i*2,1.1],[1.29,.24,.14],ivory)
        const study=orb(hub,.24,lamp(gold))
        ticks.push(t=>{
          led.material=paint(Math.floor(t*1.3)%3>=i?teal:ink,true)
          const a=t*.64+i*tau/3
          study.position.set(3.57*cos(a),8.8+.43*sin(a*2),-1.94+3.57*sin(a))
        })
      }
    }
    if(id==='kanji'){
      for(let i=0;i<4;i++){
        const stroke=mesh(new T.TorusGeometry(3.94-i*.48,.065,6,52,PI*1.61),veil(ivory,.53),[0,0,-1.94])
        stroke.rotation.x=PI*.47
        ticks.push(t=>{stroke.rotation.z=t*.48+i;stroke.position.y=2.64+2*i+.15*sin(t+i)})
      }
      for(const x of [-2.5,-1.46,1.46,2.5]){
        const light=orb([x,4.44,2.32],.31,lamp(0xff9f47));light.scale.y=.42
        ticks.push(t=>light.material.emissiveIntensity=.83+.34*sin(t*2+x))
      }
      const petals=add(new T.InstancedMesh(sphere,paint(0xffbccc,true),64),[0,0,0])
      petals.frustumCulled=false
      const dummy=new T.Object3D()
      ticks.push((t,active)=>{
        petals.count=active?64:16
        for(let i=0;i<petals.count;i++){
          dummy.position.set(5*sin(i*3.8+t*.39),8-((i*.618+t*.108)%1)*7,3*cos(i*4+t*.47))
          dummy.rotation.set(i+t*2,t+i*5,i)
          dummy.scale.set(.11,.023,.067);dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix)
        }
        petals.instanceMatrix.needsUpdate=true
      })
    }

    const halo=ring([0,0,0],1,veil(0xffce66,0))
    halo.visible=false
    let clock=0,selected=-1,age=0
    function highlight(index){selected=index;age=0;halo.visible=index>=0}
    function update(t,dt,exploring){
      clock+=dt*(exploring?1:.32)
      for(const tick of ticks)tick(clock,exploring)
      if(halo.visible){
        age=Math.min(1,age+dt*1.55)
        halo.position.copy(anchors[selected]);halo.rotation.x=PI/2
        halo.scale.setScalar(.55+age*1.2)
        halo.material.opacity=.95-.63*age+.05*sin(t*2)
      }
    }
    return {rig,nodes,anchors,update,highlight}
  }
}

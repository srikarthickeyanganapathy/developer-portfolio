import * as T from 'three/webgpu'
import {ports} from './route.js'
const {sin,cos,PI,hypot}=Math
const clamp=T.MathUtils.clamp

// All walking coordinates are relative to the harbour, including the submerged port.
export function expedition(scene,boat,assets,report){
  const {hero,animate,chests}=assets.crew()
  const plaza=new T.Group()
  scene.add(plaza)
  plaza.add(...chests)
  const shadow=new T.Mesh(new T.CircleGeometry(.43,32),new T.MeshBasicMaterial({color:0x402111,transparent:true,opacity:.25,depthWrite:false}))
  shadow.rotation.x=-PI/2
  plaza.add(shadow)
  let port=null,x=0,z=9,vx=0,vz=0,phase=0,goal=null,choice=0
  const dest=new T.Vector3(),focus=new T.Vector3()
  let summit=false
  function board(){
    boat.add(hero)
    hero.position.set(.76,1.38,-1.16)
    hero.rotation.y=2.32
    hero.scale.setScalar(.66)
    plaza.visible=false
    port=null
    report(null)
  }
  board()
  function publish(){
    report({port,choice,summit,correct:ports.indexOf(port)%2?1:-1})
  }
  function land(p){
    port=p;choice=0;x=0;z=9;vx=vz=0;goal=null;summit=false
    plaza.visible=true
    plaza.position.set(p.x,p.id==='contact'?-24:0,p.z)
    plaza.rotation.y=p.x>0?-.8:.8
    plaza.add(hero)
    hero.position.set(0,1.06,9);hero.scale.setScalar(1);hero.rotation.y=0
    publish()
  }
  function walkTo(side){
    goal=[]
    if(z<3.6)goal.push([5.25,4])
    if(side===0){
      if(z>7.32)goal.push([0,6.5])
      goal.push([x<3?1.6:4,4.1],[5.25,4.1],[5.25,-3.1])
    }else{
      if(z<5.8)goal.push([1.5,4],[1.5,6.25])
      goal.push([side*3.22,6.12])
    }
  }
  function update(dt,t,held,stick,blocked,reduced){
    if(!port){animate(0,0,t);return}
    let dx=Number(!!(held.KeyD||held.ArrowRight))-Number(!!(held.KeyA||held.ArrowLeft))+stick[0]
    let dz=Number(!!(held.KeyS||held.ArrowDown))-Number(!!(held.KeyW||held.ArrowUp))-stick[1]
    if(dx||dz)goal=null
    if(goal){
      dx=clamp(goal[0][0]-x,-1,1);dz=clamp(goal[0][1]-z,-1,1)
      if(hypot(dx,dz)<.17){goal.shift();if(!goal.length)goal=null}
    }
    const gain=blocked?0:4.4/Math.max(1,hypot(dx,dz))
    const blend=1-Math.exp(-dt*15)
    vx+=(dx*gain-vx)*blend;vz+=(dz*gain-vz)*blend
    if(blocked)vx=vz=0
    const oldX=x,oldZ=z
    z=clamp(z+vz*dt,x>4.84?-3.45:3.59,x>4.12?4.54:Math.abs(x)>1.24?7.32:9.94)
    x=clamp(x+vx*dt,z<3.59?4.86:-4.12,z>7.32?1.24:z>4.54?4.12:5.68)
    if(z>7.32)x=Math.max(-1.24,x)
    if(hypot(Math.abs(x)-3.22,z-5.29)<.61){
      if(hypot(Math.abs(oldX)-3.22,z-5.29)>=.61)x=oldX
      else z=oldZ
    }
    if(summit!==(z<-2.62)){summit=z<-2.62;publish()}
    const distance=hypot(x-oldX,z-oldZ)
    phase+=distance*3.95
    if(distance>.001){
      const delta=Math.atan2(x-oldX,z-oldZ)-hero.rotation.y
      hero.rotation.y+=Math.atan2(sin(delta),cos(delta))*blend
    }
    const height=1.09+clamp((4.2-z)*.368,0,2.78)*(x>4.64?1:0)
    hero.position.set(x,height,z)
    shadow.position.set(x,height-.012,z)
    animate(phase,reduced?0:Math.min(1,distance/(dt||1)/3),t)
    const hit=hypot(Math.abs(x)-3.22,z-6.12)<.92?Math.sign(x):0
    if(hit&&choice!==hit&&choice!==(ports.indexOf(port)%2?1:-1)){choice=hit;publish()}
    chests.forEach((chest,i)=>{
      const side=i?1:-1
      chest.position.set(side*3.22,1.09,5.29)
      chest.children[1].rotation.x+=((choice===side?-1.24:0)-chest.children[1].rotation.x)*blend
      chest.children[2].position.y=1.06+.09*sin(t*2.6+i)
      chest.children[2].rotation.y=t*1.3
    })
  }
  function frame(cam,target,aspect){
    const a=plaza.rotation.y,zoom=aspect<.8?8.8:7.6
    const hike=T.MathUtils.smoothstep(6-z,0,6)
    const follow=x*(.45+.55*hike)
    dest.set(follow+2.5*hike,hero.position.y+3.56+2*hike,z+zoom).applyAxisAngle(T.Object3D.DEFAULT_UP,a).add(plaza.position)
    focus.set(follow,hero.position.y+.79,z-1.08).applyAxisAngle(T.Object3D.DEFAULT_UP,a).add(plaza.position)
    cam.copy(dest);target.copy(focus)
  }
  return {land,board,walkTo,update,frame,get active(){return !!port}}
}

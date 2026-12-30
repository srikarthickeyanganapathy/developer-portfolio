import {fracturedSlab,lightHalo} from './detail'
import * as T from 'three/webgpu'
import {wgslFn,uniform,positionWorld,cameraPosition,positionGeometry,instanceIndex,float} from 'three/tsl'

const skyDensity=wgslFn(`
fn density(p:vec3<f32>,eye:vec3<f32>,t:f32)->f32{
  let dir=normalize(p-eye);
  if(dir.y<.005 || dir.y>.78){return 0.;}
  var extinction=0.;
  for(var i=0;i<9;i++){
    let s=eye+dir*(28.+f32(i)*6.)+vec3f(t*.92,0.,t*.32);
    let noise=sin(s.x*.22+s.z*.17)+.6*sin(s.z*.39-s.x*.32)+.32*cos(s.x*.8+s.y);
    let cloud=smoothstep(.12,.96,noise-abs(s.y-19.)*.19+.4);
    extinction+=cloud*.18;
  }
  return (1.-exp(-extinction))*.74;
}`)
const caustics=wgslFn(`
fn seabed(p:vec3<f32>,clock:f32)->vec3<f32>{
  let q=p.xz*.63;
  let a=q+sin(q.yx*1.2+clock*.7)*.49;
  let b=abs(sin(a.x+sin(a.y*1.83))+cos(a.y+clock*.46));
  let c=abs(sin(1.13*a.x-clock*.29)+cos(1.08*a.y+.68));
  let light=pow(1.-min(1.,min(b,c)),8.);
  return vec3f(.013,.28,.36)+light*vec3f(.13,.43,.44);
}`)
const rise=wgslFn(`
fn bubbles(local:vec3<f32>,id:f32,t:f32)->vec3<f32>{
  let a=id*2.39996;
  let y=fract(t*(.044+.019*sin(a))+id*.614);
  let r=4.+fract(id*.279)*18.;
  let origin=vec3f(cos(a)*r+sin(t+a),y*25.-3.,sin(a)*r+cos(t+a));
  return origin+local*(.035+.063*fract(id*.31));
}`)
function bolt(a,b,level,points){
  if(!level){points.push(a,b);return}
  const m=a.clone().lerp(b,.5)
  m.x+=Math.sin(m.y*73.3)*a.distanceTo(b)*.18
  bolt(a,m,level-1,points);bolt(m,b,level-1,points)
  if(level===3)bolt(m,m.clone().add(new T.Vector3(2,-2,.5)),2,points)
}
export function atmosphere(scene,floor){
  const clock=uniform(0)
  const clouds=new T.MeshBasicNodeMaterial({transparent:true,side:T.BackSide,depthWrite:false,fog:false,color:0xfff7fa})
  clouds.opacityNode=skyDensity(positionWorld,cameraPosition,clock)
  const sky=new T.Mesh(new T.SphereGeometry(185,32,20),clouds)
  floor.material=new T.MeshBasicNodeMaterial()
  floor.material.colorNode=caustics(positionWorld,clock)
  const particleMat=new T.MeshBasicNodeMaterial({transparent:true,opacity:.51,depthWrite:false,color:0xc8ffff})
  particleMat.positionNode=rise(positionGeometry,float(instanceIndex),clock)
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,8,6),particleMat,225)
  bubbles.frustumCulled=false
  const points=[]
  bolt(new T.Vector3(-33,37,-247),new T.Vector3(-37,0,-247),6,points)
  const flash=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0xffefff,fog:false,transparent:true}))
  const gate=new T.Group()
  const slabs=[fracturedSlab(-1),fracturedSlab(1)]
  gate.add(...slabs)
  const bloom=lightHalo()
  const basalt=new T.MeshStandardMaterial({color:0x342552,roughness:.85})
  const crystal=new T.MeshStandardMaterial({color:0x9857f5,emissive:0x732cce,emissiveIntensity:1.8})
  for(const side of [-1,1])for(let j=0;j<8;j++){
    const h=8+Math.sin(j*5)*4+j*1.65
    const wall=new T.Mesh(new T.CylinderGeometry(1.55,2.8,h,6),basalt)
    wall.position.set(side*(8+2.64*j),h/2,-222+Math.sin(j)*2)
    gate.add(wall)
    const gem=new T.Mesh(new T.OctahedronGeometry(1.1),crystal)
    gem.scale.y=2.8;gem.position.copy(wall.position);gem.position.y=h+2.4
    const glow=new T.Sprite(bloom)
    glow.position.copy(gem.position);glow.scale.set(8,8,1)
    gate.add(gem,glow)
  }
  scene.add(sky,bubbles,flash,gate)
  return (t,camera,boat,dive,quality)=>{
    clock.value=t
    sky.position.copy(camera.position)
    sky.visible=dive<.2&&quality>.8
    gate.visible=Math.abs(boat.position.z+222)<76
    if(gate.visible){
      const fracture=Math.max(0,1-Math.abs(boat.position.z+222)/19)
      for(const slab of slabs)slab.children.forEach((shard,i)=>{
        const p=shard.userData.origin
        shard.position.copy(p).multiplyScalar(1+fracture*.33)
        shard.position.z+=fracture*Math.sin(i*47)*2
        shard.rotation.z=fracture*Math.cos(i*3)*.22
      })
    }
    bubbles.position.copy(boat.position)
    bubbles.visible=dive>.04
    flash.visible=gate.visible&&t>0
    flash.material.opacity=Math.pow(Math.max(0,Math.sin(t*1.3)),12)*.95
  }
}

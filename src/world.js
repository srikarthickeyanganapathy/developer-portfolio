import {effects} from './effects'
import {expedition} from './shore'
import {chartRenderer} from './chart'
import {inspection} from './inspection'
import {atmosphere} from './atmosphere'
import * as T from 'three/webgpu'
import {models} from './models'
import {ocean,waterHeight} from './water'
import {ports,byId,region,climb,dive} from './route'
const {sin,cos,atan2,abs,hypot,exp}=Math
const clamp=T.MathUtils.clamp
const turn=(from,to,t)=>from+atan2(sin(to-from),cos(to-from))*t
const point=(x,z)=>new T.Vector3(x,0,z)
export async function mountWorld(root,events,signal){
  await Promise.resolve()
  if(signal.aborted)return
  let renderer
  try{
    if(!navigator.gpu||location.search.includes('chart=1'))throw Error('Chart mode')
    renderer=new T.WebGPURenderer({alpha:true,antialias:true})
    renderer._getFallback=null
    await renderer.init()
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=1.04
  }catch{
    renderer=chartRenderer(root)
  }
  if(signal.aborted){renderer.dispose();return}
  const canvas=renderer.domElement
  root.prepend(canvas)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.15,290)
  scene.fog=new T.FogExp2(0xbdeaff,.015)
  const sun=new T.DirectionalLight(0xffdfab,2.22)
  const sunOffset=new T.Vector3(-45,55,23)
  sun.position.copy(sunOffset)
  scene.add(sun,new T.HemisphereLight(0xfffaff,0xb6cffa,1.73))
  const assets=models(),chart=!!renderer.paint
  const {group:boat,flag,flutter}=chart?{group:new T.Group()}:assets.ship()
  const sea=chart?new T.Group():ocean()
  const ridge=chart?new T.Mesh():assets.ridge()
  const outcrops=chart?new T.Group():assets.outcrops()
  scene.add(outcrops)
  const gardens=chart?new T.Group():assets.gardens()
  scene.add(gardens)
  ridge.position.z=-73
  ridge.material=ridge.material.clone()
  boat.scale.setScalar(.77)
  const islands=ports.slice(1).map(port=>{
    const mesh=chart?new T.Group():assets.island(port)
    mesh.position.set(port.x,0,port.z)
    mesh.rotation.y=port.x>0?-.8:.8
    mesh.userData.port=port
    return mesh
  })
  const dome=new T.Mesh(new T.SphereGeometry(12.4,32,18),new T.MeshBasicMaterial({color:0x91fff4,transparent:true,opacity:.19,depthWrite:false}))
  dome.position.copy(islands.at(-1).position);dome.position.y=-24
  const floor=new T.Mesh(new T.PlaneGeometry(260,230),new T.MeshStandardMaterial({color:0x339dba}))
  floor.rotation.x=-Math.PI/2;floor.position.set(0,-27,-482)
  scene.add(floor)
  const weather=chart?null:atmosphere(scene,floor)
  const topCamera=new T.OrthographicCamera(-20,20,20,-20,.1,150)
  const clay=new T.MeshStandardMaterial({color:0xeed1b6,roughness:.85,side:T.DoubleSide})
  let mode='Chase',cockpit=0
  events.ready(!!renderer.paint)
  scene.add(...islands,sea,ridge,boat,dome)
  if(!chart){
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFShadowMap
    sun.castShadow=true
    sun.shadow.mapSize.set(1536,1536)
    Object.assign(sun.shadow.camera,{left:-28,right:28,bottom:-28,top:28,near:1,far:135})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias=-.00032;sun.shadow.normalBias=.034
    scene.add(sun.target)
  }
  const shore=chart?null:expedition(scene,boat,assets,events.quest)
  const inspect=inspection(root,canvas,camera,chart,events.inspect)
  const pipeline=chart?null:effects(renderer,scene,camera)
  const pins=[...root.querySelectorAll('[data-port]')]
  const readout=root.querySelector('.speed')
  const needle=root.querySelector('.needle'),depth=root.querySelector('.depth')
  const foam=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({color:0xe9ffff}),96)
  const fish=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffc141}),45)
  const flock=new T.Group()
  const wingShape=new T.BufferGeometry()
  wingShape.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.46,.2,0,.56,.1,0,.46,.2,0,.56,.1,0,1.13,.06,0],3))
  const wingMat=new T.MeshBasicMaterial({color:0x536278,side:T.DoubleSide})
  for(let j=0;j<14;j++){
    const wing=new T.Mesh(wingShape,wingMat)
    wing.scale.x=j%2?1:-1
    flock.add(wing)
  }
  scene.add(flock)
  const dummy=new T.Object3D()
  foam.frustumCulled=fish.frustumCulled=false
  scene.add(foam,fish)
  let x=0,z=0,yaw=.54,orbit=0,look=1.11,tilt=0,speed=0,bank=0
  let resetCamera=false,previousLevel=0
  let dock=byId.home,auto=null,near='',lastRegion='',frame,last=performance.now(),elapsed=0
  let heave=0,pitch=0,roll=0,helm=0,crew=false,chosen=1
  let held={},stick=[0,0],drag=null,travel=0,overhead=0,blocked=false
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let quality=Math.min(1.5,devicePixelRatio),samples=0,seconds=0
  function resize(){
    camera.aspect=root.clientWidth/root.clientHeight
    camera.fov=camera.aspect<.84?60:48
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(quality)
    renderer.setSize(root.clientWidth,root.clientHeight)
  }
  const observer=new ResizeObserver(resize);observer.observe(root);resize()
  if(camera.aspect<.84)look=.94
  const blur=()=>{held={};stick=[0,0];drag=null;inspect.cancel()}
  function arrive(port){
    auto=null;dock=port;speed=0;orbit=0;near=''
    const playable=port.project!==undefined
    events.near(null);events.arrive(port,playable)
    if(playable){
      blur();mode='Chase';tilt=0
      inspect.enter(islands[ports.indexOf(port)-1])
    }
  }
  function explore(){
    if(!shore||!dock||dock===byId.home)return
    inspect.exit()
    blur();mode='Chase';orbit=tilt=0;blocked=false
    shore.land(dock)
  }
  function go(port){
    inspect.exit()
    if(shore?.active)shore.board()
    blur();orbit=tilt=0;blocked=false
    const tx=port.x*.39,tz=port.z+(port.x?7:0)
    const distance=hypot(tx-x,tz-z)
    if(distance<.6||reduced){resetCamera=true;x=tx;z=tz;arrive(port);return}
    const points=[point(x,z)]
    if(abs(tz-z)>20){
      const dir=Math.sign(tz-z)
      points.push(point(0,z+dir*8))
      if(abs(tz-z)>52)points.push(point(0,tz-dir*17))
    }
    points.push(point(tx,tz))
    auto={port,path:new T.CatmullRomCurve3(points),age:0,duration:Math.min(12,2.9+distance*.032),distance}
    dock=null
    events.start(port);events.near(null)
  }
  function manual(){
    if(shore?.active||inspect.active)return
    if(dock||auto){dock=null;auto=null;events.start(null)}
  }
  function key(e){
    if(inspect.active){
      if(!blocked)inspect.key(e)
      return
    }
    if(shore?.active&&e.code==='KeyE'&&!blocked){events.details(dock.id);return}
    if(e.code==='KeyE'&&e.type==='keydown'&&!blocked&&!auto&&!e.repeat&&!e.ctrlKey&&!e.metaKey){
      const destination=near?byId[near]:dock===byId.home?byId.about:dock
      if(destination)go(destination)
      return
    }
    if(crew&&e.code==='Enter'&&e.type==='keydown'&&!blocked&&!e.target.closest('input,textarea,button,a')){
      go(ports[chosen]);return
    }
    if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))return
    if(e.type==='keyup'){delete held[e.code];return}
    if(crew&&!blocked&&e.code.startsWith('Arrow')){
      e.preventDefault()
      if(e.code==='ArrowLeft'||e.code==='ArrowRight')held[e.code]=true
      else if(!e.repeat){
        chosen=1+(chosen-1+(e.code==='ArrowUp'?1:-1)+ports.length-1)%(ports.length-1)
        events.select(ports[chosen])
      }
      return
    }
    if(blocked||e.target.closest('input,textarea')||e.ctrlKey||e.metaKey)return
    if(e.code==='Space'&&e.target.closest('button,a'))return
    e.preventDefault();manual();held[e.code]=true
  }
  function down(e){
    if(blocked||auto||shore?.active)return
    if(inspect.active)return inspect.down(e)
    drag={x:e.clientX,y:e.clientY,orbit,tilt}
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e){
    if(inspect.active)return inspect.move(e)
    if(!drag)return
    orbit=drag.orbit-(e.clientX-drag.x)*.007
    tilt=clamp(drag.tilt+(e.clientY-drag.y)*.025,-2,8)
  }
  function up(e){
    if(inspect.active)return inspect.up(e)
    if(!renderer.paint&&mode==='Chase'&&drag&&hypot(e.clientX-drag.x,e.clientY-drag.y)<6){
      const ray=new T.Raycaster()
      ray.setFromCamera(new T.Vector2(e.clientX/root.clientWidth*2-1,1-e.clientY/root.clientHeight*2),camera)
      const hit=ray.intersectObjects(islands,false)[0]
      if(hit&&hit.distance<80)go(hit.object.userData.port)
    }
    drag=null
  }
  function wheel(e){
    if(!inspect.active||blocked||chart)return
    e.preventDefault()
    inspect.zoom(exp(clamp(e.deltaY*(e.deltaMode?16:1)*.0014,-.32,.32)))
  }
  const listeners=[[canvas,'wheel',wheel],[window,'keydown',key],[window,'keyup',key],[window,'blur',blur],
    [canvas,'pointerdown',down],[canvas,'pointermove',move],[canvas,'pointerup',up],[canvas,'pointercancel',blur]]
  listeners.forEach(([el,name,fn])=>el.addEventListener(name,fn))
  const target=new T.Vector3(),camPos=new T.Vector3(),marker=new T.Vector3()
  function update(now){
    if(document.hidden||blocked&&root.clientWidth<=640){
      last=now
      frame=requestAnimationFrame(update)
      return
    }
    const dt=Math.max(0,Math.min(.15,(now-last)/1000));last=now
    elapsed+=dt
    // Reduce fragment work when sustained frame times exceed 33 ms.
    seconds+=dt;samples++
    if(seconds>2){
      if(samples/seconds<48&&quality>.76){
        quality=Math.max(.75,quality*.86)
        resize()
      }
      seconds=samples=0
    }
    const t=reduced?0:elapsed
    const ease=k=>reduced?1:1-exp(-dt*k)
    if(crew)orbit+=dt*1.8*((held.ArrowLeft?1:0)-(held.ArrowRight?1:0))
    const prevX=x,prevZ=z
    if(auto){
      auto.age+=dt
      const u=Math.min(1,auto.age/auto.duration)
      const p=auto.path.getPointAt(u*u*u*(10+u*(-15+6*u)))
      x=p.x;z=p.z
      if(hypot(x-prevX,z-prevZ)>.0001)yaw=turn(yaw,atan2(prevX-x,prevZ-z),ease(5))
      if(u===1)arrive(auto.port)
    }else if(!blocked&&!dock){
      const right=Number(!!(held.KeyD||(!crew&&held.ArrowRight)))-Number(!!(held.KeyA||(!crew&&held.ArrowLeft)))+stick[0]
      const forward=Number(!!(held.KeyW||held.ArrowUp))-Number(!!(held.KeyS||held.ArrowDown))+stick[1]
      speed+=((held.Space?24:13)*forward-speed)*ease(3)
      helm+=(right-helm)*ease(7)
      yaw-=helm*dt*1.53
      bank+=(right*.16-bank)*ease(4)
      x-=sin(yaw)*speed*dt;z-=cos(yaw)*speed*dt
      if(!crew&&(forward||right)){orbit*=1-ease(2.6);tilt*=1-ease(2)}
      if(abs(z+73)<24){
        const width=5+Math.max(0,abs(z+73)-11)*2
        x=clamp(x,-width,width)
      }
      x=clamp(x,-43,43);z=clamp(z,-515,22)
      let nearest=''
      for(const port of ports.slice(1)){
        const dx=x-port.x,dz=z-port.z,d=hypot(dx,dz)
        if(d<11.4){x=port.x+11.4*dx/d;z=port.z+11.4*dz/d}
        if(d<17)nearest=port.id
        if(port.project!==undefined&&d<14&&hypot(prevX-port.x,prevZ-port.z)>=14){
          go(port);nearest='';break
        }
      }
      if(near!==nearest){near=nearest;events.near(byId[near])}
    }
    shore?.update(dt,t,held,stick,blocked,reduced)
    if(dock)yaw=turn(yaw,dock.x?atan2(x-dock.x,z-dock.z):.54,ease(3.6))
    if(dock||auto)bank*=1-ease(4)
    const progress=dive(z),diving=progress*progress*(3-2*progress),level=climb(z)-24*diving,home=dock===byId.home
    const zone=region(z)
    if(zone!==lastRegion){events.region(zone);lastRegion=zone}
    const amount=clamp(hypot(x-prevX,z-prevZ)/Math.max(dt,.001)/14,0,1)
    travel+=(amount-travel)*ease(3)
    const knots=(hypot(x-prevX,z-prevZ)*1.944/Math.max(dt,.001)).toFixed(1)
    if(readout.textContent!==knots)readout.textContent=knots
    const sample=(a,b)=>waterHeight(x+a*cos(yaw)+b*sin(yaw),z-a*sin(yaw)+b*cos(yaw),t)-climb(z)
    const fore=sample(0,-1.45),aft=sample(0,1.45),port=sample(-.95,0),starboard=sample(.95,0)
    heave+=((fore+aft+port+starboard)*.25*(1-diving)-heave)*ease(5.6)
    pitch+=(Math.atan2(fore-aft,2.9)*(1-diving)-pitch)*ease(4)
    roll+=(Math.atan2(starboard-port,1.9)*(1-diving)-roll)*ease(3.7)
    boat.position.set(x,level+heave,z)
    boat.rotation.set(pitch-.22*Math.sin(diving*Math.PI),yaw,bank+roll,'YXZ')
    if(!chart){
      flutter(t,reduced?0:dt)
      const vertices=flag.geometry.attributes.position
      for(let i=0;i<vertices.count;i++)vertices.setZ(i,(.78+vertices.getX(i))*.145*sin(6*vertices.getX(i)-t*5))
      vertices.needsUpdate=true
      sea.userData.tick(x,z,yaw,t,travel)
    }
    depth.style.opacity=clamp(-camera.position.y/5,0,1)
    root.style.setProperty('--new-world',clamp((-z-209)/27,0,1))
    scene.fog.color.setRGB(.92-.9*diving,.78-.45*diving,.71-.14*diving)
    scene.fog.density=.009+diving*.009
    const harbourView=T.MathUtils.smoothstep(abs(look),.52,1.03)*(1-T.MathUtils.smoothstep(abs(z),0,18))
    const submerge=Math.max(harbourView,T.MathUtils.smoothstep(abs(z+73),70,99))
    ridge.position.y+=(-26*submerge-ridge.position.y)*(frame?ease(4):1)
    ridge.visible=abs(z+73)<99
    if(ridge.position.y<-24)ridge.visible=false
    outcrops.visible=z>-98
    gardens.visible=z<-192&&z>-448
    for(const island of islands){
      const dist=abs(island.position.z-z)
      if(island.userData.rotor)island.userData.rotor.rotation.z=.64+t*.33
      island.visible=dist<92
      island.castShadow=dist<32
      if(island.visible&&island.userData.port.project!==undefined&&!blocked){
        island.userData.update?.(t,reduced?0:dt,inspect.mesh===island)
      }
      island.position.y=(island.userData.port.id==="contact"?-24:0)-Math.max(0,dist-72)*.7
    }
    dome.visible=diving>0
    root.parentElement.style.setProperty('--ship-x',x)
    root.parentElement.style.setProperty('--ship-z',z)
    flock.visible=diving===0
    flock.children.forEach((wing,j)=>{
      const index=Math.floor(j/2)
      wing.position.set(-20+17*sin(t*.12+index*.59),8.5+sin(index*34)*2.5,z-11-index*1.8)
      wing.rotation.z=wing.scale.x*.21*sin(t*2.7+index*17)
      wing.rotation.y=look
    })
    needle.style.transform='rotate('+yaw+'rad)'
    for(let i=0;i<96;i++){
      const q=(i*.618+t*(.54+travel*.4))%1
      const side=(i%2?1:-1)*(1.14+q*(1.4+travel*1.7))
      const behind=q*(3.4+travel*6)-1.55
      dummy.position.set(x+side*cos(yaw)+behind*sin(yaw),level+.1+sin(q*3.14)*(.12+.37*travel)*sin(i*4),z-side*sin(yaw)+behind*cos(yaw))
      dummy.scale.setScalar((1-q)*(.12+.12*travel)+.04);dummy.updateMatrix();foam.setMatrixAt(i,dummy.matrix)
    }
    foam.visible=diving<.5&&!shore?.active;foam.instanceMatrix.needsUpdate=true
    fish.visible=diving>0
    if(fish.visible){
      for(let i=0;i<45;i++){
        dummy.position.set(23*sin(i*.91+t*.28),level+4+6*sin(i*13+t*.6),z-17+12*cos(i*57))
        dummy.scale.set(.59,.22,.14);dummy.updateMatrix();fish.setMatrixAt(i,dummy.matrix)
      }
      fish.instanceMatrix.needsUpdate=true
    }
    const direction=auto?atan2(auto.path.points[0].x-auto.path.points.at(-1).x,auto.path.points[0].z-auto.path.points.at(-1).z):yaw
    look=turn(look,(home?(camera.aspect<.84?.94:1.16):direction)+orbit,ease(auto?3.8:4.6))
    overhead+=((auto?1:0)-overhead)*ease(3)
    const opening=home&&!reduced&&!orbit?Math.max(0,1-elapsed/2.15)**3:0
    const radius=(camera.aspect<.84?17:14.8)+overhead*5+(home?0:1)+opening*4
    const height=(home?4.68:7.3)+overhead*6+tilt
    camPos.set(x+radius*sin(look)+opening*8,height+level-2.1*opening,z+radius*cos(look))
    camPos.y=Math.max(camPos.y,climb(camPos.z)+4-24*diving)
    if(abs(z+73)<43)camPos.y+=Math.max(0,1-abs(z+73)/43)*overhead*6
    const focus=home?0:4+overhead*2
    target.set(x-focus*sin(look),level+(home?3.68:2.48),z-focus*cos(look))
    if(home){
      // Truck the chase rig sideways, keeping the harbour and mast in separate thirds.
      const shift=Math.min(3.3,camera.aspect*2.1)*Math.cos(orbit)
      for(const p of [camPos,target]){
        p.x+=shift*cos(look);p.z-=shift*sin(look)
      }
    }
    if(!frame||resetCamera){camera.position.copy(camPos);marker.copy(target)}
    if(dock && !home && camera.aspect>1.2 && blocked){
      target.x+=6*cos(look);target.z-=6*sin(look)
    }
    // Move the camera rig with the vessel before damping the relative offset.
    if(frame&&!resetCamera){
      camera.position.x+=x-prevX;camera.position.z+=z-prevZ
      camera.position.y+=level-previousLevel
      marker.y+=level-previousLevel
      marker.x+=x-prevX;marker.z+=z-prevZ
    }
    previousLevel=level
    cockpit+=((mode==='Helm'?1:0)-cockpit)*ease(5)
    if(cockpit>.001){
      camPos.lerp(new T.Vector3(x-sin(look)*1.23,level+3.07+heave,z-cos(look)*1.23),cockpit)
      target.lerp(new T.Vector3(x-sin(look)*16,level+.38+pitch*4,z-cos(look)*16),cockpit)
    }
    if(shore?.active)shore.frame(camPos,target,camera.aspect)
    if(inspect.active&&!chart)inspect.frame(camPos,target)
    camera.position.lerp(camPos,ease(5.4))

    if(mode==='Helm')events.helm(helm)
    if(!shore?.active&&!inspect.active)for(const port of ports.slice(1)){
      const dist=hypot(camera.position.x-port.x,camera.position.z-port.z)
      if(dist<14)camera.position.y=Math.max(camera.position.y,(port.id==="contact"?-17:7)+(14-dist)*.85)
    }
    resetCamera=false;marker.lerp(target,ease(5.4))
    camera.lookAt(marker);camera.updateMatrixWorld()
    inspect.project(blocked)
    for(let i=0;i<pins.length;i++){
      const p=ports[i+1],pin=pins[i]
      const v=new T.Vector3(p.x,p.id==='contact'?-13:p.id==='about'?12:10.4,p.z).project(camera)
      const visible=!inspect.active&&!shore?.active&&v.z<1&&v.z>0&&(abs(v.x)<.95||(home&&chart&&i<2))&&abs(v.y)<.78&&hypot(p.x-x,p.z-z)<65&&!blocked&&!auto
      pin.hidden=!visible
      if(visible)pin.style.transform='translate(-50%,-100%) translate('+clamp((v.x+1)*root.clientWidth*.5,75,root.clientWidth-75)+'px,'+(home&&camera.aspect<1.25?root.clientHeight*.33:Math.max(129,(1-v.y)*root.clientHeight*.5))+'px)'
    }
    boat.visible=!shore?.active&&cockpit<.68
    if(renderer.paint){
      renderer.paint({x,z,yaw,t,blocked,auto,home,orbit,project:inspect.mesh?.userData.port})
    }else{
      const anchor=shore.active||inspect.active?dock:boat.position
      sun.target.position.set(anchor.x,level,anchor.z)
      sun.position.copy(sun.target.position).add(sunOffset)
      weather(t,camera,boat,diving,quality)
      const overheadMode=mode==='Top'||mode==='Clay'
      if(overheadMode){
        const h=mode==='Clay'?10:27
        topCamera.left=-h*camera.aspect;topCamera.right=h*camera.aspect
        topCamera.top=h;topCamera.bottom=-h
        topCamera.position.set(x+(mode==='Clay'?12:0),level+36,z+(mode==='Clay'?17:0))
        topCamera.up.set(0,0,-1)
        topCamera.lookAt(boat.position);topCamera.updateProjectionMatrix()
        pins.forEach(pin=>{pin.hidden=true})
      }
      scene.background=mode==='Clay'?new T.Color(0xbfbbb5):null
      if(mode==='Clay'){foam.visible=false;fish.visible=false;flock.visible=false;floor.visible=false}
      else floor.visible=true
      scene.overrideMaterial=mode==='Clay'?clay:null
      sea.visible=mode!=='Clay'&&!(diving>.8&&overheadMode)
      if(overheadMode)renderer.render(scene,topCamera)
      else pipeline.draw(t)
    }
    frame=requestAnimationFrame(update)
  }
  update(last)
  return {
    scan:inspect.focus,leave:inspect.exit,
    view(value){mode=value;orbit=0;if(mode==='Helm'&&dock===byId.home)manual()},
    crew(value){crew=value;blur();events.select(value?ports[chosen]:null)},
    explore,board(){blur();shore?.board()},choose(side){shore?.walkTo(side)},
    go,skip(){if(auto){resetCamera=true;const p=auto.port;x=p.x*.39;z=p.z+(p.x?7:0);arrive(p)}},
    steer(a,b){if(a||b)manual();stick=[a,b]},
    pause(value){blocked=value;blur();speed=0;if(value)inspect.project(true)},
    destroy(){
      cancelAnimationFrame(frame);observer.disconnect()
      listeners.forEach(([el,name,fn])=>el.removeEventListener(name,fn))
      const resources=new Set(assets.rigResources)
      scene.traverse(o=>{
        for(const resource of [o.geometry,o.material,o.material?.map,o.material?.normalMap,o.material?.roughnessMap])if(resource)resources.add(resource)
        if(o.isInstancedMesh)o.dispose()
      })
      resources.forEach(resource=>resource.dispose())
      pipeline?.dispose();clay.dispose();sea.userData.clean?.();sun.shadow.dispose();assets.grainMap.dispose();assets.gradient.dispose();renderer.dispose();canvas.remove()
    }
  }
}

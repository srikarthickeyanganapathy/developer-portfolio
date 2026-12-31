import {bakeOcclusion} from './detail'
import {rigFactory} from './rigs.js'
import {texture,attribute,mix} from 'three/tsl'
import {timber,crag} from './surfaces'
import {vec3,output,diffuseColor,normalWorld,positionWorld,cameraPosition,wgslFn,positionGeometry,normalLocal} from 'three/tsl'
import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const cream=0xffecc2, wood=0x753722, gold=0xffad21, red=0xe32f2a, ink=0x20203c, leaf=0x57b735
const up=new T.Vector3(0,1,0)
export function models(){
  const gradient=new T.DataTexture(new Uint8Array([70,135,208,255]),4,1,T.RedFormat)
  gradient.needsUpdate=true
  const relief=new Uint8Array(128*128*4),rough=relief.slice()
  for(let i=0;i<128*128;i++){
    const grain=Math.sin(i%128*.91+Math.sin(i/128*.14)*3)+Math.sin(i*.47)
    relief.set([128+9*grain,128+4*grain,254,255],4*i)
    rough.set([204,208+grain*19,208,255],4*i)
  }
  function surface(data){
    const map=new T.DataTexture(data,128,128)
    map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
    return map
  }
  const paint=wgslFn(`
    fn paintSurface(base:vec3<f32>,lit:vec3<f32>,n:vec3<f32>,eye:vec3<f32>)->vec4<f32>{
      let light=dot(n,normalize(vec3f(-.75,.8,.25)));
      let band=.42+.42*smoothstep(-.18,-.09,light)+.36*smoothstep(.48,.56,light);
      let rim=pow(1.-abs(clamp(dot(n,normalize(eye)),-1.,1.)),4.);
      let pigment=base*band*mix(vec3f(.72,.77,1.),vec3f(1.,.94,.79),smoothstep(-.25,.3,light));
      let highlight=rim*vec3f(.78,.57,.34)*smoothstep(.14,.6,light);
      return vec4f(mix(lit,pigment+highlight,.57*(1.-smoothstep(18.,70.,length(eye)))),1.);
    }`)
  const toon=new T.MeshStandardNodeMaterial({vertexColors:true,side:T.DoubleSide,normalMap:surface(relief),roughnessMap:surface(rough),roughness:.94})
  toon.outputNode=paint(diffuseColor.rgb,output.rgb,normalWorld,cameraPosition.sub(positionWorld))
  toon.normalScale.set(.27,.27)
  const grainMap=timber()
  const grain=texture(grainMap,attribute('grainUV','vec2')).rgb
  toon.colorNode=mix(vec3(1),grain,attribute('timber','float'))
  const lumber=new Set([wood,0x873815,0xb22824,0xc94120,0xc98343,0xe29c53,0xb16b39,0xb8733f,0xd69254,0xbf7942,0xcf8a4a,0x905335,0xa56436])
  const parts=[]
  function part(geometry,color,x,y,z){
    const mesh=new T.Mesh(geometry,toon)
    mesh.position.set(x,y,z)
    const c=new T.Color(color)
    const colors=new Float32Array(geometry.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
    geometry.setAttribute('color',new T.BufferAttribute(colors,3))
    const p=geometry.attributes.position,uv=geometry.attributes.uv,uvs=new Float32Array(p.count*2)
    const isWood=lumber.has(color)
    if(isWood){
      const horizontal=geometry.parameters?.width>geometry.parameters?.height
      const hull=color===0xb22824||color===0xc94120||color===0x873815
      for(let i=0;i<p.count;i++){
        uvs[i*2]=(horizontal?p.getX(i)*.5:hull?uv.getX(i)*5:p.getY(i)*.72)+z*2.5
        uvs[i*2+1]=(horizontal?p.getZ(i)+p.getY(i):hull?p.getY(i):uv.getX(i))+x*.37
      }
    }
    geometry.setAttribute('grainUV',new T.BufferAttribute(uvs,2))
    geometry.setAttribute('timber',new T.BufferAttribute(new Float32Array(p.count).fill(Number(isWood)),1))
    parts.push(mesh)
    return mesh
  }
  function combine(){
    const pieces=parts.splice(0).map(m=>{
      m.updateMatrix()
      const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry

      return geo.applyMatrix4(m.matrix)
    })
    const mesh=new T.Mesh(mergeGeometries(pieces),toon)
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
  const box=(x,y,z,w,h,d,c)=>part(new T.BoxGeometry(w,h,d),c,x,y,z)
  const cyl=(x,y,z,top,bottom,h,c,n=24)=>part(new T.CylinderGeometry(top,bottom,h,n),c,x,y,z)
  const ball=(x,y,z,r,c)=>part(new T.SphereGeometry(r,12,9),c,x,y,z)
  const ring=(x,y,z,r,t,c)=>part(new T.TorusGeometry(r,t,6,32),c,x,y,z)
  function rod(a,b,r,c){
    const p=new T.Vector3(...a), q=new T.Vector3(...b), mid=p.clone().lerp(q,.5)
    const mesh=cyl(...mid.toArray(),r,r,p.distanceTo(q),c,6)
    mesh.quaternion.setFromUnitVectors(up,q.sub(p).normalize())
    return mesh
  }
  function sailTexture(){
    const canvas=document.createElement('canvas')
    canvas.width=1024;canvas.height=640
    const g=canvas.getContext('2d')
    for(let i=0;i<16;i++){
      g.save();g.translate(i*64,0)
      const wash=g.createLinearGradient(0,0,64,0)
      for(const [k,c] of [[0,'#d9bb8f'],[.1,'#f7eace'],[.6,'#fff9e8'],[1,'#f0dfc6']])wash.addColorStop(k,c)
      g.fillStyle=wash;g.fillRect(0,0,64,640);g.restore()
    }
    g.translate(573,307);g.scale(1.12,1.12)
    function oval(x,y,w,h,c,edge=0){
      g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2)
      g.fillStyle=c;g.fill()
      if(edge){g.strokeStyle='#442814';g.lineWidth=edge;g.stroke()}
    }
    for(const s of [-1,1]){
      g.save();g.rotate(s*.68)
      g.fillStyle='#fffdf0';g.fillRect(-364,-11,728,34)
      g.strokeStyle='#5c4022';g.lineWidth=5;g.strokeRect(-364,-11,728,34)
      for(const a of [-1,1])for(const b of [-1,1])oval(a*365,b*17,23,23,'#fffdf0',4)
      g.restore()
    }
    oval(0,102,111,98,'#fffef4',6)
    g.strokeStyle='#442814';g.lineWidth=5
    for(let x=-80;x<=80;x+=40){
      g.beginPath();g.moveTo(x,100);g.lineTo(x*.93,195-x*x*.005);g.stroke()
    }
    g.beginPath();g.moveTo(-102,139);g.quadraticCurveTo(0,202,102,139);g.stroke()
    oval(0,0,170,139,'#fffef5',6)
    for(const s of [-1,1])oval(s*73,-5,45,45,'#331e13')
    oval(0,59,16,15,'#331e13')
    oval(0,-102,135,91,'#ffc44e',6)
    g.fillStyle='#da3829';g.fillRect(-138,-127,276,29)
    oval(0,-94,234,16,'#ffce54',5)
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
    return map
  }
  function crew(){
    const hero=new T.Group(),torso=new T.Group(),limbs=[]
    hero.add(torso)
    const skin=0xe49359,teal=0x08666d,orange=0xe54c20,boots=0x492639
    // Short naval coat, belt, epaulettes and a windblown scarf.
    cyl(0,.71,0,.21,.32,.51,teal)
    cyl(0,.63,0,.29,.3,.087,boots)
    box(0,.63,.3,.115,.09,.04,gold)
    for(const s of [-1,1]){
      rod([s*.18,.97,.08],[s*.056,.68,.26],.026,cream)
      ball(s*.23,.94,0,.116,gold).scale.y=.4
      for(let j=0;j<3;j++)ball(s*.115,.71+j*.07,.21,.021,gold)
    }
    ball(0,.99,0,.265,orange).scale.y=.41
    ball(0,1.265,0,.333,skin).scale.z=.94
    ball(0,1.34,-.077,.365,0x342236)
    for(let j=0;j<11;j++){
      const a=j*.51-.96
      ball(.292*Math.cos(a),1.26+.042*Math.sin(j*7),-.258*Math.sin(a),.091,0x342236).scale.y=1.75
    }
    for(const s of [-1,1]){
      ball(s*.31,1.22,.025,.076,skin)
      ball(s*.126,1.26,.284,.048,ink).scale.set(.83,1.46,.6)
      ball(s*.116,1.281,.31,.015,cream)
      ball(s*.19,1.196,.247,.035,0xdc7054).scale.y=.6
      rod([s*.17,1.35,.24],[s*.09,1.345,.29],.014,ink)
      rod([0,1.146,.29],[s*.064,1.165,.284],.009,boots)
    }
    cyl(0,1.51,0,.45,.456,.044,ink,44)
    cyl(0,1.54,0,.45,.45,.021,gold,44)
    ball(0,1.55,0,.36,teal).scale.y=.59
    cyl(0,1.588,0,.35,.37,.066,orange)
    for(const s of [-1,1]){
      ring(s*.113,1.608,.342,.092,.021,gold)
      ball(s*.113,1.608,.344,.082,0x63cae5).scale.z=.35
    }
    box(0,.78,-.236,.4,.36,.18,wood)
    box(0,.88,-.346,.425,.13,.065,0xce7834)
    box(0,.8,-.38,.076,.1,.035,gold)
    torso.add(combine())
    for(const s of [-1,1]){
      cyl(0,-.11,0,.11,.102,.24,teal)
      cyl(0,-.241,0,.103,.103,.045,gold)
      ball(0,-.316,0,.084,skin)
      const arm=combine()
      arm.position.set(.273*s,.921,0);arm.rotation.z=s*.22
      torso.add(arm)
      cyl(0,-.135,0,.105,.094,.27,ink)
      cyl(0,-.31,0,.103,.084,.22,boots)
      cyl(0,-.25,0,.111,.111,.05,0xb85a30)
      ball(0,-.41,.045,.119,boots).scale.set(.92,.72,1.42)
      const leg=combine()
      leg.position.set(.131*s,.49,0)
      torso.add(leg);limbs.push({s,arm,leg})
    }
    const chests=[]
    for(const colour of [0x118cbe,0xe65a26]){
      const chest=new T.Group()
      box(0,.206,0,.86,.41,.56,wood)
      for(const s of [-1,1])box(s*.31,.207,0,.07,.43,.58,gold)
      box(0,.3,.297,.14,.19,.05,gold)
      chest.add(combine())
      cyl(0,0,.28,.286,.286,.86,colour).rotation.z=Math.PI/2
      for(const s of [-1,1])cyl(s*.31,0,.28,.3,.3,.071,gold).rotation.z=Math.PI/2
      const lid=combine();lid.position.set(0,.43,-.28)
      const jewel=new T.Mesh(new T.OctahedronGeometry(.19),new T.MeshStandardMaterial({color:colour,emissive:colour,emissiveIntensity:4}))
      jewel.scale.y=1.6
      chest.add(lid,jewel);chests.push(chest)
    }
    function animate(phase,weight,t){
      torso.position.y=.014*Math.sin(t*2.35)+weight*.058*Math.abs(Math.sin(phase))
      for(const {s,arm,leg} of limbs){
        leg.rotation.x=s*weight*Math.sin(phase)*.61
        arm.rotation.x=-.86*leg.rotation.x+.06*Math.cos(t*2+s)
      }
    }
    return {hero,animate,chests}
  }
  function ship(){
    const group=new T.Group()
    const layers=[[-.43,.51,.51,wood],[.07,.86,.81,0x873815],[.18,.9,.86,cream],[.63,1,.9,0xb22824],[.74,1.02,1,gold],[1.13,1.03,1.02,0xc94120],[1.21,1.04,1.03,cream],[1.31,1.05,1.04,wood],[1.36,1,1,0xe8ad61]]
    let last=-.55
    for(const [height,r,b,c] of layers){
      cyl(0,(height+last)/2,0,r,b,height-last,c,64).scale.set(1.42,1,2.66)
      last=height
    }
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24,x=1.45*Math.cos(a),z=2.71*Math.sin(a)
      if(i%2===0)cyl(x,1.55,z,.029,.038,.42,cream,8)
      for(const [y,c] of [[1.68,wood],[1.74,gold]])rod([x,y,z],[1.45*Math.cos(a+.131),y,2.71*Math.sin(a+.131)],.04,c)
      if(i%4===0){
        const normal=new T.Vector3(x,0,z*.31).normalize()
        for(const [r,c] of [[.192,cream],[.156,gold],[.117,ink]]){
          const m=cyl(x,.936,z,r,r,.28-r,c,28)
          m.quaternion.setFromUnitVectors(up,normal)
        }
      }
    }
    // Carved stern gallery, deck boards, gunwales and rope ladders.
    for(let i=-12;i<=12;i++)box(0,1.365,i*.2,2.8*Math.sqrt(1-(i/13)**2),.022,.187,i%2?0xc98343:0xe29c53)
    box(0,1.73,1.5,1.7,.72,1.22,wood)
    box(0,2.1,1.5,1.98,.13,1.44,gold)
    for(let i=-2;i<=2;i++){
      box(i*.32,1.79,2.13,.24,.41,.07,0xffe8a3)
      box(i*.32,1.79,2.18,.03,.41,.03,wood)
    }
    box(0,1.8,2.18,1.65,.038,.035,wood)
    for(const s of [-1,1]){
      for(let i=0;i<14;i++){
        const y=1.7+i*.276
        const x=s*1.34*(5.85-y)/4.15
        rod([x,y,-.47*(5.9-y)/4],[x,y,.47*(5.9-y)/4],.014,wood)
      }
      for(const z of [-.48,.48])rod([s*1.34,1.51,z],[0,5.89,0],.02,ink)
      rod([s*2.65,5.6,0],[0,6.16,0],.02,ink)
      rod([s*2.63,5.6,0],[s*1.12,1.56,1.5],.016,wood)
      for(const z of [-1.28,1.35]){
        const x=s*1.18
        cyl(x,1.96,z,.055,.065,.88,wood)
        cyl(x,2.37,z,.12,.12,.24,0xffe279)
        cyl(x,2.56,z,.014,.19,.15,ink)
      }
      for(let j=0;j<2;j++){
        const a=[s*.9,1.56,-1.81+j*.72],b=[s*.98,1.56,-1.09-j*.72]
        rod(a,b,.063,cream)
      }
    }
    cyl(0,3.92,0,.079,.134,5.76,wood)
    cyl(0,5.99,0,.37,.25,.29,wood)
    for(let k=0;k<10;k++)cyl(.33*Math.sin(k*.628),6.25,.33*Math.cos(k*.628),.017,.017,.32,ink,6)
    for(const y of [6.1,6.37])ring(0,y,0,.36,.03,gold).rotation.x=Math.PI/2
    cyl(0,6.85,0,.26,.26,.44,cream)
    cyl(0,7.19,0,0,.33,.33,red)
    cyl(0,7.61,0,.024,.04,.88,wood)
    ball(0,8.07,0,.075,gold)
    for(const y of [5.63,2.46])rod([-2.83,y,0],[2.83,y,0],.065,wood)
    // Bow and sun figurehead adapted from the supplied front view.
    cyl(0,1.26,-2.37,.57,.28,1.33,red)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      const spike=cyl(1.04*Math.sin(a),1.99+1.04*Math.cos(a),-2.62,.02,.37,.84,i%2?0xff7a13:0xf24911,16)
      spike.rotation.z=-a
    }
    for(const s of [-1,1]){
      ball(s*.69,2.51,-2.63,.224,gold)
      rod([s*.69,.39,-2.26],[-s*.69,1.39,-2.26],.084,cream)
      for(const y of [.4,1.35])ball(s*.69,y,-2.26,.132,cream)
    }
    const round=(x,y,z,r,c)=>part(new T.SphereGeometry(r,32,20),c,x,y,z)
    round(0,2,-2.77,.86,0xffbd12)
    for(const s of [-1,1]){
      round(s*.32,2.19,-3.54,.126,ink)
      round(s*.32+.025,2.224,-3.651,.037,0xffffff)
    }
    round(0,1.89,-3.53,.44,0xffe5a0).scale.set(1.38,.78,.63)
    round(0,2.07,-3.81,.12,0x472722).scale.set(1.2,.7,.65)
    let prev
    for(let i=-8;i<=8;i++){
      const p=[i*.049,1.76+.0022*i*i,-3.797+.00097*i*i]
      if(prev)rod(prev,p,.023,wood)
      prev=p
    }
    // Flared bronze stern outlet, steering fin and rear lateen rig.
    box(0,.16,2.66,.16,1.48,.85,wood)
    for(const [z,r,c] of [[2.78,.42,wood],[3.02,.38,0xa86333],[3.23,.41,wood],[3.29,.44,0xe9a455],[3.31,.33,ink]]){
      cyl(0,.86,z,r,r,.35,c,36).rotation.x=Math.PI/2
    }
    cyl(0,3.45,1.94,.045,.08,3.1,wood)
    rod([0,4.9,1.94],[0,7.61,0],.018,ink)
    for(const y of [2.39,4.73])rod([0,y,1.94],[0,y-.36,3.63],.04,wood)
    for(let i=0;i<12;i++){
      const x=(i-5.5)*.151
      cyl(x,2.34,2.14,.018,.021,.34,wood,8)
    }
    box(0,2.5,2.14,1.86,.055,.075,wood)
    for(let j=0;j<5;j++){
      const y=2.51+j*.47
      ring(0,y,1.94,.081,.016,gold).rotation.x=Math.PI/2
    }
    function aftPoint(u,v){
      const curve=Math.sin(v*Math.PI)
      return [.36*Math.sin(u*Math.PI)*curve,2.39+2.34*v-.36*u,1.94+1.69*u-.24*curve*u]
    }
    for(let i=1;i<6;i++){
      const seam=Array.from({length:11},(_,j)=>aftPoint(i/6,j/10))
      for(let k=1;k<seam.length;k++)rod(seam[k-1],seam[k],.013,0xc79969)
    }
    const aft=new T.PlaneGeometry(1,1,18,10),points=aft.attributes.position
    for(let i=0;i<points.count;i++){
      const u=points.getX(i)+.5,v=points.getY(i)+.5
      points.setXYZ(i,...aftPoint(u,v))
    }
    aft.computeVertexNormals()
    part(aft,cream,0,0,0)
    for(const s of [-1,1]){
      for(const [r,c] of [[.69,ink],[.62,cream],[.53,red],[.41,wood]]){
        cyl(s*(1.62-.25*r),.87,0,r,r,.105,c,40).rotation.z=Math.PI/2
      }
      rod([s*1.33,.95,-1.22],[s*1.28,1.62,-1.49],.09,cream)
      rod([s*1.03,.33,-2.91],[-s*1.03,1.48,-2.91],.094,cream)
      for(const y of [.33,1.48])for(const d of [-.08,.08])round(s*1.03,y+d,-2.91,.131,cream)
    }
    // Fine plank joints under the cream rubbing strake.
    for(let i=0;i<3;i++){
      const r=.895+i*.034
      cyl(0,.2+i*.145,0,r+.017,r+.017,.023,0x532725,64).scale.set(1.42,1,2.66)
    }
    for(const s of [-1,1]){
      for(let k=0;k<28;k++){
        const a=(k+.5)*Math.PI/28
        ball(s*1.49*Math.sin(a),1.27,2.73*Math.cos(a),.031,gold)
      }
      for(let k=0;k<12;k++){
        const a=k*Math.PI/6
        ball(s*1.595,.87+.524*Math.cos(a),.524*Math.sin(a),.04,gold)
      }
      box(s*1.633,.87,0,.05,.59,.112,cream)
      box(s*1.637,.6,0,.052,.066,.322,cream)
      box(s*.861,1.815,1.47,.056,.45,.86,0xffdb77)
      for(let k=0;k<5;k++)box(s*.9,1.815,1.08+k*.194,.04,.46,.037,wood)
    }
    for(let k=0;k<12;k++)box(0,2.184,.86+k*.113,1.89,.049,.106,k%2?0x9a3925:0xbc4524)
    const body=combine()
    const inkLine=new T.MeshBasicNodeMaterial({side:T.BackSide,color:0x321c24})
    inkLine.positionNode=positionGeometry.add(normalLocal.mul(.018))
    group.add(new T.Mesh(body.geometry,inkLine))
    group.add(body)
    const lamp=new T.MeshStandardMaterial({emissive:0xffb438,emissiveIntensity:5})
    const glass=new T.SphereGeometry(.107,12,8)
    for(const s of [-1,1])for(const z of [-1.28,1.35]){
      const bulb=new T.Mesh(glass,lamp)
      bulb.position.set(s*1.18,2.37,z);bulb.scale.set(1.26,1.33,1.26)
      group.add(bulb)
    }
    const sail=new T.PlaneGeometry(5.3,3.2,36,22)
    const pos=sail.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i), y=pos.getY(i)
      pos.setXYZ(i,x*(1+.048*Math.cos(y)),y+4.04-x*x*.025,-.64*Math.cos(y*.98)-.11)
    }
    sail.computeVertexNormals()
    const fabric=new T.MeshSSSNodeMaterial({side:T.DoubleSide,map:sailTexture(),roughness:.92})
    fabric.thicknessColorNode=vec3(.24,.17,.078)
    const cloth=new T.Mesh(sail,fabric)
    cloth.castShadow=true;group.add(cloth)
    const pennant=document.createElement('canvas')
    pennant.width=256;pennant.height=128
    const brush=pennant.getContext('2d')
    brush.fillStyle='#221e28';brush.fillRect(0,0,256,128)
    brush.strokeStyle=brush.fillStyle='#ffefd0';brush.lineWidth=7
    for(const side of [-1,1]){
      brush.beginPath();brush.moveTo(128+side*60,20);brush.lineTo(128-side*60,108);brush.stroke()
    }
    brush.beginPath();brush.arc(128,54,33,0,Math.PI*2);brush.fill()
    brush.fillRect(111,76,34,19)
    brush.fillStyle='#221e28'
    for(const x of [115,141]){
      brush.beginPath();brush.arc(x,53,10,0,Math.PI*2);brush.fill()
    }
    const banner=new T.CanvasTexture(pennant);banner.colorSpace=T.SRGBColorSpace
    const flag=new T.Mesh(new T.PlaneGeometry(1.35,.59,20,5),new T.MeshStandardMaterial({map:banner,side:T.DoubleSide}))
    flag.position.set(.68,7.66,0);group.add(flag)
    const rest=pos.array.slice(),vel=new Float32Array(pos.count)
    function flutter(t,delta){
      // Damped cloth with pinned spars, elastic neighbours and travelling wind.
      const h=Math.min(delta,.025)
      for(let i=37;i<pos.count-37;i++){
        const spring=pos.getZ(i+37)+pos.getZ(i-37)-2*pos.getZ(i)
        const pressure=5*Math.sin(3*t+pos.getX(i)*2.2+pos.getY(i)*1.6)
        vel[i]+=(pressure+spring*135+(rest[3*i+2]-pos.getZ(i))*74-vel[i]*7)*h
        pos.setZ(i,pos.getZ(i)+vel[i]*h)
      }
      pos.needsUpdate=true;sail.computeVertexNormals()
    }
    return {group,flag,flutter}
  }
  function palm(x,z,h){
    const bark=0x905335
    let base=[x,.58,z]
    for(let i=1;i<=11;i++){
      const u=i/11
      const tip=[x+.54*u*u,.58+u*(h-.58),z+.33*Math.sin(u*Math.PI)]
      rod(base,tip,.21-.066*u,i%2?bark:0xa56436)
      base=tip
    }
    for(let j=0;j<10;j++){
      const a=j*2.4,len=2.24+.45*Math.sin(j*17)
      const shape=new T.PlaneGeometry(1,1,6,10),points=shape.attributes.position
      for(let i=0;i<points.count;i++){
        const u=points.getY(i)+.5,v=points.getX(i)
        const spread=.84*v*Math.sin(Math.PI*u)**.65*(i%2?.9:1.04)
        points.setXYZ(i,len*u,u*(2+.48*Math.cos(j))-2.9*u*u-Math.abs(spread)*.65,spread)
      }
      shape.computeVertexNormals()
      part(shape,j%3===0?0x60bc28:j%3===1?0x19934c:0x368b1b,x+.54,h,z).rotation.y=a
    }
    for(let i=0;i<4;i++)ball(x+.54+.25*Math.cos(i*2),h-.24,z+.25*Math.sin(i*2),.18,wood)
  }
  function house(x,y,z,h,c){
    box(x,y+h/2,z,2.55,h,2.35,cream)
    cyl(x,y+h+.59,z,.06,2.24,1.45,c,4).rotation.y=Math.PI/4
    for(let tier=0;tier<5;tier++)cyl(x,y+h-.09+tier*.24,z,2.12-tier*.36,2.33-tier*.36,.23,c,4).rotation.y=Math.PI/4
    box(x-.79,y+h+.47,z-.42,.34,1.48,.39,0xaf5f45)
    box(x-.79,y+h+1.23,z-.42,.46,.17,.5,wood)
    for(const j of [-1,1]){
      box(x+j*1.2,y+h/2,z+1.19,.106,h,.11,wood)
      box(x+j*.77,y+h-.68,z+1.27,.038,.68,.04,cream)
      box(x+j*.77,y+h-.7,z+1.27,.52,.045,.05,cream)
      box(x+j*.77,y+h-1.06,z+1.24,.69,.13,.29,wood)
      box(x+j*.77,y+h-.99,z+1.3,.64,.1,.22,leaf)
    }
    box(x,y+h-.16,z+1.18,2.7,.16,.14,wood)
    box(x,y+.64,z+1.2,.62,1.3,.12,wood)
    ball(x+.19,y+.65,z+1.288,.055,gold)
    box(x,y+1.365,z+1.24,.86,.11,.18,wood)
    for(const s of [-1,1])box(x+.35*s,y+.64,z+1.24,.065,1.31,.14,0x593326)
    for(let j=0;j<3;j++)box(x,y+.047+j*.075,z+1.54-j*.12,1.04,.093,.34,0xb39570)
    for(const s of [-.77,.77]){
      box(x+s,y+h-.68,z+1.19,.48,.65,.1,0x255780)
      box(x+1.29,y+h-.68,z+s,.12,.62,.5,0x255780)
      box(x-1.29,y+h-.68,z+s,.12,.62,.5,0x255780)
    }
  }
  const rigResources=new Set(),buildRig=rigFactory(rigResources)
  function island({id,z:worldZ,project}){
    let rotor
    const reef=id==='contact'
    cyl(0,.04,0,8.4,9.7,1.4,reef?0xeba1b1:0xffd080,28)
    cyl(0,.75,0,7.2,7.9,.58,reef?0x52ced1:0x8ece40,24)
    for(let i=0;i<18;i++){
      const a=i*2.4
      const r=6+Math.sin(i*31)
      if(r*Math.cos(a)>3||r*Math.sin(a)>4)continue
      ball(r*Math.sin(a),1,r*Math.cos(a),.64+.44*Math.cos(i),reef?0xfa688b:i%2?leaf:0x269855)
    }
    for(const x of [-1.42,1.42])for(const z of [7,9.9])cyl(x,.58,z,.16,.18,1.55,wood)
    if(!reef){palm(-5,2,4.9);palm(7.12,-3.53,4.45);palm(-3,-4,5.8)}
    const exotic=worldZ<-222&&!reef
    if(!reef){
      for(let k=0;k<6;k++){
        const x=(k-2.5)*1.89,z=-5.35+Math.sin(k*4+worldZ)
        const h=2.7+Math.sin(k*9+worldZ)*1.35+(k===1?3.5:0)
        part(crag(1.86,h,worldZ+k),k%2?0x89685a:0x976f54,x,h*.5,z)
        ball(x,h,z,1.43,k%2?0x75ad36:0x5b9336).scale.y=.35
      }
      for(let i=0;i<45;i++){
        const a=i*2.4+worldZ,r=5.86+.79*Math.sin(i*9)
        const x=r*Math.sin(a),z=r*Math.cos(a)
        if(z>4.22&&Math.abs(x)<5)continue
        for(let j=0;j<5;j++){
          const b=j*2.4+i
          const blade=part(new T.OctahedronGeometry(.19),j%2?0x47812a:0x97bc32,x+.16*Math.cos(b),1.27,z+.16*Math.sin(b))
          blade.scale.set(.54,1.87,.31)
          blade.rotation.set(Math.sin(b)*.94,b,.45)
        }
        if(i%2===0)part(new T.IcosahedronGeometry(.115),i%4?0xffc644:0xff719d,x,1.54,z)
      }
    }
    for(let i=0;i<42;i++){
      const a=i*2.4,r=7.6+.45*Math.sin(i*71)
      const x=r*Math.sin(a),z=r*Math.cos(a)
      if(z>4.5&&Math.abs(x)<5.12)continue
      ball(x,.42,z,.55+.33*Math.sin(i*9),reef?0x99ffff:exotic?0x935792:0x966348).scale.y=1+.44*Math.sin(a)
      ball(x,1.02,z,.6+.3*Math.cos(i*9),reef?0xff4371:exotic?0xff94b5:i%2?0x2b8f3d:0x75b835).scale.y=.74
    }
    if(!reef){
      // Scatter in clusters, leaving the beach and pier open.
      for(let i=0;i<105;i++){
        const a=i*2.4+worldZ,r=7.32+.84*Math.sin(i*71)
        const x=r*Math.sin(a),z=r*Math.cos(a)
        if(z>4.5&&Math.abs(x)<5.12)continue
        const size=.21+.15*Math.sin(i*17)
        const tint=exotic?[0xea849d,0xfbb7a0,0xb84175]:[0x88ac37,0xb6d04e,0x37764c]
        part(new T.IcosahedronGeometry(size,0),tint[i%3],x,1.34+size,z).scale.set(1.4,.89,1)
        if(i%4===0){
          const rock=part(new T.DodecahedronGeometry(.29+size),i%3?0x926b56:0xc59371,x*1.15,.29,z*1.15)
          rock.scale.set(1.44,.61,1);rock.rotation.set(.31,i,.23)
        }
      }
    }
    const landmarkStart=parts.length
    if(exotic){
      for(const x of [-5,2]){
        rod([x,1,-2],[x,5,-2],.27,wood)
        for(let i=0;i<12;i++)ball(x+Math.sin(i*9)*1.32,5+Math.cos(i)*.83,-2+Math.sin(i)*1.25,1.15,i%2?0xff93ad:0xffc3d8)
      }
    }
    if(id==='about'){
      // A working mill above the terraced west side of the port.
      const x=-4.3,z=-1
      for(let i=0;i<11;i++){
        const a=i*2.4,r=2+Math.sin(i*17)*.52,h=3.24+Math.cos(i*3)*.61
        const px=x+r*Math.sin(a),pz=z+r*Math.cos(a)
        ball(px,1.23,pz,1.38,0x946856).scale.y=h*.57
        ball(px,h,pz,1.26,i%2?0x91bc46:0x5c9836).scale.y=.41
      }
      cyl(x,5.36,z,.84,1.49,4.55,cream,36)
      for(const y of [3.72,5.19,7.51])cyl(x,y,z,1.95-.132*y,1.98-.132*y,.15,wood)
      cyl(x,8.14,z,.05,1.36,1.49,0xaf3826)
      for(const y of [4.44,5.88])box(x,y,z+1.26,.39,.64,.11,ink)
      const saved=parts.splice(0)
      for(let i=0;i<4;i++){
        const start=parts.length,a=i*Math.PI/2
        box(0,1.76,0,.064,3.52,.085,wood)
        box(.31,2.04,0,.56,2.86,.037,0xffe2aa)
        box(.61,2.04,0,.056,2.94,.08,wood)
        for(let k=0;k<9;k++)box(.3,.62+k*.355,.025,.64,.045,.06,wood)
        for(const p of parts.slice(start)){p.position.applyAxisAngle(new T.Vector3(0,0,1),a);p.rotation.z=a}
      }
      ball(0,0,.11,.24,wood)
      rotor=combine();rotor.position.set(x,7.32,z+1.62)
      parts.push(...saved)
      for(const [tx,tz] of [[-5.7,3.1],[2.58,1.75],[2.7,4.62]]){
        rod([tx,1,tz],[tx+.22,3.46,tz],.116,wood)
        for(let k=0;k<18;k++){
          const a=k*2.4,r=1.13*Math.sin(k*1.3)
          const px=tx+r*Math.cos(a),py=3.53+.58*Math.cos(k*4),pz=tz+r*Math.sin(a)
          if(k%3===0)rod([tx,2.2,tz],[px,py,pz],.075,wood)
          for(let j=0;j<8;j++){
            const b=j*2.4
            const crown=part(new T.IcosahedronGeometry(.37+.11*Math.cos(b),1),j%3?0xf59bb7:0xffcfda,px+.39*Math.cos(b),py+.33*Math.sin(j*7),pz+.37*Math.sin(b))
            crown.scale.y=.78
          }
        }
      }
      for(let i=0;i<12;i++)cyl(1+.79*Math.sin(i*.524),9.72,-2+.79*Math.cos(i*.524),.038,.038,1.3,ink,6)
      for(let i=0;i<8;i++)cyl(1,1+i*1.04,-2,1.55-i*.104,1.59-i*.104,.11,cream)
      for(const s of [-1,1])house(3*s,1,-4.4,4.3,0xb34131)
      
      for(let i=0;i<=2;i++)house(i*2.68,1,-1+Math.cos(i*3),2.9+Math.sin(i*2),i%2?red:0x286fcc)
      for(let i=0;i<3;i++)house(-2.9+i*2.9,1,3.15,2.48,i%2?0x238aaf:red)
      for(let i=0;i<5;i++)cyl(1,1.82+i*1.54,-2,1.32-i*.13,1.45-i*.13,1.54,i%2?red:cream)
      cyl(1,8.99,-2,1.27,1.27,.39,ink)
      cyl(1,9.7,-2,.75,.75,1.1,gold)
      cyl(1,10.8,-2,.03,1.2,1.22,red)
      cyl(1,11.6,-2,.04,.05,1,wood)
    }else if(id==='treasure'){
      for(let i=0;i<7;i++){
        const h=3.3+Math.sin(i*7.3)*2+i*.9
        const x=4.7-i*1.44
        cyl(x,h*.45,-2,1.18,2.6,h,0x997763,7)
        cyl(x,h*.95,-2,1.42,1.6,.7,leaf,8)
      }
      box(0,2.1,2,4,2.2,2.5,wood)
      cyl(0,3.1,2,1.25,1.25,4,red).rotation.z=Math.PI/2
      for(const x of [-1.52,1.52])box(x,2.64,2,.32,3.47,2.62,gold)
      box(0,2.62,3.31,1,.85,.22,gold)
    }else if(id==='skills'){
      house(-3,1,0,4,0x365dcd);house(3,1,0,4,0x365dcd)
      box(0,5,0,8,6,1.5,ink)
      box(0,5,.76,7.5,5.5,.1,0x195293)
      for(const s of [-1,1]){
        rod([s*1.25,6.4,1],[s*2.7,5,1],.21,cream)
        rod([s*1.25,3.6,1],[s*2.7,5,1],.21,cream)
      }
      rod([-.55,3.2,1],[.55,6.8,1],.22,gold)
      box(0,1.95,1.65,8,.35,4,ink)
    }else if(id==='maintenance'){
      house(0,1,-1,4.6,red)
      for(const x of [-3,3]){
        cyl(x,4,0,.62,1.2,7,0x9a5941)
        cyl(x,7.6,0,.85,.85,.58,cream)
      }
    }else if(id==='parking'||id==='gate'){
      for(let j=0;j<3;j++){
        box(0,1.3+2*j,0,9,.34,6,cream)
        for(let i=-3;i<=3;i+=2)for(const z of [-2.4,2.4])cyl(i,2.38+j*2,z,.26,.36,2,cream)
        if(id==='parking')for(let i=-2;i<=2;i++)box(i*1.6,1.48+j*2,0,.042,.02,3.8,gold)
      }
      if(id==='gate')cyl(0,7.9,0,0,6,2.5,0x214287,4).rotation.y=Math.PI/4
      else box(0,7.5,0,9,.34,6,ink)
    }else if(id==='fraud'||id==='ryokai'){
      for(const a of [-2,0,2]){
        const x=Math.sin(a)*3.7,z=Math.cos(a)*3
        house(x,1,z,3.8,id==='fraud'?red:0x1d65ca)
        rod([x,5.8,z],[0,8,0],.12,gold)
      }
      ball(0,8,0,1.4,gold)
    }else if(id==='spectral'){
      for(let i=-3;i<=3;i++)cyl(i*1.36,1.03,0,.94,1,.26,ink,6)
    }else if(id==='kanji'){
      for(let i=0;i<4;i++){
        box(0,1.69+2*i,0,5-i,1.7,5-i,red)
        cyl(0,2.73+2*i,0,1,5-i,.91,ink,4).rotation.y=Math.PI/4
      }
      for(const x of [-2,2])cyl(x,3,4,.21,.25,4,red)
      box(0,5,4,5.85,.38,.4,red);box(0,5.31,4,6.35,.23,.6,ink)
    }else if(id==='gold'){
      for(let y=0;y<4;y++)for(let i=0;i<4-y;i++)box((i-(3-y)/2)*2.55,1.6+y*1.2,0,2.47,1.15,4,gold)
    }else if(id==='farm'){
      house(0,1,-2,4,red)
      cyl(0,4,-1,.98,1.7,7,cream)
      cyl(0,8,-1,0,1.58,2,red)
      for(let i=-4;i<=4;i++){
        box(i,1.12,3,.84,.22,3.5,0x845138)
        for(let j=0;j<9;j++){
          const h=.42+.16*Math.sin(j*3+i)
          cyl(i,1.23+h*.5,1.55+j*.36,.024,.032,h,leaf,6)
          for(const s of [-1,1])part(new T.OctahedronGeometry(.22),i%2?0x91b937:leaf,i+s*.14,1.35+h*.44,1.55+j*.36).scale.set(1.17,.51,.64)
          part(new T.IcosahedronGeometry(.129),i%2?0xf5c536:0xe55723,i,1.23+h,1.55+j*.36)
        }
      }
    }else if(id==='ennel'){
      house(-3,1,-1,3,red);house(3,1,-1,3,red)
      cyl(0,3,1,3.4,1.55,3.7,red,24)
      cyl(0,4.8,1,3.55,3.55,.5,cream,24)
    }else if(id==='aethora'){
      for(const x of [-3,3])house(x,1,1,2.7,0x3666bf)
      for(const x of [-2,2])rod([x,1,0],[0,8,0],.28,ink)
      ball(0,8,0,.86,red)
    }else if(id==='aethvyr'){
      box(0,4,0,9.5,6.6,2,ink);box(0,4,1.05,8.7,5.8,.2,0x7753ed)
      for(let i=-4;i<=4;i++)box(i,7.95,0,.91,1,2,i%2?ink:cream)
    }else{
      for(let i=-3;i<=3;i++){
        const h=9-Math.abs(i)*1.8
        cyl(i*1.81,h*.5,Math.abs(i),.82,1,h,0xffebbd)
        for(let j=0;j<5;j++){
          const a=j*.75-1.5
          const x=i*1.81+Math.sin(a)*.93,z=Math.abs(i)+Math.cos(a)*.93
          cyl(x,h*.52,z,.056,.085,h*.94,0xffb245,8)
          for(let k=0;k<2;k++)ball(x,h*.74-1.75*k,z,.2,0x17669a).scale.y=1.9
        }
        for(const at of [.41,.79,.92])cyl(i*1.81,h*at,Math.abs(i),1.06,1.09,.18,gold)
        ball(i*1.81,h,Math.abs(i),1.2,i%2?0xf86394:0x8360ff)
        cyl(i*1.81,h+1.4,Math.abs(i),0,.34,1.64,gold)
      }
      for(let j=0;j<32;j++){
        const x=Math.cos(j*4)*6,z=Math.sin(j*4)*6
        rod([x,1,z],[x+Math.sin(j),2.6+Math.cos(j*7),z+.2],.2,j%2?0xff6197:0xff953a)
      }
    }
    // Keep an open village green and a clear eastern approach to the lookout.
    for(let i=landmarkStart;i<parts.length;i++){
      const pos=parts[i].position
      pos.z-=1.94
    }
    if(rotor)rotor.position.z-=1.94
    for(let j=0;j<26;j++){
      const x=j*.346-4.21
      cyl(x,1.047,4+.12*Math.sin(j),.23,.25,.035,j%2?0xffda93:0xe9bd86,9).scale.x=1.16
    }
    for(let j=0;j<=26;j++){
      const z=4.2-j*.28,h=1.06+j*.103
      part(crag(.91,h,j),0x967354,5.25,h/2-.18,z)
      cyl(5.25,h-.075,z,.88,.91,.085,j%2?0x86ad40:0x90bc45,16).scale.z=.29
      box(5.25,h,z,1.28,.054,.276,j%3?0xecc38a:0xc49761)
      if(j%4===0){
        cyl(5.94,h+.34,z,.053,.071,.76,wood)
        if(j>0)rod([5.94,h+.61,z],[5.94,h+.198,z+1.12],.029,cream)
      }
    }
    cyl(5.25,3.64,-3.26,1.31,1.24,.28,wood)
    cyl(5.25,3.81,-3.26,1.32,1.31,.09,gold)
    cyl(5.95,4.96,-3.76,.057,.074,2.28,wood)
    box(5.35,5.74,-3.76,1.18,.66,.041,red)
    ring(5.36,5.74,-3.72,.21,.045,cream)
    const mesh=combine()
    const {position}=mesh.geometry.attributes
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i),y=position.getY(i)
      if(y>1.03||Math.abs(x)<1.92&&z>5)continue
      const a=Math.atan2(x,z)
      const variation=1+.044*Math.sin(a*5+worldZ)+.026*Math.cos(a*9)
      position.setXYZ(i,x*variation,y,z*variation)
    }
    // Planked landing and branching quay share the walking plane.
    for(let i=0;i<12;i++){
      const z=4.84+i*.245
      box(0,1.016,z,9.22,.104,.239,i%3?0xb8733f:0xd69254)
      for(const x of [-4.42,-1.67,1.67,4.42])cyl(x,1.072,z,.026,.026,.014,ink,6)
    }
    for(let j=0;j<10;j++)box(0,1.016,7.78+j*.253,3.26,.104,.244,j%2?0xbf7942:0xcf8a4a)
    for(const side of [-1,1]){
      for(let k=0;k<5;k++){
        const x=side*4.53,z=4.84+k*.69
        cyl(x,.87,z,.097,.127,1.38,wood)
        cyl(x,1.46,z,.11,.11,.112,cream)
        if(k)rod([x,1.37,z],[x,1.37,z-.69],.036,cream)
      }
    }
    mesh.add(combine())
    if(project!==undefined){
      const dynamic=buildRig(id)
      Object.assign(mesh.userData,dynamic)
      mesh.add(dynamic.rig)
    }else if(rotor){mesh.add(rotor);mesh.userData.rotor=rotor}
    bakeOcclusion(mesh.geometry)
    return mesh
  }
  function outcrops(){
    // Small reefs outside the navigable corridor give the horizon depth.
    for(const [x,z,size] of [[-66,0,.77],[-54,19,1.42],[-62,-61,1.15],[-51,-75,.83]]){
      cyl(x,.04,z,7*size,8*size,1.1,0xffd596,32)
      for(let k=0;k<12;k++){
        const a=k*2.4,r=(k%5)*size,h=(5-r*.52+Math.cos(k*7))*size
        const px=x+r*Math.cos(a),pz=z+r*Math.sin(a)
        ball(px,0,pz,2.45*size,0x926554).scale.y=h/(2.45*size)
        ball(px,h-.32,pz,1.69*size,k%2?leaf:0x54873b).scale.y=.5
      }
      for(const d of [-3,3])palm(x+d*size,z+3*size,7*size)
    }
    return combine()
  }
  function gardens(){
    for(let i=0;i<8;i++){
      const x=i%2?-36:36,y=9+Math.sin(i*4)*4,z=-242-i*25
      part(crag(4.38,4.74,i),0x614077,x,y-2.4,z).rotation.x=Math.PI
      for(let k=0;k<14;k++){
        const a=k*2.4,h=1.91+Math.sin(k*13+i)*1.7
        const px=x+Math.sin(a)*4.21,pz=z+Math.cos(a)*4.21
        part(crag(1.27,h,k),0x735578,px,y-h/2,pz).rotation.x=Math.PI
        ball(px,y+.42,pz,1.36,k%2?leaf:0x83bb52).scale.y=.52
      }
      cyl(x,y+.25,z,5.5,5,.65,0x75c54b,28)
      for(let j=0;j<6;j++){
        const a=j*2.4
        const tx=x+Math.cos(a)*3.65,tz=z+Math.sin(a)*3.65
        cyl(tx,y+1.58,tz,.12,.21,2.1,wood)
        for(let k=0;k<6;k++)ball(tx+Math.sin(k*8),y+2.82+Math.cos(k*4)*.49,tz+Math.cos(k*8),1.03,k%2?0xdf79a9:0xffada5)
      }
      for(let j=0;j<3;j++)cyl(x-Math.sign(x)*(4.65+.21*j),y/2,z+j*.24,.28,.15,y+.6,0x6ce3ff,8)
    }
    return combine()
  }
  function ridge(){
    for(const sign of [-1,1])for(let i=0;i<29;i++){
      const h=12+2.6*Math.sin(i*32)+Math.min(4,i*1.55)
      const x=sign*(14+i*3.1),z=3*Math.sin(i)
      part(crag(7,h+2,x),0xb34729,x,h/2-1,z)
      for(let k=0;k<7;k++){
        const r=1.3+Math.sin(i*37+k*31)*.53
        const top=h*(.35+.096*k)+Math.sin(i*11+k)*1.5
        const sx=x+Math.cos(k*5)*2.6
        const sz=z+5.8+Math.sin(k*31+i)*1.6
        part(crag(1.58*r,top,i+k),k%2?0xa43825:0xcc5b32,sx,top/2,sz)
        cyl(sx,top,sz,r*.9,r*1.12,.51,0xe57738,9)
        cyl(sx,top*.64,sz,r*1.23,r*1.33,.22,0xff9950,9)
      }
      cyl(x,h-.5,z,4.4,4.4,1.4,0xe47143,7)
      cyl(x,h+.4,z,4,4.6,.6,0x7eac43,7)
      cyl(x,h*.43,z,6.3,6.6,1.1,0xf18d56,7)
    }
    return combine()
  }
  return {island,ridge,ship,gardens,gradient,outcrops,crew,grainMap,rigResources}
}

import {bakeOcclusion} from './detail'
import {vec3} from 'three/tsl'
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
  const toon=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,normalMap:surface(relief),roughnessMap:surface(rough),roughness:.94})
  toon.normalScale.set(.27,.27)
  const parts=[]
  function part(geometry,color,x,y,z){
    const mesh=new T.Mesh(geometry,toon)
    mesh.position.set(x,y,z)
    const c=new T.Color(color)
    const colors=new Float32Array(geometry.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
    geometry.setAttribute('color',new T.BufferAttribute(colors,3))
    parts.push(mesh)
    return mesh
  }
  function combine(){
    const pieces=parts.splice(0).map(m=>{
      m.updateMatrix()
      const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry

      return geo.applyMatrix4(m.matrix)
    })
    return new T.Mesh(mergeGeometries(pieces),toon)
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
    g.translate(512,280)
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
    for(let x=-60;x<=60;x+=40)g.fillRect(x,110,4,68)
    oval(0,0,170,139,'#fffef5',6)
    for(const s of [-1,1])oval(s*73,-5,45,45,'#331e13')
    oval(0,59,16,15,'#331e13')
    oval(0,-102,135,91,'#ffc44e',6)
    g.fillStyle='#da3829';g.fillRect(-138,-127,276,29)
    oval(0,-94,234,16,'#ffce54',5)
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
    return map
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
    const body=combine()
    group.add(body)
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
    group.add(cloth)
    const flag=new T.Mesh(new T.PlaneGeometry(1.35,.59,20,5),new T.MeshStandardMaterial({color:ink,side:T.DoubleSide}))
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
    for(const s of [-.77,.77]){
      box(x+s,y+h-.68,z+1.19,.48,.65,.1,0x255780)
      box(x+1.29,y+h-.68,z+s,.12,.62,.5,0x255780)
      box(x-1.29,y+h-.68,z+s,.12,.62,.5,0x255780)
    }
  }
  function island({id,z:worldZ}){
    const reef=id==='contact'
    cyl(0,.04,0,8.4,9.7,1.4,reef?0xeba1b1:0xffd080,28)
    cyl(0,.75,0,7.2,7.9,.58,reef?0x52ced1:0x8ece40,24)
    for(let i=0;i<18;i++){
      const a=i*2.4
      const r=6+Math.sin(i*31)
      ball(r*Math.sin(a),1,r*Math.cos(a),.64+.44*Math.cos(i),reef?0xfa688b:i%2?leaf:0x269855)
    }
    for(let i=-2;i<=2;i++)box(i*.68,.83,7.9,.65,.23,4.6,0xb16b39)
    for(const x of [-1.42,1.42])for(const z of [7,9.9])cyl(x,.58,z,.16,.18,1.55,wood)
    if(!reef){palm(-5,2,4.9);palm(5,3,4.45);palm(-3,-4,5.8)}
    const exotic=worldZ<-222&&!reef
    for(let i=0;i<42;i++){
      const a=i*2.4,r=7.6+.45*Math.sin(i*71)
      const x=r*Math.sin(a),z=r*Math.cos(a)
      if(z>5&&Math.abs(x)<2)continue
      ball(x,.42,z,.55+.33*Math.sin(i*9),reef?0x99ffff:exotic?0x935792:0x966348).scale.y=1+.44*Math.sin(a)
      ball(x,1.02,z,.6+.3*Math.cos(i*9),reef?0xff4371:exotic?0xff94b5:i%2?0x2b8f3d:0x75b835).scale.y=.74
    }
    for(let i=0;i<15;i++)box(0,.998,5.96+i*.29,3.28,.1,.257,i%2?0xc88544:0x995533)
    if(exotic){
      for(const x of [-5,5]){
        rod([x,1,-2],[x,5,-2],.27,wood)
        for(let i=0;i<12;i++)ball(x+Math.sin(i*9)*1.32,5+Math.cos(i)*.83,-2+Math.sin(i)*1.25,1.15,i%2?0xff93ad:0xffc3d8)
      }
    }
    if(id==='about'){
      for(let i=0;i<12;i++)cyl(1+.79*Math.sin(i*.524),9.72,-2+.79*Math.cos(i*.524),.038,.038,1.3,ink,6)
      for(let i=0;i<8;i++)cyl(1,1+i*1.04,-2,1.55-i*.104,1.59-i*.104,.11,cream)
      for(const s of [-1,1])house(3*s,1,-4.4,4.3,0xb34131)
      
      for(let i=-2;i<=2;i++)house(i*2.68,1,-1+Math.cos(i*3),2.9+Math.sin(i*2),i%2?red:0x286fcc)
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
      ring(0,5,2,2,.41,gold)
      for(let j=0;j<10;j++)box(Math.sin(j*.628)*2.25,5+Math.cos(j*.628)*2.25,2,.65,.9,.68,gold).rotation.z=-j*.628
      for(const a of [0,1.05,2.1])box(0,5,2,.34,4,.4,wood).rotation.z=a
    }else if(id==='parking'||id==='gate'){
      for(let j=0;j<3;j++){
        box(0,1.3+2*j,0,9,.34,6,cream)
        for(let i=-3;i<=3;i+=2)for(const z of [-2.4,2.4])cyl(i,2.38+j*2,z,.26,.36,2,cream)
        if(id==='parking')for(let i=-2;i<=2;i++)box(i*1.6,1.82+j*2,0,1.13,.66,3,[red,ink,gold][(i+j+3)%3])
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
      if(id==='fraud')ring(0,8,0,2,.28,ink)
    }else if(id==='spectral'){
      for(let i=-3;i<=3;i++){
        const h=8-Math.abs(i)*1.42
        cyl(i*1.36,h/2+1,0,.79,.92,h,[0x9332f2,0x3437fd,0x1f94ff,0x2de99b,0xffd001,0xff8633,red][i+3],6)
        cyl(i*1.36,h+1.8,0,0,.81,1.62,cream,6)
      }
    }else if(id==='kanji'){
      for(let i=0;i<4;i++){
        box(0,1.69+2*i,0,5-i,1.7,5-i,red)
        cyl(0,2.73+2*i,0,1,5-i,.91,ink,4).rotation.y=Math.PI/4
      }
      for(const x of [-2,2])cyl(x,3,4,.21,.25,4,red)
      box(0,5,4,5.85,.38,.4,red);box(0,5.31,4,6.35,.23,.6,ink)
    }else if(id==='gold'){
      for(let y=0;y<4;y++)for(let i=0;i<4-y;i++)box((i-(3-y)/2)*2.55,1.6+y*1.2,0,2.47,1.15,4,gold)
      cyl(0,7.2,0,2.25,2.25,.7,gold,28).rotation.x=Math.PI/2
      ring(0,7.2,.4,1.82,.14,cream)
    }else if(id==='farm'){
      house(0,1,-2,4,red)
      cyl(0,4,-1,.98,1.7,7,cream)
      cyl(0,8,-1,0,1.58,2,red)
      for(const a of [.6,2.17])box(0,6.4,.2,.52,7,.19,wood).rotation.z=a
      for(let i=-4;i<=4;i++)box(i,1.3,3,.8,.54,3.8,i%2?0xf7c537:0x55b128)
    }else if(id==='ennel'){
      house(-3,1,-1,3,red);house(3,1,-1,3,red)
      cyl(0,3,1,3.4,1.55,3.7,red,24)
      cyl(0,4.8,1,3.55,3.55,.5,cream,24)
      for(let i=0;i<22;i++)ball(Math.sin(i*4)*2.1,5.1+Math.cos(i)*.42,1+Math.sin(i*21)*1.55,.77,i%4?cream:leaf)
      for(const x of [2,3])rod([0,4,0],[x,9,0],.13,wood)
    }else if(id==='aethora'){
      for(const x of [-3,3])house(x,1,1,2.7,0x3666bf)
      for(const x of [-2,2])rod([x,1,0],[0,8,0],.28,ink)
      ball(0,8,0,.86,red)
      for(const r of [1.7,2.75])ring(0,8,0,r,.17,gold)
    }else if(id==='aethvyr'){
      box(0,4,0,9.5,6.6,2,ink);box(0,4,1.05,8.7,5.8,.2,0x7753ed)
      cyl(0,4,1.33,1.94,1.94,.43,cream,3).rotation.set(Math.PI/2,-Math.PI/2,0)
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
    const mesh=combine()
    bakeOcclusion(mesh.geometry)
    return mesh
  }
  function gardens(){
    for(let i=0;i<8;i++){
      const x=i%2?-36:36,y=9+Math.sin(i*4)*4,z=-242-i*25
      cyl(x,y-2.4,z,5.1,.51,5.35,0x614077,11)
      cyl(x,y+.25,z,5.5,5,.65,0x75c54b,28)
      for(let j=0;j<6;j++){
        const a=j*2.4
        const tx=x+Math.cos(a)*3.65,tz=z+Math.sin(a)*3.65
        cyl(tx,y+1.58,tz,.12,.21,2.1,wood)
        ball(tx,y+2.82,tz,1.7,j%2?0xcc4192:0xffada5)
      }
      for(let j=0;j<3;j++)cyl(x-Math.sign(x)*(4.65+.21*j),y/2,z+j*.24,.28,.15,y+.6,0x6ce3ff,8)
    }
    return combine()
  }
  function ridge(){
    for(const sign of [-1,1])for(let i=0;i<29;i++){
      const h=12+2.6*Math.sin(i*32)+Math.min(4,i*1.55)
      const x=sign*(14+i*3.1),z=3*Math.sin(i)
      cyl(x,h/2-1,z,4,8,h+2,0xc3381b,13)
      for(let k=0;k<7;k++){
        const r=1.3+Math.sin(i*37+k*31)*.53
        const top=h*(.35+.096*k)+Math.sin(i*11+k)*1.5
        const sx=x+Math.cos(k*5)*2.6
        const sz=z+5.8+Math.sin(k*31+i)*1.6
        cyl(sx,top/2,sz,r,1.6*r,top,k%2?0xb53619:0xd55522,9)
        cyl(sx,top,sz,r*.9,r*1.12,.51,0xe57738,9)
        cyl(sx,top*.64,sz,r*1.23,r*1.33,.22,0xff9950,9)
      }
      cyl(x,h-.5,z,4.4,4.4,1.4,0xe47143,7)
      cyl(x,h+.4,z,4,4.6,.6,0x7eac43,7)
      cyl(x,h*.43,z,6.3,6.6,1.1,0xf18d56,7)
    }
    return combine()
  }
  return {island,ridge,ship,gardens,gradient}
}

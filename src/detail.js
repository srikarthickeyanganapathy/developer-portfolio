import * as T from 'three/webgpu'

// Bake a local horizon approximation into the island vertices once.
export function bakeOcclusion(geo){
  const {position:p,color:c}=geo.attributes
  const heights=new Float32Array(128*128)
  const cell=i=>Math.round(p.getX(i)*5+64)+128*Math.round(p.getZ(i)*5+64)
  for(let i=0;i<p.count;i++){
    const n=cell(i)
    heights[n]=Math.max(heights[n],p.getY(i))
  }
  const offsets=[1,-1,128,-128,129,-129,127,-127]
  for(let i=0;i<p.count;i++){
    const n=cell(i),y=p.getY(i)
    let occlusion=0
    for(const j of offsets){
      const horizon=Math.max(heights[n+j]-.14,heights[n+j*3]-.4)
      occlusion+=Math.min(1,Math.max(0,(horizon-y)*1.6))
    }
    const k=1-occlusion*.04
    c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k)
  }
}

// Bisect a slab at the perpendicular bisectors of its Voronoi seeds.
export function fracturedSlab(side){
  const cluster=new T.Group()
  const seeds=Array.from({length:14},(_,i)=>[2.35*Math.sin(i*8.21),5.7*Math.cos(i*17.32)])
  for(const [x,y] of seeds){
    let cell=[[-2.5,-6],[2.5,-6],[2.5,6],[-2.5,6]]
    for(const [a,b] of seeds){
      if(a===x&&b===y)continue
      const dist=([u,v])=>(u-(a+x)*.5)*(a-x)+(v-(b+y)*.5)*(b-y)
      const clipped=[]
      cell.forEach((p,i)=>{
        const q=cell[(i+1)%cell.length],d=dist(p),e=dist(q)
        if(d<=0)clipped.push(p)
        if((d<=0)!==(e<=0))clipped.push([p[0]+d/(d-e)*(q[0]-p[0]),p[1]+d/(d-e)*(q[1]-p[1])])
      })
      cell=clipped
    }
    const shape=new T.Shape(cell.map(([u,v])=>new T.Vector2(u-x,v-y)))
    const piece=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.83,bevelSize:.03,bevelThickness:.06,bevelSegments:2}),
      new T.MeshStandardMaterial({color:y>1?0x483483:0x382462,roughness:.77}))
    piece.position.set(x,y,0)
    piece.scale.setScalar(.963)
    piece.userData.origin=piece.position.clone()
    cluster.add(piece)
  }
  cluster.position.set(side*8,6,-219)
  return cluster
}

// Additive halo around luminous surfaces, with no full-screen blur pass.
export function lightHalo(){
  const c=document.createElement('canvas')
  c.width=c.height=64
  const ctx=c.getContext('2d')
  const g=ctx.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#fff');g.addColorStop(.32,'#fac6ff65');g.addColorStop(1,'#9824ff00')
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
  return new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending})
}

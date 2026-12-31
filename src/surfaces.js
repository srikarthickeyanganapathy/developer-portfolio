import * as T from 'three/webgpu'

// Periodic growth rings bend around knots. One texture is shared by all timber.
export function timber(){
  const w=512,h=256,data=new Uint8Array(w*h*4)
  const {sin,cos,PI}=Math
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i/w*2*PI,y=j/h*2*PI
    const knot=2.3*(1-cos(x-2))+.64*(1-cos(y-3.4))
    const curl=Math.exp(-knot*6)
    const v=y+.08*sin(x+y*2)+.04*cos(3*x-y)+curl*.65*sin(4*y)
    const ring=sin(v*11+sin(2*x+v)*1.7)
    const fibre=sin(v*57+ring*1.3+cos(x*4))
    const shade=208+ring*21+fibre*15+sin(v*101+x)*9-40*(ring>.93)-46*curl+curl*40*sin(knot*125)
    data.set([Math.min(255,shade+9),Math.min(255,shade),Math.min(255,shade-5),255],(j*w+i)*4)
  }
  const map=new T.DataTexture(data,w,h)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4
  map.needsUpdate=true
  return map
}

// Each outcrop has a flared foot, eroded strata and a sloping crown.
export function crag(radius,height,seed){
  const geo=new T.CylinderGeometry(radius*.67,radius,height,19,10)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(z,x),u=y/height+.5
    const facet=.11*Math.sin(a*5+seed)+.08*Math.cos(a*9+seed*.7)
    const strata=.067*Math.sin(u*21+seed)+.04*Math.cos(a*4+u*12)
    const r=1+facet+strata+.23*(1-u)**4
    p.setXYZ(i,x*r+u*.15*radius*Math.cos(seed),y+.095*(x-z)+.045*z*Math.sin(seed),z*r)
  }
  geo.computeVertexNormals()
  return geo
}


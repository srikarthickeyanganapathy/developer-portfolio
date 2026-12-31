import * as T from 'three/webgpu'
import {cameraPosition,positionGeometry,positionWorld,uniform,wgslFn,reflector,screenUV,vec2,vec3,varying} from 'three/tsl'
import {ports,climb} from './route'

// Amplitude, wavelength, angle and steepness. The floating body and GPU use
// the same spectrum and dispersion relation.
const spectrum=[[.23,12,.46,.49],[.125,6.35,-.87,.52],[.085,3.9,1.79,.38],[.042,2.1,-2.3,.35],[.025,1.27,.34,.29]]
const waves=spectrum.map(([a,l,r,q])=>{
  const k=2*Math.PI/l
  return {a,k,x:Math.cos(r),z:Math.sin(r),w:Math.sqrt(9.81*k),q}
})
export function waterHeight(x,z,time){
  let h=climb(z)
  for(const v of waves)h+=v.a*Math.sin((x*v.x+z*v.z)*v.k-time*v.w)
  return h
}
const displace=wgslFn(`
fn swell(p:vec3<f32>,clock:f32)->vec4<f32>{
  var offset=vec3f(0.);
  var xx=1.;var zz=1.;var xz=0.;
  ${waves.map(v=>`{
    let d=vec2f(${v.x},${v.z});
    let theta=dot(d,p.xz)*${v.k}-clock*${v.w};
    let s=sin(theta)*${v.a};
    let c=cos(theta)*${v.a*v.q};
    offset+=vec3f(d.x*c,s,d.y*c);
    let strain=s*${v.k*v.q};
    xx-=strain*d.x*d.x;zz-=strain*d.y*d.y;xz-=strain*d.x*d.y;
  }`).join('')}
  let m=max(0.,1.-pow(abs((p.z+73.)/25.),2.));
  offset.y+=10.*m*m*(1.-smoothstep(6.,10.,abs(p.x)));
  return vec4f(offset,xx*zz-xz*xz);
}`)
const noise=wgslFn(`
fn grain(p:vec2<f32>)->f32{
  let a=floor(p);
  let f=fract(p);
  let b=f*f*(3.-2.*f);
  let n=dot(a,vec2f(1.,57.));
  let v=fract(sin(n+vec4f(0.,1.,57.,58.))*4375.124);
  return mix(mix(v.x,v.y,b.x),mix(v.z,v.w,b.x),b.y);
}`)
const slope=wgslFn(`
fn slopeAt(p:vec3<f32>,clock:f32)->vec2<f32>{
  var g=vec2f(0.);
  ${waves.map(v=>`{
    let d=vec2f(${v.x},${v.z});
    g-=d*${v.a*v.k}*cos(dot(d,p.xz)*${v.k}-clock*${v.w});
  }`).join('')}
  return g;
}`)
const shade=wgslFn(`
fn waterColor(p:vec3<f32>,eye:vec3<f32>,t:f32,j:f32,boat:vec4<f32>,speed:f32,slope:vec2<f32>,shores:vec4<f32>,mirror:vec3<f32>)->vec3<f32>{
  let d=distance(eye,p);
  let v=normalize(eye-p);
  let a=p.xz;
  let shore=min(length(a-shores.xy),length(a-shores.zw));
  let deep=smoothstep(9.,19.,shore);
  let newWorld=1.-smoothstep(-233.,-211.,a.y);
  let current=1.-smoothstep(-112.,-91.,a.y);
  let q=a*vec2f(.46,1.47);
  let n=grain(q+t*.26+grain(q*.48-t*.28)*1.5);
  let f=grain(q*3.67-t*.47);
  let fine=grain(q*10.4+f*1.5-t*.71);
  let detail=grain(q*22.+n*2.+t*.44);
  let ripple=vec3f(slope.x,1.,slope.y);
  let norm=normalize(vec3f(ripple.x+.19*(fine-.5)+.12*(n-.5),abs(ripple.y),ripple.z+.14*(detail-.5)+.12*(f-.5)));
  let fresnel=pow(1.-clamp(dot(v,norm),0.,1.),3.);
  let offshore=mix(mix(vec3f(.006,.084,.132),vec3f(.003,.137,.216),current),vec3f(.057,.009,.33),newWorld);
  let waterDepth=mix(.8,12.,deep)+max(0.,-eye.y);
  let absorption=exp(-vec3f(.48,.19,.09)*waterDepth/max(.45,abs(v.y)));
  var c=offshore+.43*absorption*vec3f(.03,.98,1.);
  c*=.66+.39*smoothstep(.18,.78,n)+.35*smoothstep(.49,.55,norm.z+n*.68);
  c+=fresnel*vec3f(.21,.21,.26);
  c=mix(c,mirror,.08+fresnel*.14);
  let sun=normalize(vec3f(-.99,.22,.017));
  c+=vec3f(2.3,1.89,1.36)*pow(max(0.,dot(reflect(-v,norm),sun)),340.)*smoothstep(.36,.72,fine);
  let r=a-boat.xy;
  let along=dot(r,boat.zw);
  let side=abs(dot(r,vec2f(boat.w,-boat.z)));
  c*=1.-.54*(1.-smoothstep(.6,1.7,length(vec2f(side,along*.51))));
  let wake=abs(side-1.02-max(0.,along)*.29);
  let trail=(1.-smoothstep(.55,1.25+speed*12.,along))*smoothstep(-2.4,-.3,along);
  let edge=1.-smoothstep(.05,.8,abs(shore-9.13+.27*sin(2.*t)+.51*(f-.5)));
  var foam=max(edge,(1.-smoothstep(.08,.8,wake))*trail);
  foam=max(foam,(1.-smoothstep(.61,.84,j))*.85);
  if(abs(a.y+73.)<23. && abs(a.x)<8.){foam+=grain(a*vec2f(2.,.21)+vec2f(0.,t*2.))*.7;}
  let lace=smoothstep(.735,.85,n*.37+f*.26+fine*.22+detail*.15);
  c=mix(c,vec3f(1.35,1.72,1.9),max(lace*.6,smoothstep(.69,1.04,foam*.8+n*.17+fine*.45)));
  let churn=(1.-smoothstep(.1,1.55+along*.09,side))*trail*smoothstep(.7,2.9,along);
  c+=churn*vec3f(.18,.54,.61)*(.3+fine);
  c=mix(c,vec3f(.63,.59,.56),smoothstep(35.,102.,d));
  if(eye.y<0.){c=mix(c,vec3f(.04,.6,.78),.65);}
  return c;
}`,[noise])

export function ocean(){
  const geo=new T.PlaneGeometry(228,228,220,220).rotateX(-Math.PI/2)
  const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide,fog:false})
  const time=uniform(0),ship=uniform(new T.Vector4()),speed=uniform(0),shores=uniform(new T.Vector4()),offset=uniform(0)
  const reflection=reflector({resolutionScale:.32,bounces:false})
  reflection.target.rotation.x=-Math.PI/2
  const motion=displace(positionGeometry.add(vec3(0,0,offset)),time)
  mat.positionNode=positionGeometry.add(motion.xyz)
  reflection.uvNode=screenUV.flipX().add(vec2(positionWorld.z.mul(4).add(time).sin(),positionWorld.y.mul(8)).mul(.005))
  mat.colorNode=shade(positionWorld,cameraPosition,time,varying(motion.w),ship,speed,varying(slope(positionGeometry.add(vec3(0,0,offset)),time)),shores,reflection.rgb)
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.add(reflection.target)
  mesh.userData.tick=(x,z,yaw,t,travel)=>{
    time.value=t
    speed.value=travel
    ship.value.set(x,z,Math.sin(yaw),Math.cos(yaw))
    mesh.position.z=offset.value=Math.round(z/6)*6
    const [a,b]=ports.slice(1,-1).sort((a,b)=>Math.abs(a.z-z)-Math.abs(b.z-z))
    shores.value.set(a.x,a.z,b.x,b.z)
  }
  mesh.userData.clean=()=>reflection.dispose()
  return mesh
}

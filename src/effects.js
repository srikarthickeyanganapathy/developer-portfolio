import {RenderPipeline,Matrix4,Vector3} from 'three/webgpu'
import {pass,mix,uniform,screenUV,vec4,wgslFn} from 'three/tsl'
import {bloom} from 'three/addons/tsl/display/BloomNode.js'

// Integrate extinction and sun scatter along each depth-limited camera ray.
const mist=wgslFn(`
fn seaMist(uv:vec2<f32>,depth:f32,inv:mat4x4<f32>,eye:vec3<f32>,time:f32)->vec4<f32>{
  let farPoint=inv*vec4f(uv.x*2.-1.,1.-uv.y*2.,depth,1.);
  let ray=farPoint.xyz/farPoint.w-eye;
  let dir=normalize(ray);
  let stepSize=min(length(ray),88.)/10.;
  let light=normalize(vec3f(-1.,.23,.05));
  let sun=pow(max(dot(dir,light),0.),12.);
  var opacity=0.;
  let jitter=fract(52.982*fract(dot(uv*1024.,vec2f(.0671,.00584))));
  for(var i=0;i<10;i++){
    let p=eye+dir*stepSize*(f32(i)+jitter);
    let cloud=.65+.23*sin(p.x*.23+p.z*.29+time*.24)+.12*sin(p.z*.6-p.y*.8);
    let density=cloud*exp(-abs(p.y-2.)*.17)*.005;
    opacity+=(1.-opacity)*(1.-exp(-density*stepSize));
  }
  return vec4f(vec3f(.95,.73,.61)+sun*vec3f(1.2,.84,.5),opacity*smoothstep(-3.,2.,eye.y));
}`)

export function effects(renderer,scene,camera){
  const pipeline=new RenderPipeline(renderer)
  const source=pass(scene,camera,{samples:0})
  const colour=source.getTextureNode('output')
  const glow=bloom(colour,.29,.45,1.26)
  const inv=uniform(new Matrix4()),eye=uniform(new Vector3()),time=uniform(0)
  const fog=mist(screenUV,source.getTextureNode('depth').x,inv,eye,time)
  const rgb=mix(colour.rgb,fog.rgb,fog.a.mul(colour.a)).add(glow.rgb)
  pipeline.outputNode=vec4(rgb,colour.a)
  return {
    draw(t){
      time.value=t
      eye.value.copy(camera.position)
      inv.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
      pipeline.render()
    },
    dispose(){pipeline.dispose();source.dispose();glow.dispose()}
  }
}

import assert from 'node:assert/strict'
import test from 'node:test'
import {Group,PerspectiveCamera,Vector3} from 'three/webgpu'
import {ports} from './src/route.js'
import {projects} from './src/data/projects.js'
import {islandNodes,scanIds} from './src/data/islandNodes.js'
import {rigFactory} from './src/rigs.js'
import {projectPin,inspection} from './src/inspection.js'

const stops=ports.filter(p=>p.project!==undefined)
test('only project stops have unique stations and stack tags',()=>{
  assert.deepEqual(Object.keys(islandNodes).sort(),stops.map(p=>p.id).sort())
  assert.equal(stops.length,12)
  assert.equal(new Set(scanIds).size,scanIds.length)
  for(const p of stops){
    const nodes=islandNodes[p.id]
    assert.ok([3,4].includes(nodes.length))
    for(const node of nodes){
      assert.ok(node.tools.length&&node.tools.every(tool=>projects[p.project].tools.includes(tool)))
      assert.ok(node.title&&node.body&&node.tag)
    }
  }
})

test('rig transforms stay finite and reduced motion freezes every station',()=>{
  const build=rigFactory(new Set())
  for(const port of stops){
    const {rig,update,highlight,anchors}=build(port.id)
    function snapshot(){
      rig.updateMatrixWorld()
      const result=[]
      rig.traverse(m=>result.push(...m.matrixWorld.elements))
      return result
    }
    highlight(0);update(0,0,true)
    const start=snapshot()
    update(0,0,true)
    assert.deepEqual(snapshot(),start)
    for(let i=1;i<100;i++){
      update(i*.1,.1,i>30)
      assert.ok(anchors.every(a=>a.toArray().every(Number.isFinite)))
    }
    assert.ok(snapshot().every(Number.isFinite),port.id)
    assert.notDeepEqual(snapshot(),start)
  }
})

test('focus and projection use both island rotations and cull behind-camera anchors',()=>{
  const build=rigFactory(new Set())
  const camera=new PerspectiveCamera(48,1.6,.15,290)
  const inspect=inspection({querySelectorAll:()=>[]},null,camera,false,()=>{})
  for(const p of stops){
    const island=new Group()
    island.userData={port:p,...build(p.id)}
    island.position.set(p.x,0,p.z)
    island.rotation.y=p.x>0?-.8:.8
    inspect.enter(island)
    const target=new Vector3(),out=new Vector3()
    island.userData.anchors.forEach((anchor,i)=>{
      inspect.focus(i)
      inspect.frame(camera.position,target)
      camera.lookAt(target);camera.updateMatrixWorld()
      assert.ok(projectPin(anchor,island,camera,out))
      assert.ok(Math.hypot(out.x,out.y)<1e-6)
      camera.rotateY(Math.PI);camera.updateMatrixWorld()
      assert.equal(projectPin(anchor,island,camera,out),false)
    })
    inspect.exit()
  }
})

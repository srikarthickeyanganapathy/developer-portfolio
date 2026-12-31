import assert from 'node:assert/strict'
import test from 'node:test'
import {Scene,Group} from 'three/webgpu'
import {ports} from './src/route.js'
import {expedition} from './src/shore.js'
import {quests} from './src/quests.js'

for(const fps of [15,30,60,120])test('island challenges and lookout at '+fps+' fps',()=>{
  const hero=new Group(),boat=new Group()
  const chests=[new Group(),new Group()]
  for(const chest of chests)chest.add(new Group(),new Group(),new Group())
  let state
  const shore=expedition(new Scene(),boat,{crew:()=>({hero,chests,animate(){}})},value=>state=value)
  function choose(side){
    shore.walkTo(side)
    for(let i=0;i<fps*6;i++)shore.update(1/fps,i/fps,{},[0,0],false,false)
  }
  for(const port of ports.slice(1)){
    assert.equal(quests[port.id].length,3)
    shore.land(port)
    choose(-state.correct)
    assert.equal(state.choice,-state.correct)
    choose(state.correct)
    assert.equal(state.choice,state.correct)
    choose(0)
    assert.ok(state.summit,hero.position.toArray().join(','))
    shore.board()
    assert.equal(hero.parent,boat)
    assert.equal(state,null)
  }
})

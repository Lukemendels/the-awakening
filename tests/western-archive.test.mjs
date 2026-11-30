import test from 'node:test';
import assert from 'node:assert/strict';
import {archivePlan,archiveWalkable,table,shelves,cabinet,clerk} from '../dist/immersive/season/archive-plan.mjs';
import {afterWorkshop,currentBlock} from '../dist/immersive/season/journey.mjs';
import {pathTo} from '../dist/immersive/shop/walk.mjs';

const arc=afterWorkshop(),block=currentBlock({arc}),plan=archivePlan(block.scene(arc));
test('archive preview enters the ordinary Episode 5 opening',()=>{
  assert.equal(arc.episode,5);assert.equal(arc.phase,'intro');assert.ok(block.valid(arc));
});
test('both ends of the table connect the entrance, keeper and locked cabinet',()=>{
  for(const b of [table,clerk,cabinet,...shelves])assert.equal(archiveWalkable(b.x,b.z),false);
  for(const edge of [[.20,7.75],[8.79,4.12],[5.85,.20],[3.4,7.8]])assert.ok(archiveWalkable(...edge));
  for(const end of [[2.5,4.35],[6.6,4.35]]){
    for(const [id,s] of Object.entries(plan.stations)){
      assert.ok(s.approaches.length,id);
      for(const target of s.approaches){
        assert.ok(Math.hypot(target[0]-s.point[0],target[1]-s.point[2])<1.55,id);
        assert.ok(pathTo(end,target,archiveWalkable),id);
      }
    }
    assert.ok(pathTo(plan.start,end,archiveWalkable));
  }
});
test('trying the cabinet first grants no evidence and leaves the ordinary solve available',()=>{
  let p={...arc,phase:'room'};
  function tryAction(id,choice){const result=block.act(p,{type:'interact',id,choice});p=result.arc;return result;}
  assert.equal(tryAction('western_stacks','open').changed,false);
  for(const pair of [['keeper','speak'],['western_stacks','open'],['lamp','oblique'],['volume','read'],['price','read'],['comparison','manufactured']])assert.ok(tryAction(...pair).changed);
  assert.ok(block.solved(p));
});

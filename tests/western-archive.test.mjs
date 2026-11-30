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
  for(const edge of [[.20,7.75],[8.79,5.12],[5.85,.20],[3.4,7.8]])assert.ok(archiveWalkable(...edge));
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

import {checkProof,rows,sources} from '../dist/immersive/season/archive-audit.mjs';
test('all 320 evidence chains yield one shipment, with two independent witnesses',()=>{
  const entries=slot=>rows.filter(r=>sources.find(s=>s.id===r.source).slot===slot);
  const proofs=[];let combinations=0;
  for(const lot of entries('lot'))for(const link of entries('link'))for(const result of entries('test')){
    const pins={lot:lot.id,link:link.id,test:result.id};combinations++;
    if(checkProof(pins,true).ok)proofs.push(pins);
    if(checkProof(pins,false).ok)assert.equal(link.source,'quay');
  }
  assert.equal(combinations,320);
  assert.deepEqual(proofs,[{lot:'g31',link:'q49',test:'w45'},{lot:'g31',link:'a13',test:'t37'}]);
});
test('a convincing replacement, a lit lamp and mixed watches fail for different reasons',()=>{
  for(const [lot,link,result,reason] of [
    ['g56','q16','w34',/whose crystal/],['g14','q38','w12',/far end/],
    ['g31','q49','w23',/another instrument or watch/],['g31','q27','w23',/seal and the tide/]
  ])assert.match(checkProof({lot,link,test:result},true).message,reason);
  assert.equal(checkProof({lot:'g31',link:'a13',test:'t37'},false).ok,false);
  assert.equal(checkProof({lot:'g31',link:'g31',test:'g31'},true).ok,false);
});
test('the ordinary episode accepts proofs in either order and carries the finding to Mira',()=>{
  for(const privateFirst of [false,true]){
    let p={...arc,phase:'room'};
    const act=action=>{const r=block.act(p,action);p=r.arc;return r;};
    const lamp=()=>{for(const [id,choice] of [['keeper','speak'],['western_stacks','open'],['lamp','oblique']])act({type:'interact',id,choice});};
    if(privateFirst)lamp();
    assert.ok(act({type:'file-proof',pins:{lot:'g31',link:privateFirst?'a13':'q49',test:privateFirst?'t37':'w45'}}).changed);
    if(!privateFirst){assert.ok(!block.solved(p));lamp();}
    assert.ok(block.solved(p));assert.ok(block.valid(p));assert.equal(block.advance(block.outro(p)).episode,6);
  }
});

import * as T from '../dist/immersive/vendor/three.module.js';
import {archiveKeeper} from '../dist/immersive/season/keeper-model.mjs';
test('the archive keeper has one fixed textured surface, pickable all the way around',()=>{
  const maps=[];
  const keeper=archiveKeeper(name=>{maps.push(name);return new T.Texture();});
  assert.deepEqual(maps,['season/keeper-costume']);
  assert.equal(keeper.isMesh,true);assert.equal(keeper.userData.station,'keeper');
  keeper.geometry.computeBoundingBox();
  const size=keeper.geometry.boundingBox.getSize(new T.Vector3());
  assert.ok(size.z>.30&&size.x>.35&&size.y>1.60);
  const ray=new T.Raycaster(),center=new T.Vector3(0,1.52,0);
  for(let degree=0;degree<360;degree+=2){
    const theta=degree*Math.PI/180;
    const from=center.clone().add(new T.Vector3(Math.sin(theta),0,Math.cos(theta)));
    ray.set(from,center.clone().sub(from).normalize());
    const hit=ray.intersectObject(keeper)[0];
    assert.ok(hit&&hit.distance<1,degree+'°');
    assert.ok(hit.uv.x>=0&&hit.uv.x<=1&&hit.uv.y>=0&&hit.uv.y<=1);
  }
});

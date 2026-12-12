import {test} from 'node:test';
import assert from 'node:assert/strict';
import {threadTarget,threadProgress,createThreadPath,contentProgress,lengthAtY} from '../shared/scroll-thread.js';
test('thread progress follows forward and reverse scroll with bounded endpoints',()=>{assert.equal(threadProgress(100,100,1100),0);assert.equal(threadProgress(600,100,1100),.5);assert.equal(threadProgress(350,100,1100),.25);assert.equal(threadProgress(-100,100,1100),0);assert.equal(threadProgress(2000,100,1100),1);});
test('thread is a single continuous curved path with four rounded cubics per scene',()=>{const d=createThreadPath(90,60,[0,400,800,1200]);assert.equal((d.match(/M/g)||[]).length,1);assert.equal((d.match(/C/g)||[]).length,12);assert.doesNotMatch(d,/NaN|undefined|L/);assert.ok(d.endsWith('90 1200'));});
test('content reveal is deterministic from scroll position and reverses without elapsed-time animation',()=>{const start=contentProgress(1200,0,1000,400),middle=contentProgress(1200,350,1000,400),end=contentProgress(1200,600,1000,400);assert.equal(start,0);assert.ok(middle>start&&middle<end);assert.equal(end,1);assert.equal(contentProgress(1200,350,1000,400),middle);assert.equal(contentProgress(1200,0,1000,400),start);});
test('vertical geometry maps to travelled length rather than document percentage',()=>{const points=[{y:0,length:0},{y:100,length:200},{y:300,length:450}];assert.equal(lengthAtY(points,50),100);assert.equal(lengthAtY(points,200),325);assert.equal(lengthAtY(points,-20),0);assert.equal(lengthAtY(points,500),450);});
test('original backwards-curling loop remains in the thread geometry',()=>{assert.ok(createThreadPath(90,60,[0,400]).includes('C 30 300, 150 300, 150 200'));});
test('thread moves on entry, joins the reading position smoothly and reverses exactly',()=>{
 for(const viewport of [495,550,844,1080]){
  const read=y=>threadTarget(y,viewport,4000,4000);
  assert.equal(read(-viewport-1),0);
  let prior=0;
  const samples=[];
  for(let y=1-viewport;y<viewport;y++){
   const position=read(y);
   assert.ok(position>prior && position-prior<1.001);
   samples.push(position);
   prior=position;
  }
  for(let y=viewport-1;y>-viewport;y--)assert.equal(read(y),samples.pop());
  assert.equal(read(0),viewport/2);
  assert.ok(Math.abs(read(0)-read(-1)-1)<.002);
 }
});
test('laptop and desktop loops stay centred and finish without a last-step jump',()=>{
 for(const [viewport,height,footer] of [[495,1819,185],[550,1838,186],[900,1976,184],[1080,2050,180],[844,2654,200]]){
  const limit=height+footer-viewport;
  const read=y=>threadTarget(y,viewport,height,limit);
  assert.equal(read(0),viewport/2);
  assert.equal(read(limit),height);
  const range=Math.min(limit,6*(viewport/2-footer));
  let prior=read(0);
  for(let y=1;y<=limit;y++){
   const next=read(y);
   if(y<=limit-range)assert.equal(next,y+viewport/2);
   assert.ok(next>prior && next-prior<1.5);
   prior=next;
  }
 }
});

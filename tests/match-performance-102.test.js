'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Performance=require('../match-performance-102'),Next=require('../arena-next-101');

test('a 120 Hz screen draws at 60 Hz and neither duplicates nor backfills frames',()=>{
  const draw=Performance.gate(60);
  let count=0;
  for(let i=0;i<120;i++){
    const stamp=1+i*(1000/120);
    count+=Number(draw(stamp));
    assert.equal(draw(stamp),false);
  }
  assert.equal(count,60);
  assert.equal(draw(NaN),false);
  assert.equal(draw(3000),true);
  assert.equal(draw(3005),false);
});
test('rendering resolution only changes after sustained pressure or recovery',()=>{
  const resolution=Performance.adaptiveResolution();
  for(let i=0;i<12;i++)assert.equal(resolution.sample(25),1);
  for(let i=0;i<68;i++)resolution.sample(25);
  assert.ok(resolution.scale<=.7&&resolution.scale>=.6);
  resolution.sample(600);
  const reduced=resolution.scale;
  for(let i=0;i<290;i++)resolution.sample(1000/60);
  assert.ok(resolution.scale>reduced);
  for(let i=0;i<2400;i++)resolution.sample(1000/60);
  assert.equal(resolution.scale,1);
  const ratio=Next.budget('fluid',3840,2160,2);
  assert.ok(3840*2160*ratio**2<=1_800_000);
});

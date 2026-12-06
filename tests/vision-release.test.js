'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
test('both fixed-link entries use new VISION runtime paths containing the tested source',()=>{
 const aliases={
  'match-look.js':'match-look-99.js','match-materials.js':'match-materials-96.js','match-presentation.js':'match-presentation-101.js','human-sprites.js':'human-sprites-101.js',
  'software-graphics.js':'software-graphics-101.js','match-graphics.js':'match-graphics-101.js',
  'match-preferences.js':'match-preferences-101.js'
 };
 for(const entry of ['index.html','mobile.html','play.html']){const html=read(entry);for(const dependency of ['assets/models/jersey-landmarks-95.js','match-materials-96.js']){assert.ok(html.includes('./'+dependency+'?v=9.6-cinema'));assert.ok(html.indexOf(dependency)<html.indexOf('human-sprites-101.js'));}}
 for(const [source,production] of Object.entries(aliases)){
  assert.equal(read(production),read(source),production+' must contain the tested implementation');
  for(const entry of ['index.html','mobile.html','play.html']){
   const html=read(entry),version=production==='match-graphics-101.js'?'11.2':['match-presentation-101.js','match-preferences-101.js'].includes(production)?'11.1':production==='software-graphics-101.js'?'11.1-fluido-seguimiento':production.endsWith('-101.js')?'10.0-recovery4':production==='match-look-99.js'?'9.9-masks':'9.6-cinema';
   assert.ok(html.includes('./'+production+'?v='+version));
   assert.ok(!html.includes('./'+source+'?'),'stale CDN paths must not be mixed into this release');
  }
 }
});

test('the stadium presentation stylesheet has a fresh CDN path in both entries',()=>{
 assert.equal(read('match-vision-96.css'),read('match-vision.css'));
 for(const entry of ['index.html','mobile.html','play.html'])assert.ok(read(entry).includes('./match-vision-96.css?v=9.6-cinema'));
});

test('the current release ships its UI, match engine and career save in dependency order',()=>{
 const match = read('match-ui-101.js');
 assert.match(match,/AURA \/ REVOLUTION 11\.2/);
 assert.match(match,/>11\.2 · NEXT</);

 for(const entry of ['index.html','mobile.html','play.html']){
  const html=read(entry);
  assert.match(html,/<title>AURA 27 · REVOLUTION 11\.5/);
  for(const runtime of ['match-engine-99-specials','match-ui-101','evolution-ui-99-control2','game-99','aura-dream-101']){
   assert.ok(html.includes('./'+runtime+'.js?v='+(['match-engine-99-specials','game-99'].includes(runtime)?'11.1':runtime==='match-ui-101'?'11.2':'11.5')));
  }
  assert.ok(html.indexOf('./career-save-102.js')<html.indexOf('./game-99.js'));
  assert.ok(html.includes('./vision-103.css'));
 }
});

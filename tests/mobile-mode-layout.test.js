
"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
test("Canonical and mobile entries share responsive navigation for eight game modes",()=>{
  const index=read("index.html"),mobile=read("mobile.html"),css=read("vision-103.css");
  for(const html of [index,mobile]){
    assert.match(html,/<body class="aura-mobile-entry aura-103">/);
    assert.match(html,/href="\.\/mobile-mode\.css\?v=5\.7"/);
    assert.match(html,/href="\.\/mode-hub\.css/);
    assert.ok(html.indexOf("mode-hub.css")<html.indexOf("mobile-mode.css"));
    assert.ok(html.indexOf("mobile-mode.css")<html.indexOf("vision-103.css"));
  }
  assert.match(css,/grid-template-columns: repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/@media \(max-width: 580px\)/);
  const modes=read("evolution-ui-99-control2.js");
  for(const mode of ["career","quick","draft","pro","cup","ultimate","street","dream"])
    assert.ok(modes.includes('["'+mode+'",'));
});

test("Mode cards display available saved progress on desktop and mobile",()=>{
  const modes=read("evolution-ui-99-control2.js"),css=read("mode-progress.css");
  assert.match(modes,/AuraModeProgress\.progressLabel\(id,progress\)/);
  assert.match(modes,/class="aura-mode-progress"/);
  assert.match(css,/\.aura-mode-progress\{/);
  for(const html of [read("index.html"),read("mobile.html")]){
    assert.match(html,/mode-progress\.js\?v=5\.9/);
    assert.match(html,/mode-progress\.css\?v=5\.9/);
    assert.match(html,/evolution-ui-99-control2\.js/);
  }
});


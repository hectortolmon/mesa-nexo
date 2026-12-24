import {readFile,writeFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8'),write=(p,s)=>writeFile(new URL('../'+p,import.meta.url),s);
const [template,engine,ui,raw]=await Promise.all(['src/loteria-template.html','src/loteria-engine.js','src/loteria-ui.js','collections/loteria-v2.json'].map(read));
const code='const CARDS='+JSON.stringify(JSON.parse(raw)).replaceAll('<','\\u003c')+';\n'+engine.replace(/^export /gm,'')+'\n'+ui;
await write('docs/loteria.html',template.replace('__SCRIPT__','<script>const LIVE_ENABLED=false;\n'+code+'</script>'));
await write('public/loteria-live.html',template.replace('__SCRIPT__','<script src="/loteria-v2.js"></script>'));
await write('public/loteria-v2.js','const LIVE_ENABLED=true;\n'+code);

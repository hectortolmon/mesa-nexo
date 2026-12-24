import {readFile,writeFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8'),write=(p,s)=>writeFile(new URL('../'+p,import.meta.url),s);
const [rawTemplate,engine,ui,raw,art]=await Promise.all(['src/loteria-template.html','src/loteria-engine.js','src/loteria-ui.js','collections/loteria-v2.json','src/loteria-art.base64'].map(read));
const template=rawTemplate.replace('__ART__','url(data:image/webp;base64,'+art.trim()+')').replace('__ART_CLASS__','');
const code='const CARDS='+JSON.stringify(JSON.parse(raw)).replaceAll('<','\\u003c')+';\n'+engine.replace(/^export /gm,'')+'\n'+ui;
await write('docs/loteria.html',template.replace('__SCRIPT__','<script>const LIVE_ENABLED=false;\n'+code+'</script>'));
await write('public/loteria-live.html',template.replace('__SCRIPT__','<script src="/loteria-v2.js"></script>'));
await write('public/loteria-v2.js','const LIVE_ENABLED=true;\n'+code);

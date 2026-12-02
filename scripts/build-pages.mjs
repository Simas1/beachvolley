import {execFileSync} from 'node:child_process';
import {cp, readFile, writeFile} from 'node:fs/promises';

const releasePaths=['docs','scripts/build-pages.mjs','.github/workflows/pages.yml'];
const count=execFileSync('git',['rev-list','--count','HEAD','--',...releasePaths],{encoding:'utf8'}).trim();
const version='v'+count;
await cp('docs','dist',{recursive:true});
for(const file of ['index.html','sw.js']){
  const path='dist/'+file;
  const source=await readFile(path,'utf8');
  if(!source.includes('v-dev'))throw Error('Missing version marker in '+file);
  await writeFile(path,source.replace('v-dev',version));
}
console.log('Built BeachVolley '+version);

// Use exactly the same verified, same-arm site labels as the parameter filters.
import fs from 'node:fs';
import {targetSites} from '../assets/research-map.mjs';
import {composeCourseIndex} from '../assets/tpbm-course.mjs';
const read=name=>JSON.parse(fs.readFileSync(new URL('../assets/'+name+'.json',import.meta.url),'utf8'));
const {papers}=composeCourseIndex(read('tpbm-parameters'),read('tpbm-course-arms'));
const bySite=new Map();
for(const paper of papers)for(const entries of Object.values(paper.groups)){
  for(const site of targetSites({entries})){
    if(!bySite.has(site))bySite.set(site,new Set());
    bySite.get(site).add(paper.id);
  }
}
const counts=Object.fromEntries([...bySite].map(([site,ids])=>[site,ids.size]));
fs.writeFileSync(new URL('../assets/target-counts.json',import.meta.url),JSON.stringify(counts)+'\n');

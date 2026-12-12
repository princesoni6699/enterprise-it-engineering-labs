import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial,act,createRecord,csv} from '../shared/engine.js';
import {resources} from '../shared/resources.js';
import {cases} from '../shared/soc-model.js';
import {manageDirectory,runReport} from '../shared/workflows.js';
import {refreshExampleIdentities} from '../shared/example-identities.js';
import {nextAsset} from '../shared/asset-ids.js';

const ad='01-active-directory-lab', intune='03-intune-endpoint-lab', ps='02-powershell-automation';
test('asset IDs agree across the inventory, directory, reports, sign-in evidence and CSV',()=>{
 const names=initial(intune).records.map(r=>r.name);
 assert.deepEqual(names,['PC592135','PC592136','PC592137']);
 assert.deepEqual(resources[ad].filter(r=>r.type==='Computer').map(r=>r.name),names.slice(0,2));
 assert.ok(cases[0].events.some(e=>e.detail.includes(names[0])));
 assert.ok(csv(initial(intune).records).includes(names[0]));
 for(const report of ['disk','health','services']){
  assert.equal(JSON.parse(act(initial(ps),report,'Run report').output)[0].device,names[0]);
  assert.equal(JSON.parse(runReport(initial(ps),report).output).results[0].device,names[0]);
 }
});

test('enrolment suggests the next unused ID and validates normalised numbers',()=>{
 const s=initial(intune);
 assert.equal(nextAsset(s.records),'PC592138');
 const enrolled=createRecord(s,intune,'592138');
 assert.equal(enrolled.records.at(-1).name,'PC592138');
 assert.equal(enrolled.audit[0].target,'PC592138');
 assert.equal(nextAsset(enrolled.records),'PC592139');
 assert.throws(()=>createRecord(enrolled,intune,'pc592138'),/exists/);
 assert.throws(()=>createRecord(s,intune,'PC532135'),/asset ID/);
 assert.equal(act(enrolled,enrolled.records.at(-1).id,'Remediate').records.at(-1).status,'Compliant');
});

test('only computers use the directory asset convention',()=>{
 const s=manageDirectory(initial(ad),{kind:'Computer',name:'pc592138'});
 assert.equal(s.resources.at(-1).name,'PC592138');
 assert.equal(nextAsset(s.resources),'PC592139');
 assert.throws(()=>manageDirectory(s,{kind:'Computer',name:'592138'}),/exists/);
 assert.throws(()=>manageDirectory(s,{kind:'Computer',name:'PC59212'}),/asset ID/);
 assert.equal(manageDirectory(s,{kind:'Security group',name:'Payroll'}).resources.at(-1).name,'Payroll');
});

test('returning visitors keep notes, custom records, workflow results and internal IDs',()=>{
 const saved={records:[{id:'d1',name:'BRI-LT-014',status:'Compliant'},{id:'custom',name:'Visitor PC'}],
  notes:'BRI-LT-014',audit:[{target:'BRI-LT-014'}],resources:[{id:'health',name:'BRI-LT-014 · Spooler'}]};
 const next=refreshExampleIdentities(saved,intune);
 assert.deepEqual(next.records,[{id:'d1',name:'PC592135',status:'Compliant'},saved.records[1]]);
 assert.equal(next.notes,saved.notes);
 assert.equal(next.audit[0].target,'PC592135');
 assert.equal(next.resources[0].name,'PC592135 · Spooler');
 assert.deepEqual(refreshExampleIdentities(next,intune),next);
 const reports={...initial(ps),output:'[{"device":"BRI-LT-021"}]'};
 assert.equal(JSON.parse(refreshExampleIdentities(reports,ps).output)[0].device,'PC592136');
 const directory={...initial(ad),resources:[{id:'computer1',name:'BRI-WS-014',state:'Disabled'}]};
 assert.equal(refreshExampleIdentities(directory,ad).resources[0].name,'PC592135');
});

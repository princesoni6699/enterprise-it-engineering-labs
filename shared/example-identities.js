import {assets} from './asset-ids.js';
const replacements=[['Maya Chen','Charlotte Bennett'],['Liam Patel','Oliver Hughes'],['Ava Reed','Emily Wilson'],['maya.chen','charlotte.bennett'],['liam.patel','oliver.hughes'],['ava.reed','emily.wilson']];
// Preserve visitor notes and workflow progress when upgrading existing lab sessions.
export function refreshExampleIdentities(saved, labId){
 const state=structuredClone(saved);
 function rename(value){if(typeof value!=='string')return value;for(const [before,after] of replacements)value=value.replaceAll(before,after);return value.replace(/\bMaya\b/g,'Charlotte').replace(/\bLiam\b/g,'Oliver').replace(/\bAva\b/g,'Emily');}
 for(const collection of [state.records,state.resources,state.audit]){
  if(Array.isArray(collection))for(const item of collection)for(const key of ['name','owner','account','state','detail','action','target'])if(key in item)item[key]=rename(item[key]);
 }
 if(state.output)state.output=rename(state.output);
 refreshAssets(state,labId);
 return state;
}

// Upgrade only the sample inventory and its generated references. Visitor notes,
// arbitrary names and the internal IDs used for actions stay untouched.
function refreshAssets(state,labId) {
 const legacy = {
  'BRI-LT-014':assets.d1, 'BRI-LT-021':assets.d2, 'BRI-LT-032':assets.d3,
  'BRI-WS-014':assets.d1, 'BRI-WS-021':assets.d2
 };
 const replace = text => text?.replace(/\bBRI-(?:LT|WS)-\d{3}\b/g, id => legacy[id] || id);
 if (labId === '03-intune-endpoint-lab') {
  for (const device of state.records) {
   if (assets[device.id] && legacy[device.name] === assets[device.id]) device.name = assets[device.id];
  }
  for (const item of state.resources || []) if (item.id === 'health') item.name = replace(item.name);
 } else if (labId === '01-active-directory-lab') {
  for (const item of state.resources || []) {
   if (['computer1','computer2'].includes(item.id)) item.name = replace(item.name);
   if (['ou1','ou2'].includes(item.id)) item.detail = replace(item.detail);
  }
 } else if (labId === '02-powershell-automation' && state.output) {
  state.output = state.output.replace(/("device"\s*:\s*")BRI-LT-\d{3}"/g, replace);
  return;
 } else return;
 for (const event of state.audit) {
  if (legacy[event.target] || event.target === 'BRI-LT-014 · Spooler') event.target = replace(event.target);
 }
}

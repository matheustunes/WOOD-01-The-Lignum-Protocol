import { CAMPAIGN_FOREST } from '../levels/campaignForest.js';
import { SAWMILL } from '../levels/sawmill.js';
import { CORE } from '../levels/core.js';

const KEY='wood01.campaign.v1';
const bools=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>typeof v==='boolean');
const time=v=>Number.isFinite(v)&&v>=0&&v<=15000;
// Coordinates used before the 16.2 cover correction and its first migration.
const LEGACY_CHECKPOINTS={sawmill:{6800:6850,6834:6850,15500:15450,15481:15450},core:{2550:2600,2579:2600}};
export function normalizeSnapshot(snapshot,stage='forest'){
  const x=LEGACY_CHECKPOINTS[stage]?.[snapshot?.x];
  return x===undefined?snapshot:{...snapshot,x};
}
export function validSnapshot(s,stage='forest'){
  s=normalizeSnapshot(s,stage);
  const level=stage==='core'?CORE:stage==='sawmill'?SAWMILL:CAMPAIGN_FOREST;
  if(!s||typeof s!=='object'||!Number.isInteger(s.waves)||s.waves<0||s.waves>level.waves.length)return false;
  if(s.tutorial!==undefined&&(!s.tutorial||!Array.isArray(s.tutorial.seen)||!Array.isArray(s.tutorial.completed)||![...s.tutorial.seen,...s.tutorial.completed].every(v=>typeof v==='string'&&v.length<=32)))return false;
  const point=level.checkpoints.find(p=>p.x===s.x);
  if(s.x===140?s.waves!==0:!point||s.waves!==point.waves)return false;
  return Number.isFinite(s.hp)&&s.hp>0&&s.hp<=100&&s.weapon&&typeof s.weapon.double==='boolean'&&typeof s.weapon.spread==='boolean'&&time(s.weapon.rapidRemaining)&&time(s.shieldRemaining)&&Array.isArray(s.upgrades)&&s.upgrades.every(v=>['doubleCut','doubleShot','overcharge'].includes(v))&&bools(s.opened,level.chests.length)&&bools(s.logs,level.logs.length);
}
export function loadCampaign(){
  try{const raw=localStorage.getItem(KEY);if(!raw)return null;const data=JSON.parse(raw);if(data?.version!==1||!['forest','sawmill','core'].includes(data.currentId)||!Array.isArray(data.completed))return null;const done=data.completed.join(',');if(data.status==='victory'&&data.currentId==='core'&&done==='forest,sawmill,core')return data;if(data.status==='awaiting-stage'&&((data.currentId==='forest'&&done==='forest')||(data.currentId==='sawmill'&&done==='forest,sawmill')))return data;const completed=data.currentId==='forest'?'':data.currentId==='sawmill'?'forest':'forest,sawmill';if(data.status==='playing'&&done===completed&&validSnapshot(data.checkpoint,data.currentId)){data.checkpoint=normalizeSnapshot(data.checkpoint,data.currentId);return data;}return null;}catch{return null;}
}
export function saveCampaign(snapshot,stage='forest'){
  snapshot=normalizeSnapshot(snapshot,stage);
  if(!['forest','sawmill','core'].includes(stage)||!validSnapshot(snapshot,stage))return false;
  try{localStorage.setItem(KEY,JSON.stringify({version:1,currentId:stage,status:'playing',completed:stage==='forest'?[]:stage==='sawmill'?['forest']:['forest','sawmill'],checkpoint:snapshot}));return true;}catch{return false;}
}
export function clearCampaign(){try{localStorage.removeItem(KEY);return true;}catch{return false;}}
export function saveCompletion(stage='forest'){try{localStorage.setItem(KEY,JSON.stringify({version:1,currentId:stage,status:'awaiting-stage',completed:stage==='forest'?['forest']:['forest','sawmill'],checkpoint:null}));return true;}catch{return false;}}
export function initialSnapshot(){return {x:140,waves:0,hp:100,weapon:{double:false,spread:false,rapidRemaining:0},upgrades:[],shieldRemaining:0,opened:CAMPAIGN_FOREST.chests.map(()=>false),logs:CAMPAIGN_FOREST.logs.map(()=>false)};}
export function initialMillSnapshot(transfer){const base=initialSnapshot();return {...base,...(transfer||{}),x:140,waves:0,opened:SAWMILL.chests.map(()=>false),logs:SAWMILL.logs.map(()=>false)};}
export function initialCoreSnapshot(transfer){const base=initialSnapshot();return {...base,...(transfer||{}),x:140,waves:0,opened:CORE.chests.map(()=>false),logs:CORE.logs.map(()=>false)};}
export function saveVictory(){try{localStorage.setItem(KEY,JSON.stringify({version:1,currentId:'core',status:'victory',completed:['forest','sawmill','core'],checkpoint:null}));return true;}catch{return false;}}

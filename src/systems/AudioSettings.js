const KEY='wood01.audio.v1';
const defaults=()=>({master:0.8,music:0.7,effects:0.8,ui:0.8,muted:false});
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&['music','effects','ui'].every(k=>Number.isFinite(d[k])&&d[k]>=0&&d[k]<=1)&&typeof d.muted==='boolean'){const master=Number.isFinite(d.master)&&d.master>=0&&d.master<=1?d.master:0.8;return {...d,master};}}catch{}return defaults();}
export const audioSettings=load();
export function changeAudio(key){if(key==='muted')audioSettings.muted=!audioSettings.muted;else if(['master','music','effects','ui'].includes(key))audioSettings[key]=Math.round(((audioSettings[key]+.2)%1.2)*10)/10;try{localStorage.setItem(KEY,JSON.stringify(audioSettings));}catch{}return audioSettings;}

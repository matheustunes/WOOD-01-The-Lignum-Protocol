/* Valida estruturalmente os WAVs declarados no AudioManager e calcula medidas
 * de sinal e continuidade de loops. Não substitui a avaliação auditiva humana. */
// fs lê os arquivos, path constrói caminhos e assert verifica expectativas.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const dir=path.join(__dirname,'../public/assets/audio');
const manager=fs.readFileSync(path.join(__dirname,'../src/systems/AudioManager.js'),'utf8');
// Extrai as chaves das listas exportadas no código do gerenciador de áudio.
// matchAll percorre cada nome entre aspas e Array.from converte o resultado em array.
const names=key=>Array.from(manager.match(new RegExp(`export const ${key}=\\[([^\\]]+)\\]`))[1].matchAll(/'([^']+)'/g),m=>m[1]);
// map acrescenta prefixos e extensão; o operador spread reúne músicas e efeitos.
// O teste espera os 40 arquivos existentes no conjunto avaliado.
const files=[...names('MUSIC_KEYS').map(n=>`music-${n}.wav`),...names('EFFECT_KEYS').map(n=>`sfx-${n}.wav`)];
assert.equal(files.length,40);
const levels=[];
// Cada arquivo é aberto como Buffer. Os campos em posições fixas identificam
// RIFF/WAVE, PCM, canal mono e amostras de 16 bits em ordem little-endian.
for(const file of files){
  const b=fs.readFileSync(path.join(dir,file));
  assert.equal(b.toString('ascii',0,4),'RIFF',file);assert.equal(b.toString('ascii',8,12),'WAVE',file);
  assert.equal(b.readUInt16LE(20),1,file);assert.equal(b.readUInt16LE(22),1,file);assert.equal(b.readUInt16LE(34),16,file);
  // Cada amostra assinada de 16 bits é dividida por 32768 para a escala -1..1.
  // peak acompanha a maior magnitude; sum acumula quadrados para o valor RMS.
  let peak=0,sum=0,clipped=0;const count=(b.length-44)/2;
  for(let i=44;i<b.length;i+=2){const sample=b.readInt16LE(i)/32768;peak=Math.max(peak,Math.abs(sample));sum+=sample*sample;if(Math.abs(sample)>=.999)clipped++;}
  assert.equal(clipped,0,`${file}: clipped samples`);assert(peak>0,`${file}: silence`);
  // A diferença entre primeira e última amostra identifica possível salto na
  // borda do loop; a tolerância é 0,001 na escala normalizada.
  if(file.startsWith('music-')){
    const edge=Math.abs(b.readInt16LE(44)-b.readInt16LE(b.length-2))/32768;
    assert(edge<.001,`${file}: discontinuity ${edge}`);levels.push({file,peak,rms:Math.sqrt(sum/count),edge});
  }
}
// slice copia a lista antes de ordenar; a comparação apresenta menor e maior RMS.
const sorted=levels.slice().sort((a,b)=>a.rms-b.rms);
console.log(`PASS ${files.length} WAVs; ${levels.length} loop boundaries; no clipped source samples`);
console.log(`RMS music min ${sorted[0].file}=${sorted[0].rms.toFixed(4)}, max ${sorted.at(-1).file}=${sorted.at(-1).rms.toFixed(4)}, ratio ${(sorted.at(-1).rms/sorted[0].rms).toFixed(2)}`);

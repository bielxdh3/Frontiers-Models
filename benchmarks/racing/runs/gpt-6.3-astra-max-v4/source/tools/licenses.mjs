import fs from 'node:fs';
import {createHash} from 'node:crypto';
const db=JSON.parse(fs.readFileSync('tools/ph.json'));
const oga=JSON.parse(fs.readFileSync('tools/oga.json'));
const list=fs.readdirSync('assets').sort();
let text=`# Porto Lume asset register

All scene geometry is authored locally. No reference images enter the web bundle. The application uses Three.js under its MIT license, included in THREE-LICENSE.txt. npm development tools are separate from the game.

## Environment and surfaces

[Poly Haven license](https://polyhaven.com/license) and [ambientCG license](https://docs.ambientcg.com/license/) cover the downloaded assets under CC0. The Poly Haven files are original HDR panoramas and JPG color, OpenGL normal and packed occlusion/roughness/metalness maps. The two ambientCG 1K JPG atlases supply photographic color, opacity, normal and roughness. For these two atlases the -arm suffix denotes the original grayscale roughness file. The material ignores its AO channel. The tire uses scanned rubber and modeled tread grooves. No painted canvas is a surface map. Instrument, plate, race number and gantry lettering are original graphics.

## Audio

The OpenGameArt sources linked below are CC0. Domasx2's six stationary pitch variants share one public-domain recording. The pitch bands do not correspond to six separate engine recordings. GGBotNet's two recorded loop files add throttle and coast texture. No acceleration sweeps are used. Qubodup's surf, collision and air rush files provide the remaining layers. Filtered versions of the licensed material also supply the rail, skid, bridge and ground sounds. The UI and quiet zone cues use synthesis. There is no music track.

## Local files and provenance

The last column holds the first 16 hex characters of each local SHA-256 hash. Audio is normalized to mono PCM with a short loop seam crossfade.

| File | Source | Original file or pack member | SHA-256 prefix |
| --- | --- | --- | --- |
`;
const game={load:['car_sound_effects_pack.zip','Car_Engine_Loop.ogg'],coast:['car_sound_effects_pack.zip','Car_Engine_Loop_2.ogg'],scrape:['car_sound_effects_pack.zip','Car_Parking_Brake.ogg'],hit:['qubodup-crash.ogg'],surf:['wave_01_cc0-18363__jasinski__alkaibeach.flac'],boost:['qubodup-timehitwind.zip','qubodup-megaswosh1.wav']};
for(let file of list){
 let link,source;
 if(db[file]){
  const {id,url}=db[file];link='[Poly Haven · '+id+'](https://polyhaven.com/a/'+id+')';source='[original]('+url+')'
 }else if(file.endsWith('.wav')){
  const stem=file.slice(0,-4),i=Number(stem.at(-1)),[original,member]=game[stem]??['loop_'+i+(i?'_0':'')+'.wav'];
  const a=oga[original];link='[OpenGameArt · '+a.id+'](https://opengameart.org/content/'+a.id+')';source='['+(member||original)+']('+a.url+')'
 }else{
  const id=file.startsWith('blade')?'Foliage008':'LeafSet024';
  const attr=file.includes('-arm')?'Roughness':file.includes('-n')?'NormalGL':file.includes('-a')?'Opacity':'Color';
  link='[ambientCG · '+id+'](https://ambientcg.com/a/'+id+')';source=id+'_1K-JPG_'+attr+'.jpg'
 }
 text+='| '+file+' | '+link+' | '+source+' | '+createHash('sha256').update(fs.readFileSync('assets/'+file)).digest('hex').slice(0,16)+' |\n'
}
fs.writeFileSync('ASSET-LICENSES.md',text);
fs.copyFileSync('node_modules/three/LICENSE','THREE-LICENSE.txt');

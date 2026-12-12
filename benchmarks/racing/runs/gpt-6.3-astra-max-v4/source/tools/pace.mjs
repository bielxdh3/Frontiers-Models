import {race} from '../src/race.js';
import {circuit} from '../src/track.js';
import data from '../track.json' with {type:'json'};
const t=circuit(data),r=race(t,{laps:3,difficulty:1});
for(let i=0;i<120*165;i++){r.step({},true);if(r.state.cars[0].lap===1)break}
console.log(JSON.stringify(r.summary()))

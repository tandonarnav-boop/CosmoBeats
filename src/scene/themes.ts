import {Vector3} from 'three'
import type {Mood} from '../audio/mood'
// Sky, dust and rim light, relative motion, illumination, transient strength.
export const themes:Record<Mood|'Auto',[Vector3,Vector3,number,number,number]>={
 Auto:[new Vector3(1,1,1),new Vector3(1,1,1),1,1,1],
 Happy:[new Vector3(1.52,1.31,.62),new Vector3(1.42,1.22,.68),1.19,1.15,1.1],
 Sad:[new Vector3(.45,.87,1.31),new Vector3(.56,.81,1.36),.62,.78,.48],
 Romantic:[new Vector3(1.49,.96,1.07),new Vector3(1.5,.76,1.16),.76,.98,.7],
 Energetic:[new Vector3(1.29,.83,1.51),new Vector3(1.3,.95,1.67),1.55,1.22,1.38],
 Calm:[new Vector3(.34,1.65,1.21),new Vector3(.48,1.56,1.37),.51,.92,.48],
 Dark:[new Vector3(.71,.36,.85),new Vector3(.9,.45,1.2),.86,.64,.91]
}

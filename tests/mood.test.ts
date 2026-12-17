import {expect,it} from 'vitest'
import {estimate,sampleMood,clearMood} from '../src/audio/mood'
import {signal} from '../src/state/config'
it('estimates contrasting descriptors and flags ambiguous profiles',()=>{
 expect(estimate({energy:.76,brightness:.28,weight:.4,rhythm:.89}).name).toBe('Energetic')
 expect(estimate({energy:.08,brightness:.28,weight:.18,rhythm:.14}).name).toBe('Calm')
 expect(estimate({energy:.27,brightness:.2,weight:.23,rhythm:.33}).ambiguous).toBe(true)
})
it('waits for a complete window and clears after silence',()=>{
 clearMood();signal.energy=.3
 sampleMood(2,false,true);expect(signal.mood).toBe('')
 sampleMood(3,false,true);expect(signal.mood).toBeTruthy()
 sampleMood(2,false,false);expect(signal.mood).toBe('')
})

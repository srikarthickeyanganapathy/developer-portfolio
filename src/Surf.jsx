import {useEffect,useRef,useState} from 'react'
import {Volume2,VolumeX} from 'lucide-react'

// Filtered noise swells mimic the wash of surf. Created only on user gesture.
function makeSurf(){
  const audio=new AudioContext()
  const buffer=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
  const data=buffer.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const source=audio.createBufferSource()
  source.buffer=buffer;source.loop=true
  const low=audio.createBiquadFilter()
  low.frequency.value=770
  const gain=audio.createGain()
  gain.gain.value=.105
  const swell=audio.createOscillator(),volume=audio.createGain()
  swell.frequency.value=.14
  volume.gain.value=.079
  swell.connect(volume).connect(gain.gain)
  source.connect(low).connect(gain).connect(audio.destination)
  source.start();swell.start()
  return audio
}

export default function Surf(){
  const ref=useRef(null)
  const [enabled,setEnabled]=useState(false)
  useEffect(()=>()=>{ref.current?.close()},[])
  async function toggle(){
    ref.current??=makeSurf()
    if(enabled)await ref.current.suspend()
    else await ref.current.resume()
    setEnabled(!enabled)
  }
  return <button className="glass btn sound" aria-pressed={enabled} title="Ocean sounds" aria-label="Ocean sounds" onClick={toggle}>{enabled?<Volume2/>:<VolumeX/>}<span>Audio {enabled?'on':'off'}</span></button>
}

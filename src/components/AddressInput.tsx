import { useEffect, useRef, useState } from 'react'
export function AddressInput({ value, onChange, ariaLabel }: { value:string; onChange:(v:string)=>void; ariaLabel?:string }) {
  const [suggestions,setSuggestions]=useState<string[]>([])
  const timer=useRef<number|undefined>(undefined)
  useEffect(()=>()=>window.clearTimeout(timer.current),[])
  function change(v:string){
    onChange(v)
    window.clearTimeout(timer.current)
    if(v.trim().length<4){ setSuggestions([]); return }
    timer.current=window.setTimeout(async()=>{
      try{
        const r=await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(v)}`)
        const data=await r.json() as {display_name:string}[]
        setSuggestions(data.map(d=>d.display_name))
      }catch{ setSuggestions([]) }
    },600)
  }
  return <div className="address-input">
    <input value={value} onChange={e=>change(e.target.value)} aria-label={ariaLabel} autoComplete="street-address" />
    {suggestions.length ? <div className="address-suggestions">
      {suggestions.map(s=><button type="button" key={s} onClick={()=>{onChange(s);setSuggestions([])}}>{s}</button>)}
    </div> : null}
  </div>
}

import { useMemo, useState } from 'react'
const CODES = (Intl as unknown as { supportedValuesOf?: (k:string)=>string[] }).supportedValuesOf?.('currency') ?? ['USD','EUR','BRL','CAD']
export function CurrencyPicker({ value, onChange, label }: { value:string; onChange:(v:string)=>void; label:string }) {
  const [open,setOpen]=useState(false); const [q,setQ]=useState('')
  const names=useMemo(()=>{ try { return new Intl.DisplayNames(['en'],{type:'currency'}) } catch { return null } },[])
  const list=CODES.filter(c=>!q||c.toLowerCase().includes(q.toLowerCase())||(names?.of(c)??'').toLowerCase().includes(q.toLowerCase()))
  return <div className="currency-picker">
    <button type="button" className="secondary-button" onClick={()=>setOpen(true)} aria-label={label}>{value} · {names?.of(value)??value}</button>
    {open ? <div className="currency-modal" role="dialog" aria-label={label}>
      <div className="currency-box">
        <div className="currency-head"><strong>{label}</strong><button type="button" onClick={()=>setOpen(false)}>×</button></div>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search currencies" />
        <div className="currency-list">{list.map(c=><button type="button" key={c} className={c===value?'active':''} onClick={()=>{onChange(c);setOpen(false)}}>{c} · {names?.of(c)??c}{c===value?' ✓':''}</button>)}</div>
      </div>
    </div> : null}
  </div>
}

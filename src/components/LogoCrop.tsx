import { useRef, useState } from 'react'
export function LogoCrop({ src, onCancel, onCrop, labels }: { src:string; onCancel:()=>void; onCrop:(d:string)=>void; labels:{title:string;hint:string;cancel:string;crop:string} }) {
  const [box,setBox]=useState({x:10,y:10,w:80,h:80})
  const drag=useRef<{mode:string;sx:number;sy:number;box:typeof box}|null>(null)
  const wrap=useRef<HTMLDivElement>(null)
  function move(e:React.PointerEvent){
    if(!drag.current||!wrap.current) return
    const r=wrap.current.getBoundingClientRect()
    const dx=(e.clientX-drag.current.sx)/r.width*100, dy=(e.clientY-drag.current.sy)/r.height*100
    const b=drag.current.box
    if(drag.current.mode==='move') setBox({...b,x:Math.max(0,Math.min(100-b.w,b.x+dx)),y:Math.max(0,Math.min(100-b.h,b.y+dy))})
    else setBox({...b,w:Math.max(10,Math.min(100-b.x,b.w+dx)),h:Math.max(10,Math.min(100-b.y,b.h+dy))})
  }
  function crop(){
    const img=new Image(); img.onload=()=>{
      const c=document.createElement('canvas')
      c.width=Math.round(img.width*box.w/100); c.height=Math.round(img.height*box.h/100)
      c.getContext('2d')?.drawImage(img,img.width*box.x/100,img.height*box.y/100,c.width,c.height,0,0,c.width,c.height)
      onCrop(c.toDataURL('image/png'))
    }; img.src=src
  }
  return <div className="currency-modal" role="dialog" aria-label={labels.title}><div className="currency-box">
    <strong>{labels.title}</strong><p>{labels.hint}</p>
    <div ref={wrap} className="logo-crop-wrap" onPointerMove={move} onPointerUp={()=>{drag.current=null}}>
      <img src={src} alt="" draggable={false}/>
      <div className="logo-crop-box" style={{left:`${box.x}%`,top:`${box.y}%`,width:`${box.w}%`,height:`${box.h}%`}}
        onPointerDown={e=>{drag.current={mode:'move',sx:e.clientX,sy:e.clientY,box}}}>
        <span className="logo-crop-handle" onPointerDown={e=>{e.stopPropagation();drag.current={mode:'resize',sx:e.clientX,sy:e.clientY,box}}}/>
      </div>
    </div>
    <div className="inline-actions">
      <button className="secondary-button" onClick={onCancel}>{labels.cancel}</button>
      <button className="primary-button" onClick={crop}>{labels.crop}</button>
    </div>
  </div></div>
}

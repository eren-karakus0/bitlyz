"use client";
import { fmtUSD } from "../lib/format";
export default function PriceChart({data}:{data:Array<{t:number;v:number}>}){
  if(!data || data.length<2) return null;
  const vals=data.map(d=>d.v);
  const max=Math.max(...vals), min=Math.min(...vals);
  const pts=data.map((d,i)=>{
    const x=(i/(data.length-1))*100;
    const y=100-((d.v-min)/(max-min||1))*100;
    return `${x},${y}`;
  }).join(" ");
  return (
    <div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline fill="none" stroke="currentColor" strokeWidth="2" points={pts} />
      </svg>
      <div className="axis"><span>Min: {fmtUSD(min,2)}</span><span>Max: {fmtUSD(max,2)}</span></div>
    </div>
  );
}

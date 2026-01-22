"use client";
import { fmtUSD } from "../lib/format";
export default function VolumeChart({data}:{data:Array<{t:number;v:number}>}){
  if(!data || data.length<2) return null;
  const vals=data.map(d=>d.v);
  const max=Math.max(...vals);
  const avg=vals.reduce((a,b)=>a+b,0)/vals.length;
  const w=100/data.length;
  return (
    <div>
      <svg className="volsvg" viewBox="0 0 100 100" preserveAspectRatio="none">
        {(() => {
          const y = 100 - ((avg/(max||1))*100);
          return <line x1="0" x2="100" y1={y} y2={y} stroke="currentColor" opacity="0.35" strokeWidth="0.7" />;
        })()}
        {data.map((d,i)=>{
          const h=(d.v/(max||1))*100;
          const y=100-h;
          const darker=d.v>=avg;
          return <rect key={i} x={i*w+0.2} y={y} width={Math.max(0.25,w-0.45)} height={h} fill="currentColor" opacity={darker?0.8:0.5}/>;
        })}
      </svg>
      <div className="axis"><span>Ort: {fmtUSD(avg,0)}</span><span>Maks: {fmtUSD(max,0)}</span></div>
    </div>
  );
}

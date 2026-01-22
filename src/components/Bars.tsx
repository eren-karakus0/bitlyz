
'use client';
export default function Bars({data}:{data:number[]}){
 const max=Math.max(...data);
 const w=100/data.length;
 return <svg className='volsvg' viewBox='0 0 100 100' preserveAspectRatio='none'>
 {data.map((v,i)=>{
  const h=(v/(max||1))*100;
  return <rect key={i} x={i*w} y={100-h} width={w-0.3} height={h} fill='currentColor' opacity='0.6'/>;
 })}
 </svg>;
}

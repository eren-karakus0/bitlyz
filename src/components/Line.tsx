
'use client';
export default function Line({data}:{data:number[]}){
 const max=Math.max(...data),min=Math.min(...data);
 const pts=data.map((v,i)=>{
  const x=(i/(data.length-1))*100;
  const y=100-((v-min)/(max-min||1))*100;
  return `${x},${y}`;
 }).join(' ');
 return <svg viewBox='0 0 100 100' preserveAspectRatio='none'><polyline fill='none' stroke='currentColor' strokeWidth='2' points={pts}/></svg>;
}

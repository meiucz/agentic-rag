import React, { useRef, useEffect, useState } from "react";

const CHART_COLORS = ["#1d4ed8","#0ea5e9","#06b6d4","#10b981","#84cc16","#f59e0b","#ef4444","#8b5cf6","#ec4899","#14b8a6"];
const DARK_COLORS  = ["#3b82f6","#38bdf8","#22d3ee","#34d399","#a3e635","#fbbf24","#f87171","#a78bfa","#f472b6","#2dd4bf"];

function detectTrend(data, yKey) {
  if (!data || data.length < 3) return "none";
  const vals = data.map(d => parseFloat(d[yKey])).filter(v => !isNaN(v));
  if (vals.length < 3) return "none";
  const half = Math.floor(vals.length/2);
  const avg1 = vals.slice(0,half).reduce((a,b)=>a+b,0)/half;
  const avg2 = vals.slice(half).reduce((a,b)=>a+b,0)/(vals.length-half);
  const diff = (avg2-avg1)/(avg1||1);
  return diff > 0.05 ? "up" : diff < -0.05 ? "down" : "flat";
}

function fmt(n) {
  const x = parseFloat(n); if(isNaN(x)) return "";
  if(Math.abs(x)>=1e9) return (x/1e9).toFixed(1)+"B";
  if(Math.abs(x)>=1e6) return (x/1e6).toFixed(1)+"M";
  if(Math.abs(x)>=1e3) return (x/1e3).toFixed(1)+"K";
  return x.toFixed(x%1===0?0:2);
}

function BarChart({data,xKey,yKey,dark}){
  const max=Math.max(...data.map(d=>parseFloat(d[yKey])||0));
  const C=dark?DARK_COLORS:CHART_COLORS;
  const W=480,H=220,PL=56,PR=16,PT=16,PB=56;
  const cW=W-PL-PR,cH=H-PT-PB;
  const bW=Math.max(8,Math.min(40,(cW/data.length)*0.7));
  const gap=cW/data.length;
  return(<svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",maxWidth:W,height:"auto"}}>
    {[0,.25,.5,.75,1].map(t=>{const y=PT+cH*(1-t);return(<g key={t}>
      <line x1={PL} y1={y} x2={W-PR} y2={y} stroke={dark?"#2a2d3a":"#e8ecf0"} strokeWidth="1"/>
      <text x={PL-6} y={y+4} textAnchor="end" fontSize="9" fill={dark?"#64748b":"#94a3b8"}>{fmt(max*t)}</text>
    </g>)})}
    {data.map((d,i)=>{const val=parseFloat(d[yKey])||0;const bH=(val/max)*cH;const x=PL+i*gap+(gap-bW)/2;const y=PT+cH-bH;return(<g key={i}>
      <rect x={x} y={y} width={bW} height={bH} fill={C[i%C.length]} rx="3" opacity="0.9"><title>{`${d[xKey]}: ${fmt(val)}`}</title></rect>
      <text x={x+bW/2} y={H-PB+14} textAnchor="middle" fontSize="9" fill={dark?"#64748b":"#94a3b8"}
        transform={data.length>8?`rotate(-35,${x+bW/2},${H-PB+14})`:""}>
        {String(d[xKey]).slice(0,12)}
      </text>
    </g>)})}
    <line x1={PL} y1={PT} x2={PL} y2={PT+cH} stroke={dark?"#2a2d3a":"#e8ecf0"} strokeWidth="1"/>
  </svg>);
}

function LineChart({data,xKey,yKey,dark}){
  const vals=data.map(d=>parseFloat(d[yKey])||0);
  const max=Math.max(...vals),min=Math.min(...vals),range=max-min||1;
  const W=480,H=200,PL=56,PR=20,PT=20,PB=50;
  const cW=W-PL-PR,cH=H-PT-PB;
  const color=dark?"#3b82f6":"#1d4ed8";
  const pts=data.map((d,i)=>({x:PL+(i/(data.length-1||1))*cW,y:PT+cH-((vals[i]-min)/range)*cH}));
  const path=pts.map((p,i)=>`${i===0?"M":"L"}${p.x},${p.y}`).join(" ");
  const area=path+` L${pts[pts.length-1].x},${PT+cH} L${pts[0].x},${PT+cH} Z`;
  return(<svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",maxWidth:W,height:"auto"}}>
    <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={color} stopOpacity="0.2"/>
      <stop offset="100%" stopColor={color} stopOpacity="0"/>
    </linearGradient></defs>
    {[0,.25,.5,.75,1].map(t=>{const y=PT+cH*(1-t);return(<g key={t}>
      <line x1={PL} y1={y} x2={W-PR} y2={y} stroke={dark?"#2a2d3a":"#e8ecf0"} strokeWidth="1"/>
      <text x={PL-6} y={y+4} textAnchor="end" fontSize="9" fill={dark?"#64748b":"#94a3b8"}>{fmt(min+range*t)}</text>
    </g>)})}
    <path d={area} fill="url(#ag)"/>
    <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round"/>
    {pts.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="3.5" fill={color}><title>{`${data[i][xKey]}: ${fmt(vals[i])}`}</title></circle>)}
    {data.map((d,i)=>{const p=pts[i];if(data.length<=10||i%Math.ceil(data.length/8)===0)return(<text key={i} x={p.x} y={H-PB+14} textAnchor="middle" fontSize="9" fill={dark?"#64748b":"#94a3b8"}>{String(d[xKey]).slice(0,10)}</text>);return null;})}
  </svg>);
}

function PieChart({data,xKey,yKey,dark}){
  const C=dark?DARK_COLORS:CHART_COLORS;
  const total=data.reduce((s,d)=>s+(parseFloat(d[yKey])||0),0);
  const CX=100,CY=100,R=80;let angle=-Math.PI/2;
  const slices=data.slice(0,10).map((d,i)=>{const val=parseFloat(d[yKey])||0;const sw=(val/total)*2*Math.PI;const x1=CX+R*Math.cos(angle),y1=CY+R*Math.sin(angle);angle+=sw;const x2=CX+R*Math.cos(angle),y2=CY+R*Math.sin(angle);return{path:`M${CX},${CY} L${x1},${y1} A${R},${R},0,${sw>Math.PI?1:0},1,${x2},${y2}Z`,label:d[xKey],pct:((val/total)*100).toFixed(1),color:C[i%C.length]};});
  return(<div style={{display:"flex",alignItems:"center",gap:20,flexWrap:"wrap"}}>
    <svg viewBox="0 0 200 200" style={{width:160,height:160,flexShrink:0}}>
      {slices.map((s,i)=><path key={i} d={s.path} fill={s.color} stroke={dark?"#1a1d27":"#fff"} strokeWidth="1.5"><title>{`${s.label}: ${s.pct}%`}</title></path>)}
    </svg>
    <div style={{display:"flex",flexDirection:"column",gap:5}}>
      {slices.map((s,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:7,fontSize:11}}>
        <div style={{width:10,height:10,borderRadius:2,background:s.color,flexShrink:0}}/>
        <span style={{color:dark?"#e2e8f0":"#374151",maxWidth:140,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{s.label}</span>
        <span style={{color:dark?"#64748b":"#94a3b8",fontFamily:"monospace",marginLeft:"auto",paddingLeft:8}}>{s.pct}%</span>
      </div>)}
    </div>
  </div>);
}

function ScatterChart({data,xKey,yKey,dark}){
  const xs=data.map(d=>parseFloat(d[xKey])||0),ys=data.map(d=>parseFloat(d[yKey])||0);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const W=480,H=220,PL=52,PR=20,PT=16,PB=40;const cW=W-PL-PR,cH=H-PT-PB;
  const color=dark?"#3b82f6":"#1d4ed8";
  return(<svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",maxWidth:W,height:"auto"}}>
    {[0,.25,.5,.75,1].map(t=>{const y=PT+cH*(1-t),x=PL+cW*t;return(<g key={t}>
      <line x1={PL} y1={y} x2={W-PR} y2={y} stroke={dark?"#2a2d3a":"#e8ecf0"} strokeWidth="1"/>
      <line x1={x} y1={PT} x2={x} y2={PT+cH} stroke={dark?"#2a2d3a":"#f1f5f9"} strokeWidth="1"/>
      <text x={PL-4} y={y+4} textAnchor="end" fontSize="8" fill={dark?"#64748b":"#94a3b8"}>{fmt(minY+(maxY-minY)*t)}</text>
      <text x={x} y={H-PB+14} textAnchor="middle" fontSize="8" fill={dark?"#64748b":"#94a3b8"}>{fmt(minX+(maxX-minX)*t)}</text>
    </g>)})}
    {data.map((d,i)=>{const cx=PL+((xs[i]-minX)/(maxX-minX||1))*cW,cy=PT+cH-((ys[i]-minY)/(maxY-minY||1))*cH;return(<circle key={i} cx={cx} cy={cy} r="4" fill={color} opacity="0.7"><title>{`${xKey}:${xs[i]}, ${yKey}:${ys[i]}`}</title></circle>);})}
  </svg>);
}

export default function ChartView({question,results,chartConfig,dark,onPin,isPinned,compareData}){
  const svgRef=useRef(null);
  const [chartType,setChartType]=useState(chartConfig?.chart||"bar");
  const [showCompare,setShowCompare]=useState(false);
  useEffect(()=>{if(chartConfig?.chart)setChartType(chartConfig.chart);},[chartConfig]);
  if(!results?.length||chartType==="none") return null;
  const cols=Object.keys(results[0]);
  const numCols=cols.filter(c=>!isNaN(parseFloat(results[0][c])));
  const strCols=cols.filter(c=>isNaN(parseFloat(results[0][c])));
  const xKey=chartConfig?.xKey||strCols[0]||cols[0];
  const yKey=chartConfig?.yKey||numCols[0]||cols[1];
  const trend=chartConfig?.trend||detectTrend(results,yKey);
  const trendNote=chartConfig?.trendNote||"";
  const T=dark?{bg:"#1a1d27",border:"#2a2d3a",text:"#e2e8f0",muted:"#64748b",accent:"#3b82f6",surface:"#13161f"}:{bg:"#ffffff",border:"#e8ecf0",text:"#0a0a0a",muted:"#64748b",accent:"#1d4ed8",surface:"#f8fafc"};
  const tC=trend==="up"?"#10b981":trend==="down"?"#ef4444":"#94a3b8";
  const tI=trend==="up"?"↑":trend==="down"?"↓":"→";
  function exportPNG(){const el=svgRef.current?.querySelector("svg");if(!el)return;const sd=new XMLSerializer().serializeToString(el);const cv=document.createElement("canvas");cv.width=960;cv.height=440;const ctx=cv.getContext("2d");ctx.fillStyle=dark?"#1a1d27":"#ffffff";ctx.fillRect(0,0,960,440);const img=new Image();img.onload=()=>{ctx.drawImage(img,0,0,960,440);const a=document.createElement("a");a.download=`chart-${Date.now()}.png`;a.href=cv.toDataURL();a.click();};img.src="data:image/svg+xml;base64,"+btoa(unescape(encodeURIComponent(sd)));}
  const TYPES=[{k:"bar",l:"Bar",i:"▬"},{k:"line",l:"Line",i:"↗"},{k:"pie",l:"Pie",i:"◔"},{k:"scatter",l:"Scatter",i:"⁘"}];
  const renderChart=(data)=>{if(chartType==="bar")return<BarChart data={data} xKey={xKey} yKey={yKey} dark={dark}/>;if(chartType==="line")return<LineChart data={data} xKey={xKey} yKey={yKey} dark={dark}/>;if(chartType==="pie")return<PieChart data={data} xKey={xKey} yKey={yKey} dark={dark}/>;if(chartType==="scatter")return<ScatterChart data={data} xKey={xKey} yKey={yKey} dark={dark}/>;return<BarChart data={data} xKey={xKey} yKey={yKey} dark={dark}/>;};
  const btnStyle=(active,color)=>({padding:"3px 8px",fontSize:10,cursor:"pointer",background:active?color||T.accent:"none",color:active?"white":T.muted,border:`1px solid ${active?color||T.accent:T.border}`,borderRadius:5,fontFamily:"inherit",fontWeight:500});
  return(<div style={{marginTop:10,border:`1px solid ${T.border}`,borderRadius:12,background:T.bg,overflow:"hidden"}}>
    <div style={{padding:"10px 14px",borderBottom:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"space-between",background:T.surface,flexWrap:"wrap",gap:8}}>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <span style={{fontSize:12,fontWeight:600,color:T.text}}>{chartConfig?.title||`${yKey} by ${xKey}`}</span>
        {trend!=="none"&&<span style={{fontSize:10,fontWeight:600,color:tC,background:tC+"18",padding:"2px 7px",borderRadius:20}}>{tI} {trend==="up"?"Trending up":trend==="down"?"Trending down":"Stable"}</span>}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:5,flexWrap:"wrap"}}>
        {TYPES.map(ct=><button key={ct.k} onClick={()=>setChartType(ct.k)} style={btnStyle(chartType===ct.k)}>{ct.i} {ct.l}</button>)}
        <div style={{width:1,height:20,background:T.border,margin:"0 2px"}}/>
        {compareData&&<button onClick={()=>setShowCompare(c=>!c)} style={btnStyle(showCompare)}>⊞ Compare</button>}
        <button onClick={onPin} style={btnStyle(isPinned,"#d97706")}>{isPinned?"📌 Pinned":"📌 Pin"}</button>
        <button onClick={exportPNG} style={btnStyle(false)}>↓ PNG</button>
      </div>
    </div>
    {trendNote&&<div style={{padding:"6px 14px",background:tC+"10",borderBottom:`1px solid ${T.border}`,fontSize:11,color:tC,fontStyle:"italic"}}>{tI} {trendNote}</div>}
    <div ref={svgRef} style={{padding:"16px 14px"}}>
      {showCompare&&compareData?(<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <div><div style={{fontSize:10,fontWeight:600,color:T.muted,marginBottom:8,letterSpacing:1,textTransform:"uppercase"}}>Query A</div>{renderChart(results)}</div>
        <div><div style={{fontSize:10,fontWeight:600,color:T.muted,marginBottom:8,letterSpacing:1,textTransform:"uppercase"}}>Query B</div>{renderChart(compareData)}</div>
      </div>):renderChart(results)}
    </div>
    <div style={{padding:"6px 14px",borderTop:`1px solid ${T.border}`,display:"flex",gap:12,fontSize:10,color:T.muted,background:T.surface}}>
      <span>X: <strong style={{color:T.text}}>{xKey}</strong></span>
      <span>Y: <strong style={{color:T.text}}>{yKey}</strong></span>
      <span>{results.length} data points</span>
    </div>
  </div>);
}

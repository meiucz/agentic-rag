import React from "react";
import ChartView from "./ChartView";

export default function Dashboard({pinned,dark,onUnpin,onRerun}){
  const T=dark?{bg:"#0f1117",surface:"#1a1d27",border:"#2a2d3a",text:"#e2e8f0",muted:"#64748b",accent:"#3b82f6"}:{bg:"#f8fafc",surface:"#ffffff",border:"#e8ecf0",text:"#0a0a0a",muted:"#64748b",accent:"#1d4ed8"};
  if(pinned.length===0)return(<div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:12,color:T.muted,padding:"60px 32px"}}>
    <div style={{width:48,height:48,background:T.surface,border:`1px solid ${T.border}`,borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,marginBottom:4}}>📌</div>
    <div style={{fontSize:15,fontWeight:600,color:T.text}}>No pinned charts</div>
    <div style={{fontSize:12,color:T.muted,textAlign:"center",maxWidth:280,lineHeight:1.6}}>Ask a question, then click <strong style={{color:T.accent}}>📌 Pin</strong> on any chart to add it here.</div>
  </div>);
  return(<div style={{flex:1,overflowY:"auto",padding:"24px 28px",background:T.bg,display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(480px,1fr))",gap:20,alignContent:"start"}}>
    {pinned.map((item,i)=>(
      <div key={i} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:14,overflow:"hidden",boxShadow:dark?"none":"0 1px 4px rgba(0,0,0,.06)"}}>
        <div style={{padding:"10px 14px",borderBottom:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"space-between",background:T.bg}}>
          <div style={{fontSize:12,fontWeight:600,color:T.text,flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",marginRight:10}}>{item.question}</div>
          <div style={{display:"flex",gap:5,flexShrink:0}}>
            <button onClick={()=>onRerun(item.question)} style={{padding:"3px 8px",fontSize:10,cursor:"pointer",background:"none",color:T.accent,border:`1px solid ${T.border}`,borderRadius:5,fontFamily:"inherit"}}>↻ Re-run</button>
            <button onClick={()=>onUnpin(i)} style={{padding:"3px 8px",fontSize:10,cursor:"pointer",background:"none",color:T.muted,border:`1px solid ${T.border}`,borderRadius:5,fontFamily:"inherit"}}>✕ Unpin</button>
          </div>
        </div>
        <div style={{padding:12}}><ChartView question={item.question} results={item.results} chartConfig={item.chartConfig} dark={dark} onPin={()=>onUnpin(i)} isPinned={true}/></div>
        <div style={{padding:"6px 14px",borderTop:`1px solid ${T.border}`,fontSize:10,color:T.muted,background:T.bg}}>{item.results?.length} rows · Pinned {new Date(item.pinnedAt).toLocaleTimeString()}</div>
      </div>
    ))}
  </div>);
}

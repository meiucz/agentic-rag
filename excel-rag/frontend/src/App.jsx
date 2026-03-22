import React, { useState, useEffect, useRef } from "react";
import { queryExcel, fetchSchema, uploadExcel, clearCache, detectChartType, fetchSuggestions } from "./utils/api";
import ChartView from "./ChartView";
import Dashboard from "./Dashboard";

const TEMPLATES = [
  { label: "Top 5 by value", icon: "🏆", query: "Show the top 5 records with the highest values" },
  { label: "Count by group", icon: "📊", query: "How many records are in each category?" },
  { label: "Find outliers", icon: "🔍", query: "Which records have unusually high or low values?" },
  { label: "Regional breakdown", icon: "🌍", query: "Show average values broken down by region" },
  { label: "Recent activity", icon: "📅", query: "Show all records from the most recent year" },
  { label: "Missing data", icon: "❓", query: "Which records have missing or empty values?" },
];
const SHORTCUTS=[{keys:"Ctrl+K",action:"Focus input"},{keys:"Ctrl+H",action:"Toggle history"},{keys:"Ctrl+D",action:"Toggle dark mode"},{keys:"Ctrl+B",action:"Open dashboard"},{keys:"Tab",action:"Accept autocomplete"},{keys:"Escape",action:"Close panels"}];
const SESSION_ID="session_"+Math.random().toString(36).slice(2);

export default function App(){
  const [question,setQuestion]=useState("");
  const [history,setHistory]=useState([]);
  const [loading,setLoading]=useState(false);
  const [schema,setSchema]=useState(null);
  const [schemaOpen,setSchemaOpen]=useState(true);
  const [uploading,setUploading]=useState(false);
  const [uploadMsg,setUploadMsg]=useState("");
  const [dark,setDark]=useState(false);
  const [tab,setTab]=useState("schema");
  const [view,setView]=useState("chat"); // "chat" | "dashboard"
  const [favourites,setFavourites]=useState([]);
  const [pinned,setPinned]=useState([]);
  const [autocomplete,setAutocomplete]=useState([]);
  const [acIndex,setAcIndex]=useState(-1);
  const [listening,setListening]=useState(false);
  const [copied,setCopied]=useState(null);
  const [showShortcuts,setShowShortcuts]=useState(false);
  const bottomRef=useRef(null);
  const fileInputRef=useRef(null);
  const inputRef=useRef(null);
  const recognitionRef=useRef(null);

  useEffect(()=>{fetchSchema().then(setSchema).catch(()=>setSchema(null));},[]);
  useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:"smooth"});},[history]);
  useEffect(()=>{
    const f=localStorage.getItem("excelrag_favourites");if(f)setFavourites(JSON.parse(f));
    const d=localStorage.getItem("excelrag_dark");if(d)setDark(JSON.parse(d));
    const p=localStorage.getItem("excelrag_pinned");if(p)setPinned(JSON.parse(p));
  },[]);
  useEffect(()=>{
    const h=(e)=>{const mod=e.ctrlKey||e.metaKey;
      if(mod&&e.key==="k"){e.preventDefault();inputRef.current?.focus();}
      if(mod&&e.key==="h"){e.preventDefault();setTab(t=>t==="history"?"schema":"history");}
      if(mod&&e.key==="d"){e.preventDefault();toggleDark();}
      if(mod&&e.key==="b"){e.preventDefault();setView(v=>v==="dashboard"?"chat":"dashboard");}
      if(e.key==="Escape"){setAutocomplete([]);setShowShortcuts(false);}
    };
    window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h);
  },[]);
  useEffect(()=>{
    if(!question.trim()||!schema){setAutocomplete([]);return;}
    const cols=Object.keys(schema.columns);
    const last=question.split(" ").pop().toLowerCase();
    if(last.length<2){setAutocomplete([]);return;}
    setAutocomplete(cols.filter(c=>c.toLowerCase().includes(last)).slice(0,5));
    setAcIndex(-1);
  },[question,schema]);

  function toggleDark(){setDark(d=>{localStorage.setItem("excelrag_dark",JSON.stringify(!d));return !d;});}

  async function handleQuery(q){
    const userQ=(q||question).trim();if(!userQ||loading)return;
    setQuestion("");setAutocomplete([]);setLoading(true);setView("chat");
    setHistory(h=>[...h,{question:userQ,result:null,error:null,loading:true,suggestions:[],chartConfig:null}]);
    try{
      const result=await queryExcel(userQ,SESSION_ID);
      let suggestions=[],chartConfig={chart:"none"};
      try {
        const sData = await fetchSuggestions(userQ, result);
        suggestions = sData.suggestions || [];
      } catch {}
      if(result.results?.length>=2){
        try{chartConfig=await detectChartType(userQ,result.results);}catch{}
      }
      setHistory(h=>h.map((e,i)=>i===h.length-1?{...e,result,loading:false,suggestions,chartConfig}:e));
    }catch(err){
      setHistory(h=>h.map((e,i)=>i===h.length-1?{...e,error:err.message,loading:false}:e));
    }
    setLoading(false);setTimeout(()=>inputRef.current?.focus(),100);
  }

  async function handleUpload(e){
    const file=e.target.files[0];if(!file)return;
    setUploading(true);setUploadMsg("");
    try{const res=await uploadExcel(file);setUploadMsg(`✓ ${res.rows} rows`);setSchema(await fetchSchema());}
    catch(err){setUploadMsg(`✗ ${err.message}`);}
    setUploading(false);
  }

  function toggleFav(q){setFavourites(prev=>{const next=prev.includes(q)?prev.filter(f=>f!==q):[...prev,q];localStorage.setItem("excelrag_favourites",JSON.stringify(next));return next;});}

  function pinChart(entry){
    const item={question:entry.question,results:entry.result.results,chartConfig:entry.chartConfig,pinnedAt:Date.now()};
    setPinned(prev=>{const next=[...prev,item];localStorage.setItem("excelrag_pinned",JSON.stringify(next));return next;});
  }
  function unpinChart(i){setPinned(prev=>{const next=prev.filter((_,j)=>j!==i);localStorage.setItem("excelrag_pinned",JSON.stringify(next));return next;});}

  function copyAnswer(text,id){navigator.clipboard.writeText(text);setCopied(id);setTimeout(()=>setCopied(null),2000);}
  function shareAnswer(q,a){const text=`Q: ${q}\n\nA: ${a}`;if(navigator.share)navigator.share({title:"Agentic RAG Answer",text});else{navigator.clipboard.writeText(text);alert("Copied!");}}

  function toggleVoice(){
    if(!("webkitSpeechRecognition"in window||"SpeechRecognition"in window)){alert("Try Chrome.");return;}
    if(listening){recognitionRef.current?.stop();setListening(false);return;}
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    const rec=new SR();rec.lang="en-IN";rec.interimResults=true;
    rec.onresult=(e)=>setQuestion(Array.from(e.results).map(r=>r[0].transcript).join(""));
    rec.onend=()=>setListening(false);rec.onerror=()=>setListening(false);
    recognitionRef.current=rec;rec.start();setListening(true);
  }

  function handleKeyDown(e){
    if(autocomplete.length>0){
      if(e.key==="ArrowDown"){e.preventDefault();setAcIndex(i=>Math.min(i+1,autocomplete.length-1));return;}
      if(e.key==="ArrowUp"){e.preventDefault();setAcIndex(i=>Math.max(i-1,-1));return;}
      if(e.key==="Tab"&&acIndex>=0){e.preventDefault();const words=question.split(" ");words[words.length-1]=autocomplete[acIndex];setQuestion(words.join(" ")+" ");setAutocomplete([]);return;}
    }
    if(e.key==="Enter"&&!loading)handleQuery();
  }

  const T=dark?{bg:"#0f1117",surface:"#1a1d27",border:"#2a2d3a",text:"#e2e8f0",muted:"#64748b",accent:"#3b82f6",accentBg:"#1e3a5f22",bubble:"#1e2235",sqlBg:"#0a0c14",hover:"#232637"}:{bg:"#ffffff",surface:"#f8fafc",border:"#e8ecf0",text:"#0a0a0a",muted:"#64748b",accent:"#1d4ed8",accentBg:"#eff6ff",bubble:"#f8fafc",sqlBg:"#0a0a0a",hover:"#f1f5f9"};

  return(<>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap');
      *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
      body{font-family:'Geist',sans-serif;background:${T.bg};color:${T.text};height:100vh;overflow:hidden}
      ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:${T.border};border-radius:4px}
      .app{display:flex;height:100vh}
      .sidebar{width:264px;min-width:264px;background:${T.surface};border-right:1px solid ${T.border};display:flex;flex-direction:column;overflow:hidden;transition:width .25s,min-width .25s}
      .sidebar.col{width:52px;min-width:52px}
      .sb-hdr{padding:14px 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid ${T.border};min-height:58px}
      .logo-wrap{display:flex;align-items:center;gap:10px;overflow:hidden}
      .logo-box{width:30px;height:30px;background:${T.accent};border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
      .logo-t{font-size:14px;font-weight:700;white-space:nowrap;color:${T.text}}
      .logo-s{font-size:9px;color:${T.muted};white-space:nowrap;letter-spacing:.8px;text-transform:uppercase}
      .ibtn{width:27px;height:27px;background:none;border:1px solid ${T.border};border-radius:6px;cursor:pointer;display:flex;align-items:center;justify-content:center;color:${T.muted};flex-shrink:0}
      .ibtn:hover{background:${T.hover};color:${T.text}}
      .sb-nav{display:flex;gap:3px;padding:10px 12px;border-bottom:1px solid ${T.border};flex-wrap:wrap}
      .nb{flex:1;padding:5px 3px;background:none;border:1px solid transparent;border-radius:5px;cursor:pointer;font-size:10px;font-weight:500;color:${T.muted};font-family:'Geist',sans-serif;white-space:nowrap;min-width:0}
      .nb:hover{background:${T.hover};color:${T.text}}
      .nb.on{background:${T.accentBg};color:${T.accent};border-color:${T.accent}22}
      .sb-body{flex:1;overflow-y:auto;padding:12px}
      .sb-foot{padding:12px;border-top:1px solid ${T.border}}
      .slbl{font-size:9px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:${T.muted};margin-bottom:8px}
      .smeta{font-size:11px;color:${T.muted};padding:6px 9px;background:${T.bg};border:1px solid ${T.border};border-radius:7px;font-family:'Geist Mono',monospace;margin-bottom:10px}
      .crow{padding:8px;border-radius:7px;margin-bottom:3px}
      .crow:hover{background:${T.bg}}
      .cn{font-size:11px;font-weight:600;color:${T.text};margin-bottom:2px}
      .ct{display:inline-block;font-size:9px;background:${T.accentBg};color:${T.accent};padding:1px 5px;border-radius:3px;font-family:'Geist Mono',monospace;margin-bottom:2px}
      .cs{font-size:10px;color:${T.muted};font-family:'Geist Mono',monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .hitem{padding:8px 10px;border-radius:7px;cursor:pointer;font-size:12px;color:${T.text};border:1px solid transparent;display:flex;align-items:center;gap:8px;margin-bottom:3px}
      .hitem:hover{background:${T.hover};border-color:${T.border}}
      .hq{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .fstar{background:none;border:none;cursor:pointer;font-size:13px;padding:2px;flex-shrink:0;color:${T.muted}}
      .fstar.on{color:#f59e0b}
      .titem{padding:8px 10px;border-radius:7px;cursor:pointer;border:1px solid ${T.border};margin-bottom:5px;display:flex;align-items:flex-start;gap:8px}
      .titem:hover{background:${T.accentBg};border-color:${T.accent}44}
      .upbtn{width:100%;padding:8px;background:${T.bg};border:1px solid ${T.border};border-radius:7px;font-size:11px;font-weight:500;color:${T.muted};cursor:pointer;font-family:'Geist',sans-serif;display:flex;align-items:center;justify-content:center;gap:5px}
      .upbtn:hover{border-color:${T.accent};color:${T.accent}}
      .main{flex:1;display:flex;flex-direction:column;overflow:hidden;background:${T.bg}}
      .tbar{height:58px;padding:0 24px;border-bottom:1px solid ${T.border};display:flex;align-items:center;justify-content:space-between;background:${T.surface};flex-shrink:0}
      .tbar-l{font-size:13px;font-weight:600;color:${T.text}}
      .tbar-r{display:flex;align-items:center;gap:6px}
      .tbtn{width:31px;height:31px;background:none;border:1px solid ${T.border};border-radius:7px;cursor:pointer;display:flex;align-items:center;justify-content:center;color:${T.muted};font-size:14px}
      .tbtn:hover{background:${T.hover};color:${T.text}}
      .tbtn.on{background:${T.accentBg};border-color:${T.accent}44;color:${T.accent}}
      .stat{display:flex;align-items:center;gap:5px;font-size:11px;color:${T.muted};padding:4px 10px;border:1px solid ${T.border};border-radius:20px}
      .dot{width:6px;height:6px;background:#22c55e;border-radius:50%;animation:pulse 2s infinite}
      @keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
      .chat{flex:1;overflow-y:auto;padding:22px 28px;display:flex;flex-direction:column;gap:0}
      .empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding-bottom:60px}
      .ei{width:44px;height:44px;background:${T.surface};border:1px solid ${T.border};border-radius:12px;display:flex;align-items:center;justify-content:center;margin-bottom:4px}
      .et{font-size:15px;font-weight:600;color:${T.text}}
      .es{font-size:12px;color:${T.muted};text-align:center;max-width:270px;line-height:1.6}
      .mg{margin-bottom:20px;animation:fu .2s ease}
      @keyframes fu{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
      .ur{display:flex;justify-content:flex-end;margin-bottom:9px}
      .ub{background:${T.accent};color:white;padding:9px 13px;border-radius:13px 13px 3px 13px;max-width:60%;font-size:13px;line-height:1.6}
      .ar{display:flex;gap:10px;align-items:flex-start}
      .av{width:26px;height:26px;background:${T.text};border-radius:7px;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:2px}
      .ab-wrap{flex:1;max-width:calc(100% - 36px)}
      .ab{background:${T.bubble};border:1px solid ${T.border};padding:11px 14px;border-radius:3px 13px 13px 13px;font-size:13px;line-height:1.75;color:${T.text}}
      .lb{background:${T.bubble};border:1px solid ${T.border};padding:11px 15px;border-radius:3px 13px 13px 13px;display:flex;gap:4px;align-items:center}
      .ld{width:5px;height:5px;background:${T.accent};border-radius:50%;animation:bo 1.2s infinite}
      .ld:nth-child(2){animation-delay:.2s}.ld:nth-child(3){animation-delay:.4s}
      @keyframes bo{0%,60%,100%{transform:translateY(0);opacity:.3}30%{transform:translateY(-5px);opacity:1}}
      .eb{background:#fff5f5;border:1px solid #fecaca;padding:10px 13px;border-radius:3px 13px 13px 13px;font-size:12px;color:#dc2626}
      .mr{display:flex;align-items:center;gap:5px;margin-top:7px;flex-wrap:wrap}
      .mt{font-size:10px;color:${T.muted};font-family:'Geist Mono',monospace}
      .ms{width:3px;height:3px;background:${T.border};border-radius:50%}
      .mb{font-size:11px;color:${T.accent};background:none;border:none;cursor:pointer;font-family:'Geist',sans-serif;font-weight:500;padding:0}
      .mb:hover{opacity:.7}
      .cbadge{font-size:9px;background:#dcfce7;color:#16a34a;padding:1px 6px;border-radius:4px;font-weight:600;letter-spacing:.5px}
      .sqlb{margin-top:8px;background:${T.sqlBg};border-radius:8px;padding:11px 14px;font-family:'Geist Mono',monospace;font-size:11px;color:#7dd3fc;overflow-x:auto;white-space:pre;line-height:1.6}
      .tw{margin-top:8px;border:1px solid ${T.border};border-radius:8px;overflow:hidden;overflow-x:auto}
      table{width:100%;border-collapse:collapse;font-size:11px}
      th{background:${T.surface};padding:7px 11px;text-align:left;font-weight:600;font-size:10px;color:${T.text};border-bottom:1px solid ${T.border};white-space:nowrap}
      td{padding:7px 11px;color:${T.text};border-bottom:1px solid ${T.border};white-space:nowrap;font-family:'Geist Mono',monospace;font-size:11px}
      tr:last-child td{border-bottom:none}tr:hover td{background:${T.hover}}
      .sugs{display:flex;gap:5px;margin-top:8px;flex-wrap:wrap}
      .sb2{padding:5px 10px;background:${T.surface};border:1px solid ${T.border};border-radius:20px;font-size:11px;color:${T.muted};cursor:pointer;font-family:'Geist',sans-serif}
      .sb2:hover{border-color:${T.accent};color:${T.accent};background:${T.accentBg}}
      .ia{padding:14px 28px 18px;background:${T.surface};border-top:1px solid ${T.border};flex-shrink:0;position:relative}
      .acd{position:absolute;bottom:100%;left:28px;right:28px;background:${T.surface};border:1px solid ${T.border};border-radius:10px;overflow:hidden;box-shadow:0 -4px 20px rgba(0,0,0,.08);margin-bottom:3px;z-index:10}
      .aci{padding:8px 14px;font-size:12px;cursor:pointer;font-family:'Geist Mono',monospace;color:${T.text}}
      .aci:hover,.aci.sel{background:${T.accentBg};color:${T.accent}}
      .ir{display:flex;align-items:center;gap:7px;background:${T.bg};border:1.5px solid ${T.border};border-radius:12px;padding:7px 7px 7px 15px}
      .ir:focus-within{border-color:${T.accent};box-shadow:0 0 0 3px ${T.accent}14}
      .inf{flex:1;background:none;border:none;outline:none;font-size:13px;color:${T.text};font-family:'Geist',sans-serif}
      .inf::placeholder{color:${T.muted}}
      .ib2{width:31px;height:31px;background:none;border:1px solid ${T.border};border-radius:8px;cursor:pointer;display:flex;align-items:center;justify-content:center;color:${T.muted};flex-shrink:0}
      .ib2:hover{background:${T.hover};color:${T.text}}
      .ib2.mic{border-color:#ef4444;color:#ef4444;animation:rp 1s infinite}
      @keyframes rp{0%,100%{box-shadow:0 0 0 0 #ef444433}50%{box-shadow:0 0 0 4px #ef444411}}
      .sbtn{width:33px;height:33px;background:${T.accent};border:none;border-radius:9px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0}
      .sbtn:hover{opacity:.9;transform:scale(1.03)}.sbtn:disabled{background:${T.border};cursor:not-allowed;transform:none}
      .hint{text-align:center;font-size:10px;color:${T.border};margin-top:7px}
      .ov{position:fixed;inset:0;background:#00000055;z-index:100;display:flex;align-items:center;justify-content:center}
      .mod{background:${T.surface};border:1px solid ${T.border};border-radius:14px;padding:22px;min-width:310px;box-shadow:0 20px 60px rgba(0,0,0,.15)}
      .mod-t{font-size:14px;font-weight:700;margin-bottom:14px;color:${T.text}}
      .srow{display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid ${T.border};font-size:12px}
      .srow:last-child{border-bottom:none}
      .sk{font-family:'Geist Mono',monospace;background:${T.bg};border:1px solid ${T.border};padding:2px 7px;border-radius:5px;font-size:11px;color:${T.accent}}
      .sa{color:${T.muted}}
      .mc{width:100%;margin-top:14px;padding:8px;background:${T.bg};border:1px solid ${T.border};border-radius:8px;cursor:pointer;font-family:'Geist',sans-serif;font-size:12px;color:${T.muted}}
      .mc:hover{color:${T.text}}
      .view-tabs{display:flex;gap:0;border-bottom:1px solid ${T.border};background:${T.surface};flex-shrink:0}
      .vt{flex:1;padding:10px;font-size:12px;font-weight:500;cursor:pointer;background:none;border:none;border-bottom:2px solid transparent;color:${T.muted};font-family:'Geist',sans-serif;transition:all .15s}
      .vt:hover{color:${T.text}}
      .vt.on{color:${T.accent};border-bottom-color:${T.accent}}
    `}</style>

    <div className="app">
      <aside className={`sidebar ${schemaOpen?"":"col"}`}>
        <div className="sb-hdr">
          <div className="logo-wrap">
            <div className="logo-box">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                <path d="M3 3h18v4H3z"/><path d="M3 10h18v4H3z"/><path d="M3 17h10v4H3z"/>
              </svg>
            </div>
            {schemaOpen&&<div><div className="logo-t">Agentic RAG</div><div className="logo-s">Data Intelligence</div></div>}
          </div>
          <button className="ibtn" onClick={()=>setSchemaOpen(o=>!o)}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {schemaOpen?<path d="M15 18l-6-6 6-6"/>:<path d="M9 18l6-6-6-6"/>}
            </svg>
          </button>
        </div>
        {schemaOpen&&(<>
          <div className="sb-nav">
            {["schema","history","favourites","templates"].map(t=>(
              <button key={t} className={`nb ${tab===t?"on":""}`} onClick={()=>setTab(t)}>
                {t==="schema"?"Schema":t==="history"?"History":t==="favourites"?"★ Saved":"Templates"}
              </button>
            ))}
          </div>
          <div className="sb-body">
            {tab==="schema"&&(<>
              <div className="slbl">Database</div>
              {schema?(<><div className="smeta">{schema.row_count} rows · {Object.keys(schema.columns).length} cols</div>
                {Object.entries(schema.columns).map(([col,info])=>(<div key={col} className="crow">
                  <div className="cn">{col}</div><span className="ct">{info.type}</span>
                  <div className="cs">{info.sample_values.join(", ")}</div>
                </div>))}
              </>):<div style={{color:T.muted,fontSize:12,lineHeight:1.7}}>No data loaded.<br/>Upload an Excel file.</div>}
            </>)}
            {tab==="history"&&(<>
              <div className="slbl">Recent</div>
              {history.length===0?<div style={{color:T.muted,fontSize:12}}>No queries yet.</div>
              :[...history].reverse().map((e,i)=>(
                <div key={i} className="hitem" onClick={()=>handleQuery(e.question)}>
                  <span className="hq">{e.question}</span>
                  <button className={`fstar ${favourites.includes(e.question)?"on":""}`}
                    onClick={ev=>{ev.stopPropagation();toggleFav(e.question);}}>
                    {favourites.includes(e.question)?"★":"☆"}
                  </button>
                </div>
              ))}
            </>)}
            {tab==="favourites"&&(<>
              <div className="slbl">Saved</div>
              {favourites.length===0?<div style={{color:T.muted,fontSize:12}}>No saved queries.<br/>Star from History.</div>
              :favourites.map((q,i)=>(
                <div key={i} className="hitem" onClick={()=>handleQuery(q)}>
                  <span className="hq">{q}</span>
                  <button className="fstar on" onClick={ev=>{ev.stopPropagation();toggleFav(q);}}>★</button>
                </div>
              ))}
            </>)}
            {tab==="templates"&&(<>
              <div className="slbl">Quick Templates</div>
              {TEMPLATES.map((t,i)=>(
                <div key={i} className="titem" onClick={()=>{handleQuery(t.query);setTab("schema");}}>
                  <span style={{fontSize:16}}>{t.icon}</span>
                  <div><div style={{fontWeight:600,fontSize:11,color:T.text}}>{t.label}</div>
                  <div style={{fontSize:10,color:T.muted,marginTop:1}}>{t.query}</div></div>
                </div>
              ))}
            </>)}
          </div>
          <div className="sb-foot">
            <button className="upbtn" onClick={()=>fileInputRef.current.click()} disabled={uploading}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              {uploading?"Uploading...":"Upload Excel"}
            </button>
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls" style={{display:"none"}} onChange={handleUpload}/>
            {uploadMsg&&<div style={{fontSize:10,color:"#16a34a",textAlign:"center",marginTop:6}}>{uploadMsg}</div>}
          </div>
        </>)}
      </aside>

      <div className="main">
        <div className="tbar">
          <div className="tbar-l">{schema?`${schema.row_count} records · ${Object.keys(schema.columns).length} columns`:"No data loaded"}</div>
          <div className="tbar-r">
            <div className="stat"><div className="dot"/>Live</div>
            <button className={`tbtn ${view==="dashboard"?"on":""}`} onClick={()=>setView(v=>v==="dashboard"?"chat":"dashboard")} title="Dashboard (Ctrl+B)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
              </svg>
            </button>
            <button className="tbtn" onClick={toggleDark} title="Dark mode (Ctrl+D)">{dark?"☀":"☾"}</button>
            <button className="tbtn" onClick={()=>setShowShortcuts(true)} title="Shortcuts">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/>
              </svg>
            </button>
            <button className="tbtn" onClick={()=>clearCache().then(()=>alert("Cache cleared!"))} title="Clear cache">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/>
              </svg>
            </button>
          </div>
        </div>

        {view==="dashboard"?(
          <Dashboard pinned={pinned} dark={dark} onUnpin={unpinChart} onRerun={handleQuery}/>
        ):(
          <>
            <div className="chat">
              {history.length===0?(
                <div className="empty">
                  <div className="ei"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={T.muted} strokeWidth="1.5" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg></div>
                  <div className="et">Ask about your data</div>
                  <div className="es">Type a question, pick a template, or tap the mic. Charts auto-generate from results.</div>
                </div>
              ):history.map((entry,idx)=>(
                <div key={idx} className="mg">
                  <div className="ur"><div className="ub">{entry.question}</div></div>
                  <div className="ar">
                    <div className="av"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg></div>
                    <div className="ab-wrap">
                      {entry.loading?(<div className="lb"><div className="ld"/><div className="ld"/><div className="ld"/></div>)
                      :entry.error?(<div className="eb">Error: {entry.error}</div>)
                      :(<MsgContent entry={entry} idx={idx} copied={copied} T={T}
                          onCopy={copyAnswer} onShare={shareAnswer}
                          onFav={toggleFav} isFav={favourites.includes(entry.question)}
                          onSuggest={handleQuery} dark={dark}
                          onPin={()=>pinChart(entry)}
                          isPinned={pinned.some(p=>p.question===entry.question)}/>)}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={bottomRef}/>
            </div>
            <div className="ia">
              {autocomplete.length>0&&(
                <div className="acd">
                  {autocomplete.map((col,i)=>(
                    <div key={col} className={`aci ${i===acIndex?"sel":""}`}
                      onMouseDown={()=>{const words=question.split(" ");words[words.length-1]=col;setQuestion(words.join(" ")+" ");setAutocomplete([]);inputRef.current?.focus();}}>
                      {col}
                    </div>
                  ))}
                  <div style={{padding:"4px 14px 6px",fontSize:9,color:T.muted}}>Tab to complete</div>
                </div>
              )}
              <div className="ir">
                <input ref={inputRef} className="inf" value={question} onChange={e=>setQuestion(e.target.value)}
                  onKeyDown={handleKeyDown} placeholder="Ask in English or Hindi... (Ctrl+K)" disabled={loading} autoFocus/>
                <button className={`ib2 ${listening?"mic":""}`} onClick={toggleVoice} title="Voice">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8"/>
                  </svg>
                </button>
                <button className="ib2" onClick={()=>setTab("templates")} title="Templates">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                    <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
                  </svg>
                </button>
                <button className="sbtn" onClick={()=>handleQuery()} disabled={loading||!question.trim()}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </button>
              </div>
              <div className="hint">Enter · Ctrl+K focus · Ctrl+D dark · Ctrl+B dashboard · Tab autocomplete</div>
            </div>
          </>
        )}
      </div>
    </div>

    {showShortcuts&&(
      <div className="ov" onClick={()=>setShowShortcuts(false)}>
        <div className="mod" onClick={e=>e.stopPropagation()}>
          <div className="mod-t">⌨ Keyboard Shortcuts</div>
          {SHORTCUTS.map(s=><div key={s.keys} className="srow"><span className="sk">{s.keys}</span><span className="sa">{s.action}</span></div>)}
          <button className="mc" onClick={()=>setShowShortcuts(false)}>Close</button>
        </div>
      </div>
    )}
  </>);
}

function MsgContent({entry,idx,copied,T,onCopy,onShare,onFav,isFav,onSuggest,dark,onPin,isPinned}){
  const [showSQL,setShowSQL]=useState(false);
  const [showTable,setShowTable]=useState(false);
  const hasChart=entry.chartConfig&&entry.chartConfig.chart!=="none"&&entry.result.results?.length>=2;
  return(<>
    <div className="ab">{entry.result.answer}</div>
    {hasChart&&<ChartView question={entry.question} results={entry.result.results} chartConfig={entry.chartConfig} dark={dark} onPin={onPin} isPinned={isPinned}/>}
    <div className="mr">
      <span className="mt">{entry.result.row_count} rows · {entry.result.time_taken_seconds}s</span>
      {entry.result.from_cache&&<span className="cbadge">CACHED</span>}
      <div className="ms"/>
      <button className="mb" onClick={()=>setShowSQL(s=>!s)}>{showSQL?"Hide SQL":"SQL"}</button>
      {entry.result.results?.length>0&&(<><div className="ms"/><button className="mb" onClick={()=>setShowTable(s=>!s)}>{showTable?"Hide":"Table"}</button></>)}
      <div className="ms"/><button className="mb" onClick={()=>onCopy(entry.result.answer,idx)}>{copied===idx?"✓ Copied":"Copy"}</button>
      <div className="ms"/><button className="mb" onClick={()=>onShare(entry.question,entry.result.answer)}>Share</button>
      <div className="ms"/><button className="mb" onClick={()=>onFav(entry.question)}>{isFav?"★ Saved":"☆ Save"}</button>
    </div>
    {showSQL&&<div className="sqlb">{entry.result.sql}</div>}
    {showTable&&entry.result.results?.length>0&&<ResultTable rows={entry.result.results} T={T}/>}
    {entry.suggestions?.length>0&&<div className="sugs">{entry.suggestions.map((s,i)=><button key={i} className="sb2" onClick={()=>onSuggest(s)}>{s}</button>)}</div>}
  </>);
}

function ResultTable({rows,T}){
  if(!rows?.length)return null;
  const cols=Object.keys(rows[0]);
  return(<div className="tw"><table>
    <thead><tr>{cols.map(c=><th key={c}>{c}</th>)}</tr></thead>
    <tbody>{rows.map((row,i)=><tr key={i}>{cols.map(c=><td key={c}>{String(row[c]??"—")}</td>)}</tr>)}</tbody>
  </table></div>);
}

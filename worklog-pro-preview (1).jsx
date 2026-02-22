import { useState, useEffect, useCallback, useMemo, createContext, useContext } from "react";

// ═══════════════════════════════════════════════════════════════
// WORKLOG PRO — Preview Mode (in-memory demo data)
// ═══════════════════════════════════════════════════════════════

const fmt = d => d instanceof Date ? d.toISOString().slice(0,10) : d;
const today = () => fmt(new Date());
const parseD = s => new Date(s+"T00:00:00");
const sum = (a,f) => a.reduce((s,x) => s+(f?f(x):x),0);
const pct = (a,b) => b===0?"0":((a/b)*100).toFixed(1);
const mn = m => ["January","February","March","April","May","June","July","August","September","October","November","December"][m];
const wd = (y,m) => { let c=0; const d=new Date(y,m,1); while(d.getMonth()===m){if(d.getDay()!==0&&d.getDay()!==6)c++;d.setDate(d.getDate()+1);} return c; };
const uid = () => Math.random().toString(36).slice(2,10);

const CATS = ["DeepWork","Meetings","Admin","Training","Support","Break"];
const ST = { DRAFT:{bg:"#1c1c1c",fg:"#8b949e",l:"Draft"}, SUBMITTED:{bg:"#3d2e00",fg:"#d29922",l:"Submitted"}, APPROVED:{bg:"#0d2818",fg:"#3fb950",l:"Approved"}, RETURNED:{bg:"#3d2e00",fg:"#d29922",l:"Returned"}, REJECTED:{bg:"#2d0b0b",fg:"#f85149",l:"Rejected"} };
const CC = { DeepWork:"#58a6ff", Meetings:"#bc8cff", Admin:"#d29922", Training:"#3fb950", Support:"#f778ba", Break:"#6e7681" };
const P = { bg:"#0a0c10", sf:"#13161d", sfh:"#1a1e28", bd:"#282e3a", bl:"#1e2430", tx:"#e2e8f0", tm:"#8b949e", td:"#5c6370", pr:"#58a6ff", pd:"#1f6feb", ac:"#3fb950", or:"#d29922", rd:"#f85149", pu:"#bc8cff", pk:"#f778ba" };

const CSS = `@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Outfit:wght@300;400;500;600;700;800&display=swap');
*{margin:0;padding:0;box-sizing:border-box}::-webkit-scrollbar{width:5px;height:5px}::-webkit-scrollbar-track{background:${P.bg}}::-webkit-scrollbar-thumb{background:${P.bd};border-radius:3px}
body{font-family:'Outfit',sans-serif;background:${P.bg};color:${P.tx};line-height:1.5}
input,select,textarea,button{font-family:'Outfit',sans-serif;font-size:.85rem}
input[type="text"],input[type="email"],input[type="password"],input[type="number"],input[type="date"],input[type="time"],select,textarea{background:${P.bg};border:1px solid ${P.bd};color:${P.tx};padding:8px 12px;border-radius:8px;outline:none;transition:border .2s;width:100%}
input:focus,select:focus,textarea:focus{border-color:${P.pr};box-shadow:0 0 0 2px rgba(88,166,255,.12)}
.b{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:8px;border:1px solid ${P.bd};background:${P.sf};color:${P.tx};cursor:pointer;font-weight:500;font-size:.83rem;transition:all .15s;white-space:nowrap}
.b:hover{background:${P.sfh};border-color:${P.td}}.b:disabled{opacity:.4;cursor:not-allowed}
.bp{background:${P.pd};border-color:${P.pd};color:#fff}.bp:hover{background:${P.pr}}
.bg{background:#238636;border-color:#238636;color:#fff}.bg:hover{background:#2ea043}
.br{background:#da3633;border-color:#da3633;color:#fff}.br:hover{background:#f85149}
.bw{background:#9e6a03;border-color:#9e6a03;color:#fff}.bw:hover{background:#d29922}
.bs{padding:5px 10px;font-size:.76rem}.bgh{border-color:transparent;background:transparent}.bgh:hover{background:${P.sfh}}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px 12px;border-bottom:1px solid ${P.bl};font-size:.83rem}
th{color:${P.tm};font-weight:600;font-size:.72rem;text-transform:uppercase;letter-spacing:.5px}tr:hover td{background:rgba(88,166,255,.02)}
.badge{display:inline-flex;align-items:center;padding:3px 10px;border-radius:12px;font-size:.7rem;font-weight:600;letter-spacing:.3px;text-transform:uppercase}
.card{background:${P.sf};border:1px solid ${P.bd};border-radius:12px;padding:20px}.mono{font-family:'JetBrains Mono',monospace}
.fade{animation:fi .3s ease}@keyframes fi{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
@keyframes sp{to{transform:rotate(360deg)}}.spin{width:20px;height:20px;border:2px solid ${P.bd};border-top-color:${P.pr};border-radius:50%;animation:sp .6s linear infinite;display:inline-block}`;

// ── Seed Data ────────────────────────────────────────────────
function seed() {
  const teams = [{id:"t1",name:"Engineering"},{id:"t2",name:"Support"}];
  const projects = [{id:"p1",name:"Project Alpha",client_name:"Acme Corp",active:true},{id:"p2",name:"Project Beta",client_name:"Globex Inc",active:true},{id:"p3",name:"Internal Tools",client_name:"",active:true}];
  const taskTypes = [{id:"tt1",name:"Development",default_unit:"tickets",active:true},{id:"tt2",name:"Code Review",default_unit:"reviews",active:true},{id:"tt3",name:"Bug Fixing",default_unit:"bugs",active:true},{id:"tt4",name:"Meetings",default_unit:"meetings",active:true},{id:"tt5",name:"Documentation",default_unit:"pages",active:true}];
  const employees = [
    {id:"e0",employee_code:"ADM001",full_name:"Alice Admin",email:"admin@worklog.pro",password:"admin123",role:"admin",manager_employee_id:null,team_id:"t1",active:true,workday_target_hours:8,user_id:"u0"},
    {id:"e1",employee_code:"MGR001",full_name:"Bob Manager",email:"manager@worklog.pro",password:"manager123",role:"manager",manager_employee_id:"e0",team_id:"t1",active:true,workday_target_hours:8,user_id:"u1"},
    {id:"e2",employee_code:"EMP001",full_name:"Charlie Dev",email:"charlie@worklog.pro",password:"emp123",role:"employee",manager_employee_id:"e1",team_id:"t1",active:true,workday_target_hours:8,user_id:"u2"},
    {id:"e3",employee_code:"EMP002",full_name:"Diana Design",email:"diana@worklog.pro",password:"emp123",role:"employee",manager_employee_id:"e1",team_id:"t1",active:true,workday_target_hours:8,user_id:"u3"},
    {id:"e4",employee_code:"EMP003",full_name:"Evan Support",email:"evan@worklog.pro",password:"emp123",role:"employee",manager_employee_id:"e1",team_id:"t2",active:true,workday_target_hours:8,user_id:"u4"},
  ];
  const timesheets=[], entries=[], approvals=[];
  const now=new Date();
  ["e2","e3","e4"].forEach(eid => {
    for(let dd=30;dd>=1;dd--){
      const dt=new Date(now); dt.setDate(dt.getDate()-dd);
      if(dt.getDay()===0||dt.getDay()===6) continue;
      const ds=fmt(dt), tid=`ts_${eid}_${ds}`;
      const status = dd>3?"APPROVED":dd<=1?"DRAFT":"SUBMITTED";
      timesheets.push({id:tid,employee_id:eid,period_type:"daily",period_start_date:ds,period_end_date:ds,status,submitted_at:status!=="DRAFT"?ds+"T18:00:00":null,created_at:ds});
      const ne=2+Math.floor(Math.random()*3);
      for(let i=0;i<ne;i++){
        const pi=Math.floor(Math.random()*3), ti2=Math.floor(Math.random()*5), ci=Math.floor(Math.random()*5);
        const hrs=+(1+Math.random()*2.5).toFixed(1), out=Math.floor(Math.random()*8);
        entries.push({id:uid(),timesheet_id:tid,entry_date:ds,project_id:projects[pi].id,task_type_id:taskTypes[ti2].id,task_title:`${taskTypes[ti2].name} task ${i+1}`,task_details:"",output_count:out,output_unit:taskTypes[ti2].default_unit,work_category:CATS[ci],duration_hours:hrs,start_time:"",end_time:"",priority:"",evidence_link:"",blockers:""});
      }
      if(status==="APPROVED") approvals.push({id:uid(),timesheet_id:tid,manager_employee_id:"e1",decision:"APPROVED",comment:"Looks good",decided_at:ds+"T20:00:00"});
    }
  });
  return {teams,projects,taskTypes,employees,timesheets,entries,approvals,auditLog:[]};
}

// ── Context ──────────────────────────────────────────────────
const Ctx = createContext(null);
const useApp = () => useContext(Ctx);

// ── Reducer ──────────────────────────────────────────────────
function reducer(s,a){
  switch(a.type){
    case "ADD_TS": return {...s,timesheets:[...s.timesheets,a.p]};
    case "UPD_TS": return {...s,timesheets:s.timesheets.map(t=>t.id===a.p.id?{...t,...a.p}:t)};
    case "ADD_E": return {...s,entries:[...s.entries,a.p]};
    case "UPD_E": return {...s,entries:s.entries.map(e=>e.id===a.p.id?{...e,...a.p}:e)};
    case "RM_E": return {...s,entries:s.entries.filter(e=>e.id!==a.p)};
    case "ADD_A": return {...s,approvals:[...s.approvals,a.p]};
    case "ADD_AUDIT": return {...s,auditLog:[...s.auditLog,a.p]};
    case "ADD_EMP": return {...s,employees:[...s.employees,a.p]};
    case "ADD_TEAM": return {...s,teams:[...s.teams,a.p]};
    case "ADD_PROJ": return {...s,projects:[...s.projects,a.p]};
    case "ADD_TT": return {...s,taskTypes:[...s.taskTypes,a.p]};
    default: return s;
  }
}

// ── Components ───────────────────────────────────────────────
const Badge = ({s}) => { const x=ST[s]||ST.DRAFT; return <span className="badge" style={{background:x.bg,color:x.fg}}>{x.l}</span>; };
const KPI = ({label,value,sub,icon,color=P.pr}) => <div className="card" style={{position:"relative",overflow:"hidden"}}><div style={{position:"absolute",top:0,left:0,right:0,height:3,background:`linear-gradient(90deg,${color},transparent)`}}/><div style={{color:P.tm,fontSize:".72rem",fontWeight:600,textTransform:"uppercase",letterSpacing:.5,marginBottom:4}}>{icon} {label}</div><div className="mono" style={{fontSize:"1.6rem",fontWeight:700,color}}>{value}</div>{sub&&<div style={{fontSize:".74rem",color:P.td,marginTop:2}}>{sub}</div>}</div>;
const HBar = ({label,value,max,color,u="h"}) => <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}><span style={{width:82,fontSize:".74rem",color:P.tm,flexShrink:0}}>{label}</span><div style={{flex:1,height:7,background:P.bg,borderRadius:4,overflow:"hidden"}}><div style={{width:`${max>0?(value/max)*100:0}%`,height:"100%",background:color,borderRadius:4,transition:"width .5s"}}/></div><span className="mono" style={{width:48,fontSize:".72rem",color:P.tm,textAlign:"right"}}>{typeof value==="number"?value.toFixed(1):value}{u}</span></div>;
const Chart = ({data,color=P.pr,h=120}) => { const mx=Math.max(...data.map(d=>d.v),1); return <div style={{display:"flex",alignItems:"flex-end",gap:3,height:h,padding:"0 4px"}}>{data.map((d,i)=><div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}><span className="mono" style={{fontSize:".6rem",color:P.td}}>{d.v>0?(Number.isInteger(d.v)?d.v:d.v.toFixed(1)):""}</span><div style={{width:"100%",maxWidth:36,height:`${(d.v/mx)*(h-30)}px`,minHeight:d.v>0?3:0,background:`linear-gradient(180deg,${d.c||color},${(d.c||color)}77)`,borderRadius:"4px 4px 0 0",transition:"height .5s"}}/><span style={{fontSize:".56rem",color:P.td,whiteSpace:"nowrap"}}>{d.l}</span></div>)}</div>; };
const Mod = ({open,close,title,children,w=600}) => { if(!open)return null; return <div style={{position:"fixed",inset:0,zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,.65)",backdropFilter:"blur(4px)"}} onClick={close}><div className="card fade" style={{width:"92%",maxWidth:w,maxHeight:"85vh",overflow:"auto"}} onClick={e=>e.stopPropagation()}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><h3 style={{fontSize:"1.05rem",fontWeight:700}}>{title}</h3><button className="b bgh bs" onClick={close}>✕</button></div>{children}</div></div>; };
const Tabs = ({tabs,active,set}) => <div style={{display:"flex",gap:2,borderBottom:`1px solid ${P.bd}`,marginBottom:20,overflowX:"auto"}}>{tabs.map(t=><button key={t.k} onClick={()=>set(t.k)} style={{padding:"10px 16px",border:"none",background:"none",color:active===t.k?P.pr:P.tm,borderBottom:active===t.k?`2px solid ${P.pr}`:"2px solid transparent",cursor:"pointer",fontWeight:active===t.k?600:400,fontSize:".83rem",whiteSpace:"nowrap"}}>{t.i} {t.l}</button>)}</div>;
const Empty = ({icon="📋",msg="No data"}) => <div style={{textAlign:"center",padding:50,color:P.td}}><div style={{fontSize:"2.2rem",marginBottom:10}}>{icon}</div><div style={{fontSize:".86rem"}}>{msg}</div></div>;
const Toast = ({msg,type="info",close}) => { const cl={info:P.pr,success:P.ac,error:P.rd,warning:P.or}; useEffect(()=>{const t=setTimeout(close,3500);return()=>clearTimeout(t);},[close]); return <div className="fade" style={{position:"fixed",bottom:24,right:24,zIndex:2000,padding:"12px 20px",borderRadius:10,background:P.sf,border:`1px solid ${cl[type]}`,color:P.tx,fontSize:".83rem",boxShadow:"0 8px 32px rgba(0,0,0,.5)",display:"flex",alignItems:"center",gap:8,maxWidth:380}}><span style={{color:cl[type],fontSize:"1.1rem"}}>{type==="success"?"✓":type==="error"?"✕":type==="warning"?"⚠":"ℹ"}</span>{msg}</div>; };

// ── Login ────────────────────────────────────────────────────
function Login({employees,onLogin}){
  const [email,setEmail]=useState("admin@worklog.pro");
  const [pw,setPw]=useState("admin123");
  const [err,setErr]=useState("");
  const go=()=>{ const e=employees.find(x=>x.email===email&&x.password===pw); if(!e){setErr("Invalid credentials");return;} onLogin(e); };
  return <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:`radial-gradient(ellipse at 30% 20%,rgba(88,166,255,.07),transparent 60%),radial-gradient(ellipse at 70% 80%,rgba(63,185,80,.05),transparent 60%),${P.bg}`}}>
    <div className="card fade" style={{width:400,padding:36}}>
      <div style={{textAlign:"center",marginBottom:28}}>
        <div style={{fontSize:"2rem",fontWeight:800,letterSpacing:-1}}><span style={{color:P.pr}}>Work</span>Log<span style={{color:P.ac,fontSize:".65em",marginLeft:4}}>PRO</span></div>
        <div style={{color:P.td,fontSize:".78rem",marginTop:2}}>Timesheets · Tasks · KPIs</div>
      </div>
      {err&&<div style={{background:"rgba(248,81,73,.1)",border:`1px solid ${P.rd}44`,borderRadius:8,padding:"8px 12px",marginBottom:14,fontSize:".8rem",color:P.rd}}>{err}</div>}
      <div style={{display:"flex",flexDirection:"column",gap:14}}>
        <div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Email</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} /></div>
        <div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Password</label><input type="password" value={pw} onChange={e=>setPw(e.target.value)} onKeyDown={e=>e.key==="Enter"&&go()} /></div>
        <button className="b bp" style={{width:"100%",justifyContent:"center",padding:12,fontSize:".9rem"}} onClick={go}>Sign In →</button>
      </div>
      <div style={{marginTop:22,padding:14,background:P.bg,borderRadius:8,fontSize:".72rem",color:P.td,lineHeight:1.8}}>
        <strong style={{color:P.tm}}>Demo Accounts:</strong><br/>
        admin@worklog.pro / admin123 (Admin)<br/>
        manager@worklog.pro / manager123 (Manager)<br/>
        charlie@worklog.pro / emp123 (Employee)
      </div>
    </div>
  </div>;
}

// ── Sidebar ──────────────────────────────────────────────────
function Side({emp,view,setView,logout}){
  const r=emp?.role||"employee";
  const nav=[
    {k:"today",l:"Today's Log",i:"📝",r:["employee","manager","admin"]},
    {k:"my",l:"My Timesheets",i:"📅",r:["employee","manager","admin"]},
    {k:"dash",l:"My Dashboard",i:"📊",r:["employee","manager","admin"]},
    {k:"appr",l:"Approvals",i:"✅",r:["manager","admin"]},
    {k:"team",l:"Team Dashboard",i:"👥",r:["manager","admin"]},
    {k:"rpt",l:"Reports",i:"📈",r:["admin"]},
    {k:"adm",l:"Admin Panel",i:"⚙️",r:["admin"]},
  ].filter(n=>n.r.includes(r));
  return <div style={{width:225,minHeight:"100vh",background:P.sf,borderRight:`1px solid ${P.bd}`,display:"flex",flexDirection:"column",flexShrink:0}}>
    <div style={{padding:"18px 16px",borderBottom:`1px solid ${P.bd}`}}><div style={{fontSize:"1.12rem",fontWeight:800,letterSpacing:-.5}}><span style={{color:P.pr}}>Work</span>Log<span style={{color:P.ac,fontSize:".6em",marginLeft:3}}>PRO</span></div></div>
    <nav style={{flex:1,padding:"10px 6px"}}>{nav.map(n=><button key={n.k} onClick={()=>setView(n.k)} style={{display:"flex",alignItems:"center",gap:9,width:"100%",padding:"9px 12px",border:"none",borderRadius:8,background:view===n.k?"rgba(88,166,255,.1)":"transparent",color:view===n.k?P.pr:P.tm,cursor:"pointer",fontSize:".83rem",fontWeight:view===n.k?600:400,textAlign:"left",marginBottom:1}}><span style={{fontSize:".95rem"}}>{n.i}</span>{n.l}</button>)}</nav>
    <div style={{padding:14,borderTop:`1px solid ${P.bd}`}}>
      <div style={{fontSize:".78rem",fontWeight:600,marginBottom:2}}>{emp?.full_name}</div>
      <div style={{fontSize:".68rem",color:P.td,textTransform:"capitalize",marginBottom:8}}>{r} • {emp?.employee_code}</div>
      <button className="b bgh bs" style={{width:"100%"}} onClick={logout}>↩ Sign Out</button>
    </div>
  </div>;
}

// ── Today's Log ──────────────────────────────────────────────
function Today(){
  const {state:d,dispatch:D,emp,tt}=useApp();
  const [dt,setDt]=useState(today());
  const ts=d.timesheets.find(t=>t.employee_id===emp.id&&t.period_start_date===dt);
  const ents=ts?d.entries.filter(e=>e.timesheet_id===ts.id):[];
  const locked=ts&&["SUBMITTED","APPROVED","REJECTED"].includes(ts.status);
  const totH=sum(ents,e=>+e.duration_hours||0); const tgt=+emp.workday_target_hours||8; const rem=tgt-totH;
  const ensTs=()=>{ if(ts)return ts.id; const id=`ts_${emp.id}_${dt}`; D({type:"ADD_TS",p:{id,employee_id:emp.id,period_type:"daily",period_start_date:dt,period_end_date:dt,status:"DRAFT",submitted_at:null,created_at:new Date().toISOString()}}); return id; };
  const add=(ov={})=>{ if(locked)return; const tid=ensTs(); D({type:"ADD_E",p:{id:uid(),timesheet_id:tid,entry_date:dt,project_id:d.projects[0]?.id||"",task_type_id:d.taskTypes[0]?.id||"",task_title:"",task_details:"",output_count:0,output_unit:d.taskTypes[0]?.default_unit||"items",work_category:"DeepWork",duration_hours:1,start_time:"",end_time:"",priority:"",evidence_link:"",blockers:"",...ov}}); };
  const upd=(id,f,v)=>{ if(locked)return; const u={id,[f]:v}; if(f==="task_type_id"){const t=d.taskTypes.find(t=>t.id===v);if(t)u.output_unit=t.default_unit;} if(f==="start_time"||f==="end_time"){const en=ents.find(e=>e.id===id);const s2=f==="start_time"?v:en.start_time,e2=f==="end_time"?v:en.end_time;if(s2&&e2){const[sh,sm]=s2.split(":").map(Number),[eh,em]=e2.split(":").map(Number),df=(eh*60+em-sh*60-sm)/60;if(df>0)u.duration_hours=+df.toFixed(2);}} D({type:"UPD_E",p:u}); };
  const rm=id=>{ if(locked)return; D({type:"RM_E",p:id}); tt("Removed","success"); };
  const dup=en=>add({project_id:en.project_id,task_type_id:en.task_type_id,task_title:en.task_title+" (copy)",task_details:en.task_details,output_count:en.output_count,output_unit:en.output_unit,work_category:en.work_category,duration_hours:en.duration_hours});
  const brk=()=>add({task_title:"Break",work_category:"Break",duration_hours:0.5,output_count:0});
  const cpY=()=>{const dd=new Date(dt+"T00:00:00");dd.setDate(dd.getDate()-1);const yd=fmt(dd);const yt=d.timesheets.find(t=>t.employee_id===emp.id&&t.period_start_date===yd);if(!yt){tt("No entries yesterday","warning");return;}const ye=d.entries.filter(e=>e.timesheet_id===yt.id);if(!ye.length){tt("No entries yesterday","warning");return;}ye.forEach(y=>add({project_id:y.project_id,task_type_id:y.task_type_id,task_title:y.task_title,task_details:y.task_details,output_count:y.output_count,output_unit:y.output_unit,work_category:y.work_category,duration_hours:y.duration_hours}));tt(`Copied ${ye.length} entries`,"success");};
  const submit=()=>{if(!ts||!ents.length){tt("Add at least 1 entry","warning");return;}D({type:"UPD_TS",p:{id:ts.id,status:"SUBMITTED",submitted_at:new Date().toISOString()}});D({type:"ADD_AUDIT",p:{entity_type:"timesheet",entity_id:ts.id,action:"SUBMIT",from_status:ts.status,to_status:"SUBMITTED",actor_user_id:emp.user_id,timestamp:new Date().toISOString()}});tt("Submitted!","success");};
  const isFut=dt>today();
  return <div className="fade">
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:24,flexWrap:"wrap",gap:12}}>
      <div><h2 style={{fontSize:"1.3rem",fontWeight:700,marginBottom:2}}>Daily Work Log</h2><p style={{color:P.td,fontSize:".78rem"}}>Track tasks and hours</p></div>
      <div style={{display:"flex",alignItems:"center",gap:10}}><input type="date" value={dt} max={today()} onChange={e=>setDt(e.target.value)} style={{width:160}} />{ts&&<Badge s={ts.status}/>}</div>
    </div>
    {isFut&&<div className="card" style={{marginBottom:16,borderColor:P.or}}><p style={{color:P.or,fontSize:".83rem"}}>⚠ Cannot log future dates.</p></div>}
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))",gap:12,marginBottom:16}}>
      <div className="card" style={{padding:12}}><div style={{fontSize:".67rem",color:P.td,textTransform:"uppercase",marginBottom:3}}>Total</div><div className="mono" style={{fontSize:"1.25rem",fontWeight:700,color:totH>tgt?P.or:P.pr}}>{totH.toFixed(1)}h</div></div>
      <div className="card" style={{padding:12}}><div style={{fontSize:".67rem",color:P.td,textTransform:"uppercase",marginBottom:3}}>Target</div><div className="mono" style={{fontSize:"1.25rem",fontWeight:700}}>{tgt}h</div></div>
      <div className="card" style={{padding:12}}><div style={{fontSize:".67rem",color:P.td,textTransform:"uppercase",marginBottom:3}}>Remaining</div><div className="mono" style={{fontSize:"1.25rem",fontWeight:700,color:rem<=0?P.ac:rem<2?P.or:P.rd}}>{rem>0?rem.toFixed(1)+"h":"✓"}</div></div>
      <div className="card" style={{padding:12}}><div style={{fontSize:".67rem",color:P.td,textTransform:"uppercase",marginBottom:3}}>Entries</div><div className="mono" style={{fontSize:"1.25rem",fontWeight:700}}>{ents.length}</div></div>
    </div>
    {totH>0&&totH<tgt&&!locked&&<div style={{background:"rgba(210,153,34,.08)",border:`1px solid ${P.or}33`,borderRadius:8,padding:"8px 14px",marginBottom:14,fontSize:".8rem",color:P.or}}>⚠ Below target ({totH.toFixed(1)}/{tgt}h)</div>}
    {!locked&&!isFut&&<div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
      <button className="b bs" onClick={()=>add()}>＋ Add Task</button>
      <button className="b bs bgh" onClick={cpY}>📋 Copy Yesterday</button>
      <button className="b bs bgh" onClick={brk}>☕ Break</button>
    </div>}
    {ents.length===0?<Empty icon="📝" msg={isFut?"Cannot log future":"Click 'Add Task' to start"}/>:
    <div style={{display:"flex",flexDirection:"column",gap:10}}>
      {ents.map((en,idx)=><div key={en.id} className="card" style={{padding:14,opacity:locked?.85:1}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <span className="mono" style={{fontSize:".7rem",color:P.td}}>#{idx+1}</span>
          <div style={{display:"flex",gap:5}}><span className="badge" style={{background:`${CC[en.work_category]||P.pr}18`,color:CC[en.work_category]||P.pr}}>{en.work_category}</span>{!locked&&<><button className="b bgh bs" onClick={()=>dup(en)}>⧉</button><button className="b bgh bs" onClick={()=>rm(en.id)} style={{color:P.rd}}>✕</button></>}</div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(165px,1fr))",gap:10}}>
          <div><label style={{fontSize:".67rem",color:P.td,display:"block",marginBottom:3}}>Project</label><select value={en.project_id||""} onChange={e=>upd(en.id,"project_id",e.target.value)} disabled={locked}><option value="">—</option>{d.projects.filter(p=>p.active).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div><label style={{fontSize:".67rem",color:P.td,display:"block",marginBottom:3}}>Task Type</label><select value={en.task_type_id||""} onChange={e=>upd(en.id,"task_type_id",e.target.value)} disabled={locked}><option value="">—</option>{d.taskTypes.filter(t=>t.active).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
          <div><label style={{fontSize:".67rem",color:P.td,display:"block",marginBottom:3}}>Category</label><select value={en.work_category} onChange={e=>upd(en.id,"work_category",e.target.value)} disabled={locked}>{CATS.map(c=><option key={c} value={c}>{c}</option>)}</select></div>
          <div><label style={{fontSize:".67rem",color:P.td,display:"block",marginBottom:3}}>Hours</label><input type="number" step="0.25" min="0" max="12" value={en.duration_hours} onChange={e=>upd(en.id,"duration_hours",+e.target.value)} disabled={locked}/></div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr",gap:10,marginTop:10}}>
          <div><label style={{fontSize:".67rem",color:P.td,display:"block",marginBottom:3}}>Title</label><input type="text" value={en.task_title||""} onChange={e=>upd(en.id,"task_title",e.target.value)} disabled={locked} placeholder="What did you work on?"/></div>
          <div><label style={{fontSize:".67rem",color:P.td,display:"block",marginBottom:3}}>Output</label><input type="number" min="0" value={en.output_count} onChange={e=>upd(en.id,"output_count",+e.target.value)} disabled={locked}/></div>
          <div><label style={{fontSize:".67rem",color:P.td,display:"block",marginBottom:3}}>Unit</label><input type="text" value={en.output_unit||""} onChange={e=>upd(en.id,"output_unit",e.target.value)} disabled={locked}/></div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 2fr",gap:10,marginTop:10}}>
          <div><label style={{fontSize:".67rem",color:P.td,display:"block",marginBottom:3}}>Start</label><input type="time" value={en.start_time||""} onChange={e=>upd(en.id,"start_time",e.target.value)} disabled={locked}/></div>
          <div><label style={{fontSize:".67rem",color:P.td,display:"block",marginBottom:3}}>End</label><input type="time" value={en.end_time||""} onChange={e=>upd(en.id,"end_time",e.target.value)} disabled={locked}/></div>
          <div><label style={{fontSize:".67rem",color:P.td,display:"block",marginBottom:3}}>Details</label><input type="text" value={en.task_details||""} onChange={e=>upd(en.id,"task_details",e.target.value)} disabled={locked} placeholder="Optional..."/></div>
        </div>
      </div>)}
    </div>}
    {ts&&ts.status==="DRAFT"&&ents.length>0&&<div style={{marginTop:18,display:"flex",justifyContent:"flex-end"}}><button className="b bp" onClick={submit}>Submit for Approval →</button></div>}
    {ts&&ts.status==="RETURNED"&&<div style={{marginTop:18}}><div style={{background:"rgba(210,153,34,.08)",border:`1px solid ${P.or}33`,borderRadius:8,padding:14,marginBottom:12}}><strong style={{color:P.or}}>Returned</strong><p style={{fontSize:".8rem",color:P.tm,marginTop:4}}>{d.approvals.filter(a=>a.timesheet_id===ts.id)[0]?.comment||"Please review."}</p></div><button className="b bp" onClick={submit}>Re-submit →</button></div>}
  </div>;
}

// ── My Timesheets ────────────────────────────────────────────
function MyTS(){
  const {state:d,emp}=useApp();
  const my=d.timesheets.filter(t=>t.employee_id===emp.id).sort((a,b)=>b.period_start_date.localeCompare(a.period_start_date));
  return <div className="fade"><h2 style={{fontSize:"1.3rem",fontWeight:700,marginBottom:20}}>My Timesheets</h2>
    {my.length===0?<Empty msg="No timesheets yet."/>:<table><thead><tr><th>Date</th><th>Status</th><th>Entries</th><th>Hours</th><th>Items</th></tr></thead><tbody>
      {my.map(ts=>{const e=d.entries.filter(x=>x.timesheet_id===ts.id);return <tr key={ts.id}><td className="mono" style={{fontSize:".8rem"}}>{ts.period_start_date}</td><td><Badge s={ts.status}/></td><td>{e.length}</td><td className="mono">{sum(e,x=>+x.duration_hours).toFixed(1)}h</td><td className="mono">{sum(e,x=>+x.output_count)}</td></tr>;})}
    </tbody></table>}</div>;
}

// ── Approvals ────────────────────────────────────────────────
function Appr(){
  const {state:d,dispatch:D,emp,tt}=useApp();
  const [fl,setFl]=useState("SUBMITTED"); const [sel,setSel]=useState(null); const [cm,setCm]=useState("");
  const tids=useMemo(()=>emp.role==="admin"?d.employees.map(e=>e.id):d.employees.filter(e=>e.manager_employee_id===emp.id).map(e=>e.id),[d.employees,emp]);
  const flt=d.timesheets.filter(t=>tids.includes(t.employee_id)&&t.employee_id!==emp.id&&(fl==="ALL"||t.status===fl)).sort((a,b)=>b.period_start_date.localeCompare(a.period_start_date));
  const pc=d.timesheets.filter(t=>tids.includes(t.employee_id)&&t.employee_id!==emp.id&&t.status==="SUBMITTED").length;
  const decide=(dec)=>{if((dec==="RETURNED"||dec==="REJECTED")&&!cm.trim()){tt("Comment required","warning");return;}D({type:"UPD_TS",p:{id:sel.id,status:dec}});D({type:"ADD_A",p:{id:uid(),timesheet_id:sel.id,manager_employee_id:emp.id,decision:dec,comment:cm.trim(),decided_at:new Date().toISOString()}});D({type:"ADD_AUDIT",p:{entity_type:"timesheet",entity_id:sel.id,action:dec,from_status:sel.status,to_status:dec,actor_user_id:emp.user_id,timestamp:new Date().toISOString()}});tt(`${dec.toLowerCase()}`,"success");setSel(null);setCm("");};
  const ge=id=>d.employees.find(e=>e.id===id);
  return <div className="fade"><h2 style={{fontSize:"1.3rem",fontWeight:700,marginBottom:20}}>Approvals</h2>
    <div style={{display:"flex",gap:8,marginBottom:20,flexWrap:"wrap"}}>
      {["SUBMITTED","APPROVED","RETURNED","REJECTED","ALL"].map(s=><button key={s} className={`b bs ${fl===s?"bp":""}`} onClick={()=>setFl(s)}>{s==="ALL"?"All":ST[s]?.l||s}{s==="SUBMITTED"&&pc>0&&<span style={{background:P.rd,color:"#fff",borderRadius:"50%",width:18,height:18,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:".62rem",marginLeft:4}}>{pc}</span>}</button>)}
    </div>
    {flt.length===0?<Empty icon="✅" msg="No matching timesheets."/>:<table><thead><tr><th>Employee</th><th>Date</th><th>Status</th><th>Hours</th><th>Items</th><th></th></tr></thead><tbody>
      {flt.map(ts=>{const em=ge(ts.employee_id);const en=d.entries.filter(e=>e.timesheet_id===ts.id);return <tr key={ts.id}><td><div style={{fontWeight:500}}>{em?.full_name}</div><div style={{fontSize:".68rem",color:P.td}}>{em?.employee_code}</div></td><td className="mono" style={{fontSize:".8rem"}}>{ts.period_start_date}</td><td><Badge s={ts.status}/></td><td className="mono">{sum(en,e=>+e.duration_hours).toFixed(1)}h</td><td className="mono">{sum(en,e=>+e.output_count)}</td><td><button className="b bs" onClick={()=>{setSel(ts);setCm("");}}>{ts.status==="SUBMITTED"?"Review":"View"}</button></td></tr>;})}
    </tbody></table>}
    <Mod open={!!sel} close={()=>setSel(null)} title={`Review: ${ge(sel?.employee_id)?.full_name} — ${sel?.period_start_date}`} w={780}>
      {sel&&(()=>{const en=d.entries.filter(e=>e.timesheet_id===sel.id);const th=sum(en,e=>+e.duration_hours);const ti=sum(en,e=>+e.output_count);const bc={};en.forEach(e=>{bc[e.work_category]=(bc[e.work_category]||0)+ +e.duration_hours;});return <>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:18}}>
          <div style={{background:P.bg,padding:12,borderRadius:8,textAlign:"center"}}><div style={{fontSize:".67rem",color:P.td}}>HOURS</div><div className="mono" style={{fontSize:"1.2rem",fontWeight:700,color:P.pr}}>{th.toFixed(1)}h</div></div>
          <div style={{background:P.bg,padding:12,borderRadius:8,textAlign:"center"}}><div style={{fontSize:".67rem",color:P.td}}>OUTPUT</div><div className="mono" style={{fontSize:"1.2rem",fontWeight:700,color:P.ac}}>{ti}</div></div>
          <div style={{background:P.bg,padding:12,borderRadius:8,textAlign:"center"}}><div style={{fontSize:".67rem",color:P.td}}>ENTRIES</div><div className="mono" style={{fontSize:"1.2rem",fontWeight:700}}>{en.length}</div></div>
        </div>
        <div style={{marginBottom:14}}><h4 style={{fontSize:".76rem",color:P.tm,marginBottom:8}}>By Category</h4>{Object.entries(bc).map(([c,h])=><HBar key={c} label={c} value={h} max={th} color={CC[c]||P.pr}/>)}</div>
        <table style={{marginBottom:18}}><thead><tr><th>Task</th><th>Project</th><th>Cat</th><th>Hours</th><th>Output</th></tr></thead><tbody>{en.map(e=><tr key={e.id}><td>{e.task_title||"—"}</td><td>{d.projects.find(p=>p.id===e.project_id)?.name||"—"}</td><td><span className="badge" style={{background:`${CC[e.work_category]}18`,color:CC[e.work_category]}}>{e.work_category}</span></td><td className="mono">{e.duration_hours}h</td><td className="mono">{e.output_count} {e.output_unit}</td></tr>)}</tbody></table>
        {sel.status==="SUBMITTED"&&<div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:4}}>Comment</label><textarea value={cm} onChange={e=>setCm(e.target.value)} rows={2} style={{marginBottom:12}} placeholder="Required for Return/Reject..."/><div style={{display:"flex",gap:8}}><button className="b bg" onClick={()=>decide("APPROVED")}>✓ Approve</button><button className="b bw" onClick={()=>decide("RETURNED")}>↩ Return</button><button className="b br" onClick={()=>decide("REJECTED")}>✕ Reject</button></div></div>}
      </>;})()}
    </Mod>
  </div>;
}

// ── Employee Dashboard ───────────────────────────────────────
function Dash(){
  const {state:d,emp}=useApp(); const now=new Date();
  const [mo,setMo]=useState(now.getMonth()); const [yr,setYr]=useState(now.getFullYear());
  const mts=d.timesheets.filter(t=>{if(t.employee_id!==emp.id)return false;const x=parseD(t.period_start_date);return x.getMonth()===mo&&x.getFullYear()===yr;});
  const me=d.entries.filter(e=>mts.some(t=>t.id===e.timesheet_id));
  const th=sum(me,e=>+e.duration_hours);const ph=sum(me.filter(e=>e.work_category!=="Break"),e=>+e.duration_hours);
  const mh=sum(me.filter(e=>e.work_category==="Meetings"),e=>+e.duration_hours);const ti=sum(me,e=>+e.output_count);
  const wds=wd(yr,mo);const tgt=wds*(+emp.workday_target_hours||8);
  const bc={};CATS.forEach(c=>bc[c]=0);me.forEach(e=>bc[e.work_category]=(bc[e.work_category]||0)+ +e.duration_hours);
  const wk={};me.forEach(e=>{const w=Math.ceil(parseD(e.entry_date).getDate()/7);if(!wk[w])wk[w]={h:0,i:0};wk[w].h+= +e.duration_hours;wk[w].i+= +e.output_count;});
  return <div className="fade">
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24,flexWrap:"wrap",gap:12}}>
      <h2 style={{fontSize:"1.3rem",fontWeight:700}}>My Dashboard</h2>
      <div style={{display:"flex",gap:8}}><select value={mo} onChange={e=>setMo(+e.target.value)} style={{width:125}}>{Array.from({length:12},(_,i)=><option key={i} value={i}>{mn(i)}</option>)}</select><select value={yr} onChange={e=>setYr(+e.target.value)} style={{width:85}}>{[2024,2025,2026].map(y=><option key={y} value={y}>{y}</option>)}</select></div>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))",gap:14,marginBottom:24}}>
      <KPI label="Total Hours" value={th.toFixed(1)+"h"} sub={`Target: ${tgt}h`} icon="⏱" color={P.pr}/>
      <KPI label="Utilization" value={pct(ph,th)+"%"} sub="Productive/Total" icon="⚡" color={P.ac}/>
      <KPI label="Output Rate" value={ph>0?(ti/ph).toFixed(2):"0"} sub="Items/prod hr" icon="📦" color={P.or}/>
      <KPI label="Meeting Load" value={pct(mh,th)+"%"} sub="Meeting hrs/Total" icon="🎙" color={P.pu}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:24}}>
      <div className="card"><h4 style={{fontSize:".76rem",color:P.tm,marginBottom:12}}>Weekly Hours</h4>{Object.keys(wk).length>0?<Chart data={Object.entries(wk).map(([w,v])=>({l:"W"+w,v:v.h}))}/>:<Empty icon="📊" msg="No data"/>}</div>
      <div className="card"><h4 style={{fontSize:".76rem",color:P.tm,marginBottom:12}}>Weekly Output</h4>{Object.keys(wk).length>0?<Chart data={Object.entries(wk).map(([w,v])=>({l:"W"+w,v:v.i}))} color={P.ac}/>:<Empty icon="📊" msg="No data"/>}</div>
    </div>
    <div className="card"><h4 style={{fontSize:".76rem",color:P.tm,marginBottom:12}}>Hours by Category</h4>{CATS.map(c=><HBar key={c} label={c} value={bc[c]} max={Math.max(...Object.values(bc),1)} color={CC[c]}/>)}</div>
  </div>;
}

// ── Team Dashboard ───────────────────────────────────────────
function Team(){
  const {state:d,emp}=useApp(); const now=new Date();
  const [mo,setMo]=useState(now.getMonth()); const [yr,setYr]=useState(now.getFullYear());
  const te=useMemo(()=>emp.role==="admin"?d.employees.filter(e=>e.role!=="admin"):d.employees.filter(e=>e.manager_employee_id===emp.id),[d.employees,emp]);
  const tts=d.timesheets.filter(t=>{const x=parseD(t.period_start_date);return te.some(e=>e.id===t.employee_id)&&x.getMonth()===mo&&x.getFullYear()===yr;});
  const tent=d.entries.filter(e=>tts.some(t=>t.id===e.timesheet_id));
  const th=sum(tent,e=>+e.duration_hours);const ph=sum(tent.filter(e=>e.work_category!=="Break"),e=>+e.duration_hours);const ti=sum(tent,e=>+e.output_count);const wds=wd(yr,mo);
  const bc={};CATS.forEach(c=>bc[c]=0);tent.forEach(e=>bc[e.work_category]=(bc[e.work_category]||0)+ +e.duration_hours);
  let comp=0,totD=0;tts.forEach(t=>{const en=d.entries.filter(e=>e.timesheet_id===t.id);const dh=sum(en,e=>+e.duration_hours);totD++;if(dh>=7.5&&dh<=8.5)comp++;});
  const es=te.map(em=>{const et=tts.filter(t=>t.employee_id===em.id);const ee=d.entries.filter(e=>et.some(t=>t.id===e.timesheet_id));const h=sum(ee,e=>+e.duration_hours);const i=sum(ee,e=>+e.output_count);const br=sum(ee.filter(e=>e.work_category==="Break"),e=>+e.duration_hours);return{...em,h,i,ph:h-br,br,dl:et.length,tgt:wds*8};});
  return <div className="fade">
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24,flexWrap:"wrap",gap:12}}>
      <h2 style={{fontSize:"1.3rem",fontWeight:700}}>Team Dashboard</h2>
      <div style={{display:"flex",gap:8}}><select value={mo} onChange={e=>setMo(+e.target.value)} style={{width:125}}>{Array.from({length:12},(_,i)=><option key={i} value={i}>{mn(i)}</option>)}</select><select value={yr} onChange={e=>setYr(+e.target.value)} style={{width:85}}>{[2024,2025,2026].map(y=><option key={y} value={y}>{y}</option>)}</select></div>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))",gap:14,marginBottom:24}}>
      <KPI label="Team Hours" value={th.toFixed(0)+"h"} icon="⏱" color={P.pr}/><KPI label="Productive" value={ph.toFixed(0)+"h"} icon="⚡" color={P.ac}/><KPI label="Output" value={ti} icon="📦" color={P.or}/><KPI label="Compliance" value={pct(comp,totD)+"%"} sub={`${comp}/${totD} days`} icon="✅" color={P.ac}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:24}}>
      <div className="card"><h4 style={{fontSize:".76rem",color:P.tm,marginBottom:12}}>Categories</h4>{CATS.map(c=><HBar key={c} label={c} value={bc[c]} max={Math.max(...Object.values(bc),1)} color={CC[c]}/>)}</div>
      <div className="card"><h4 style={{fontSize:".76rem",color:P.tm,marginBottom:12}}>Hours by Employee</h4><Chart data={es.map(e=>({l:e.full_name.split(" ")[0],v:e.h}))}/></div>
    </div>
    <div className="card"><h4 style={{fontSize:".76rem",color:P.tm,marginBottom:12}}>Breakdown</h4><div style={{overflowX:"auto"}}><table><thead><tr><th>Employee</th><th>Hours</th><th>Target</th><th>Util%</th><th>Output</th><th>Days</th><th>Flags</th></tr></thead><tbody>
      {es.map(e=>{const fl=[];if(e.h>e.tgt*1.15)fl.push({l:"High OT",c:P.rd});if(e.dl<wds*0.5)fl.push({l:"Low Sub",c:P.or});if(e.h>0&&e.br/e.h>0.2)fl.push({l:"High Break",c:P.or});return <tr key={e.id}><td><div style={{fontWeight:500}}>{e.full_name}</div><div style={{fontSize:".68rem",color:P.td}}>{e.employee_code}</div></td><td className="mono">{e.h.toFixed(1)}h</td><td className="mono" style={{color:P.td}}>{e.tgt}h</td><td className="mono">{pct(e.ph,e.h)}%</td><td className="mono">{e.i}</td><td className="mono">{e.dl}/{wds}</td><td>{fl.map((f,i)=><span key={i} className="badge" style={{background:`${f.c}18`,color:f.c,marginRight:4}}>{f.l}</span>)}</td></tr>;})}
    </tbody></table></div></div>
  </div>;
}

// ── Reports ──────────────────────────────────────────────────
function Rpt(){
  const {state:d}=useApp(); const now=new Date();
  const [mo,setMo]=useState(now.getMonth()); const [yr,setYr]=useState(now.getFullYear());
  const [fE,setFE]=useState("ALL"); const [fT,setFT]=useState("ALL"); const [fP,setFP]=useState("ALL");
  const fts=d.timesheets.filter(t=>{const x=parseD(t.period_start_date);if(x.getMonth()!==mo||x.getFullYear()!==yr)return false;if(fE!=="ALL"&&t.employee_id!==fE)return false;if(fT!=="ALL"){const em=d.employees.find(e=>e.id===t.employee_id);if(!em||em.team_id!==fT)return false;}return true;});
  let fe=d.entries.filter(e=>fts.some(t=>t.id===e.timesheet_id));if(fP!=="ALL")fe=fe.filter(e=>e.project_id===fP);
  const th=sum(fe,e=>+e.duration_hours);const ph=sum(fe.filter(e=>e.work_category!=="Break"),e=>+e.duration_hours);const ti=sum(fe,e=>+e.output_count);
  const bc={};CATS.forEach(c=>bc[c]=0);fe.forEach(e=>bc[e.work_category]=(bc[e.work_category]||0)+ +e.duration_hours);
  const bp={};fe.forEach(e=>{const n=d.projects.find(p=>p.id===e.project_id)?.name||"?";bp[n]=(bp[n]||0)+ +e.duration_hours;});const tp=Object.entries(bp).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const csv=()=>{const h="Date,Employee,Project,TaskType,Title,Category,Hours,Output,Unit";const r=fe.map(e=>{const ts=fts.find(t=>t.id===e.timesheet_id);return[e.entry_date,d.employees.find(x=>x.id===ts?.employee_id)?.full_name,d.projects.find(p=>p.id===e.project_id)?.name,d.taskTypes.find(t=>t.id===e.task_type_id)?.name,`"${e.task_title}"`,e.work_category,e.duration_hours,e.output_count,e.output_unit].join(",");});const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([h+"\n"+r.join("\n")],{type:"text/csv"}));a.download=`worklog_${yr}_${mo+1}.csv`;a.click();};
  return <div className="fade">
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24,flexWrap:"wrap",gap:12}}><h2 style={{fontSize:"1.3rem",fontWeight:700}}>Monthly Reports</h2><button className="b bs" onClick={csv}>📥 CSV</button></div>
    <div style={{display:"flex",gap:10,marginBottom:24,flexWrap:"wrap"}}>
      <select value={mo} onChange={e=>setMo(+e.target.value)} style={{width:125}}>{Array.from({length:12},(_,i)=><option key={i} value={i}>{mn(i)}</option>)}</select>
      <select value={yr} onChange={e=>setYr(+e.target.value)} style={{width:85}}>{[2024,2025,2026].map(y=><option key={y} value={y}>{y}</option>)}</select>
      <select value={fE} onChange={e=>setFE(e.target.value)} style={{width:145}}><option value="ALL">All Employees</option>{d.employees.map(e=><option key={e.id} value={e.id}>{e.full_name}</option>)}</select>
      <select value={fT} onChange={e=>setFT(e.target.value)} style={{width:125}}><option value="ALL">All Teams</option>{d.teams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
      <select value={fP} onChange={e=>setFP(e.target.value)} style={{width:145}}><option value="ALL">All Projects</option>{d.projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:14,marginBottom:24}}>
      <KPI label="Total Hours" value={th.toFixed(1)+"h"} icon="⏱" color={P.pr}/><KPI label="Productive" value={ph.toFixed(1)+"h"} icon="⚡" color={P.ac}/><KPI label="Items" value={ti} icon="📦" color={P.or}/><KPI label="Tasks" value={fe.length} icon="📋" color={P.pu}/><KPI label="Items/ProdHr" value={ph>0?(ti/ph).toFixed(2):"0"} icon="🎯" color={P.pk}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
      <div className="card"><h4 style={{fontSize:".76rem",color:P.tm,marginBottom:12}}>Hours by Category</h4>{CATS.map(c=><HBar key={c} label={c} value={bc[c]} max={Math.max(...Object.values(bc),1)} color={CC[c]}/>)}</div>
      <div className="card"><h4 style={{fontSize:".76rem",color:P.tm,marginBottom:12}}>Top Projects</h4>{tp.length>0?<Chart data={tp.map(([n,h])=>({l:n.slice(0,10),v:h}))}/>:<Empty icon="📊" msg="No data"/>}</div>
    </div>
  </div>;
}

// ── Admin ────────────────────────────────────────────────────
function Adm(){
  const {state:d,dispatch:D,tt}=useApp();
  const [tab,setTab]=useState("emp"); const [mod,setMod]=useState(null); const [fm,setFm]=useState({});
  const tabs=[{k:"emp",l:"Employees",i:"👤"},{k:"tm",l:"Teams",i:"👥"},{k:"pj",l:"Projects",i:"📁"},{k:"tt",l:"Task Types",i:"📌"}];
  const openAdd=t=>{if(t==="emp")setFm({full_name:"",email:"",role:"employee",employee_code:"EMP"+Math.floor(Math.random()*900+100),team_id:"",manager_employee_id:"",workday_target_hours:8,password:"emp123"});else if(t==="tm")setFm({name:""});else if(t==="pj")setFm({name:"",client_name:""});else setFm({name:"",default_unit:"items"});setMod(t);};
  const save=()=>{if(mod==="emp"){if(!fm.full_name||!fm.email){tt("Name & email required","warning");return;}D({type:"ADD_EMP",p:{id:"e_"+uid(),user_id:"u_"+uid(),...fm,active:true}});}else if(mod==="tm"){if(!fm.name){tt("Name required","warning");return;}D({type:"ADD_TEAM",p:{id:"t_"+uid(),...fm}});}else if(mod==="pj"){if(!fm.name){tt("Name required","warning");return;}D({type:"ADD_PROJ",p:{id:"p_"+uid(),...fm,active:true}});}else{if(!fm.name){tt("Name required","warning");return;}D({type:"ADD_TT",p:{id:"tt_"+uid(),...fm,active:true}});}setMod(null);tt("Created!","success");};
  return <div className="fade"><h2 style={{fontSize:"1.3rem",fontWeight:700,marginBottom:20}}>Admin Panel</h2>
    <Tabs tabs={tabs} active={tab} set={setTab}/>
    {tab==="emp"&&<><div style={{display:"flex",justifyContent:"flex-end",marginBottom:12}}><button className="b bp bs" onClick={()=>openAdd("emp")}>+ Employee</button></div><div style={{overflowX:"auto"}}><table><thead><tr><th>Code</th><th>Name</th><th>Email</th><th>Role</th><th>Team</th><th>Manager</th></tr></thead><tbody>{d.employees.map(e=><tr key={e.id}><td className="mono" style={{fontSize:".76rem"}}>{e.employee_code}</td><td style={{fontWeight:500}}>{e.full_name}</td><td style={{color:P.tm,fontSize:".76rem"}}>{e.email}</td><td><span className="badge" style={{background:`${e.role==="admin"?P.rd:e.role==="manager"?P.pu:P.pr}18`,color:e.role==="admin"?P.rd:e.role==="manager"?P.pu:P.pr}}>{e.role}</span></td><td>{d.teams.find(t=>t.id===e.team_id)?.name||"—"}</td><td>{d.employees.find(m=>m.id===e.manager_employee_id)?.full_name||"—"}</td></tr>)}</tbody></table></div></>}
    {tab==="tm"&&<><div style={{display:"flex",justifyContent:"flex-end",marginBottom:12}}><button className="b bp bs" onClick={()=>openAdd("tm")}>+ Team</button></div><table><thead><tr><th>Name</th><th>Members</th></tr></thead><tbody>{d.teams.map(t=><tr key={t.id}><td style={{fontWeight:500}}>{t.name}</td><td>{d.employees.filter(e=>e.team_id===t.id).length}</td></tr>)}</tbody></table></>}
    {tab==="pj"&&<><div style={{display:"flex",justifyContent:"flex-end",marginBottom:12}}><button className="b bp bs" onClick={()=>openAdd("pj")}>+ Project</button></div><table><thead><tr><th>Name</th><th>Client</th><th>Active</th></tr></thead><tbody>{d.projects.map(p=><tr key={p.id}><td style={{fontWeight:500}}>{p.name}</td><td style={{color:P.tm}}>{p.client_name||"—"}</td><td>{p.active?"✓":"✕"}</td></tr>)}</tbody></table></>}
    {tab==="tt"&&<><div style={{display:"flex",justifyContent:"flex-end",marginBottom:12}}><button className="b bp bs" onClick={()=>openAdd("tt")}>+ Task Type</button></div><table><thead><tr><th>Name</th><th>Unit</th><th>Active</th></tr></thead><tbody>{d.taskTypes.map(t=><tr key={t.id}><td style={{fontWeight:500}}>{t.name}</td><td style={{color:P.tm}}>{t.default_unit}</td><td>{t.active?"✓":"✕"}</td></tr>)}</tbody></table></>}
    <Mod open={!!mod} close={()=>setMod(null)} title={`Add ${mod==="emp"?"Employee":mod==="tm"?"Team":mod==="pj"?"Project":"Task Type"}`} w={460}>
      <div style={{display:"flex",flexDirection:"column",gap:12}}>
        {mod==="emp"&&<><div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Name*</label><input type="text" value={fm.full_name||""} onChange={e=>setFm({...fm,full_name:e.target.value})}/></div><div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Email*</label><input type="email" value={fm.email||""} onChange={e=>setFm({...fm,email:e.target.value})}/></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Role</label><select value={fm.role} onChange={e=>setFm({...fm,role:e.target.value})}><option value="employee">Employee</option><option value="manager">Manager</option><option value="admin">Admin</option></select></div><div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Team</label><select value={fm.team_id||""} onChange={e=>setFm({...fm,team_id:e.target.value})}><option value="">None</option>{d.teams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></div></div><div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Manager</label><select value={fm.manager_employee_id||""} onChange={e=>setFm({...fm,manager_employee_id:e.target.value})}><option value="">None</option>{d.employees.filter(e=>e.role==="manager"||e.role==="admin").map(m=><option key={m.id} value={m.id}>{m.full_name}</option>)}</select></div></>}
        {mod==="tm"&&<div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Name*</label><input type="text" value={fm.name||""} onChange={e=>setFm({...fm,name:e.target.value})}/></div>}
        {mod==="pj"&&<><div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Name*</label><input type="text" value={fm.name||""} onChange={e=>setFm({...fm,name:e.target.value})}/></div><div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Client</label><input type="text" value={fm.client_name||""} onChange={e=>setFm({...fm,client_name:e.target.value})}/></div></>}
        {mod==="tt"&&<><div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Name*</label><input type="text" value={fm.name||""} onChange={e=>setFm({...fm,name:e.target.value})}/></div><div><label style={{fontSize:".73rem",color:P.tm,display:"block",marginBottom:3}}>Unit</label><input type="text" value={fm.default_unit||""} onChange={e=>setFm({...fm,default_unit:e.target.value})}/></div></>}
        <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginTop:8}}><button className="b bs" onClick={()=>setMod(null)}>Cancel</button><button className="b bp bs" onClick={save}>Save</button></div>
      </div>
    </Mod>
  </div>;
}

// ── Main App ─────────────────────────────────────────────────
export default function App(){
  const [state,dispatch]=React.useReducer(reducer,null,seed);
  const [emp,setEmp]=useState(null); const [view,setView]=useState("today");
  const [toast,setToast]=useState(null);
  const tt=useCallback((m,t="info")=>setToast({m,t,k:Date.now()}),[]);
  if(!emp) return <><style>{CSS}</style><Login employees={state.employees} onLogin={e=>{setEmp(e);setView("today");}}/></>;
  const V={today:Today,my:MyTS,dash:Dash,appr:Appr,team:Team,rpt:Rpt,adm:Adm}[view]||Today;
  return <Ctx.Provider value={{state,dispatch,emp,tt}}>
    <style>{CSS}</style>
    <div style={{display:"flex",minHeight:"100vh"}}>
      <Side emp={emp} view={view} setView={setView} logout={()=>setEmp(null)}/>
      <main style={{flex:1,padding:24,overflow:"auto",maxHeight:"100vh"}}><V/></main>
    </div>
    {toast&&<Toast key={toast.k} msg={toast.m} type={toast.t} close={()=>setToast(null)}/>}
  </Ctx.Provider>;
}

(()=> {
  const c=window.CYBERLAB_CONFIG||{};
  const ready=window.supabase&&c.SUPABASE_URL&&c.SUPABASE_URL.includes(".supabase.co")&&!c.SUPABASE_URL.includes("YOUR-PROJECT")&&c.SUPABASE_ANON_KEY&&!c.SUPABASE_ANON_KEY.includes("YOUR-ANON");
  const db=ready?window.supabase.createClient(c.SUPABASE_URL,c.SUPABASE_ANON_KEY):null;
  const $=id=>document.getElementById(id);
  const loginPanel=$("loginPanel"),dataPanel=$("dataPanel"),loginError=$("loginError"),rows=$("rows");
  let records=[];
  const esc=v=>String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const fmt=v=>v?new Date(v).toLocaleString("ar",{dateStyle:"short",timeStyle:"short"}):"—";
  function showError(msg){loginError.textContent=msg;}
  function signedIn(user){loginPanel.classList.add("hidden");dataPanel.classList.remove("hidden");$("logout").classList.remove("hidden");load();}
  async function load(){
    if(!db)return;
    $("refresh").disabled=true;
    rows.innerHTML='<tr><td colspan="6">جارٍ تحميل المشاركات...</td></tr>';
    const visitsResult=await db.from("cyberlab_visits").select("id,session_code,device,browser,screen_size,created_at").order("created_at",{ascending:false}).limit(500);
    if(visitsResult.error){
      console.error("CyberLab visits query:",visitsResult.error);
      rows.innerHTML='<tr><td colspan="6">خطأ قراءة الزيارات: '+esc(visitsResult.error.message)+' ('+esc(visitsResult.error.code||"بدون رمز")+')</td></tr>';
      $("refresh").disabled=false;return;
    }
    records=(visitsResult.data||[]).map(v=>({...v,cyberlab_events:[]}));
    if(records.length){
      const ids=records.map(v=>v.id);
      const eventsResult=await db.from("cyberlab_events").select("visit_id,event_type,created_at").in("visit_id",ids);
      if(eventsResult.error){
        console.error("CyberLab events query:",eventsResult.error);
        rows.innerHTML='<tr><td colspan="6">تم تحميل الزيارات، لكن تعذّر تحميل التفاعلات: '+esc(eventsResult.error.message)+' ('+esc(eventsResult.error.code||"بدون رمز")+')</td></tr>';
      }else{
        const byId={};for(const e of (eventsResult.data||[])){(byId[e.visit_id]||(byId[e.visit_id]=[])).push(e);}
        records=records.map(v=>({...v,cyberlab_events:byId[v.id]||[]}));
      }
    }
    let clicks=0,completed=0;
    for(const v of records)for(const e of (v.cyberlab_events||[])){if(e.event_type==="claim_clicked")clicks++;if(e.event_type==="simulation_completed")completed++;}
    $("visits").textContent=records.length;$("clicks").textContent=clicks;$("completed").textContent=completed;
    if(records.length){
      rows.innerHTML=records.map(v=>{
        const ev=(v.cyberlab_events||[]).map(e=>e.event_type==="claim_clicked"?"ضغط زر":e.event_type==="simulation_completed"?"أكمل الدرس":"").filter(Boolean).join("، ")||"زيارة فقط";
        return '<tr><td>'+esc(fmt(v.created_at))+'</td><td dir="ltr">'+esc((v.session_code||"").slice(0,12))+'</td><td>'+esc(v.device)+'</td><td>'+esc(v.browser)+'</td><td dir="ltr">'+esc(v.screen_size)+'</td><td>'+esc(ev)+'</td></tr>';
      }).join("");
    }else if(!rows.innerHTML.includes("تعذّر تحميل التفاعلات")){
      rows.innerHTML='<tr><td colspan="6">لا توجد مشاركات بعد.</td></tr>';
    }
    $("refresh").disabled=false;
  }
  $("loginForm").addEventListener("submit",async e=>{
    e.preventDefault();showError("");
    if(!db){showError("إعدادات Supabase غير مكتملة في config.js.");return;}
    const {data,error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
    if(error){showError("تعذّر تسجيل الدخول: "+error.message);return;}
    signedIn(data.user);
  });
  $("logout").addEventListener("click",async()=>{if(db)await db.auth.signOut();dataPanel.classList.add("hidden");loginPanel.classList.remove("hidden");$("logout").classList.add("hidden");});
  $("refresh").addEventListener("click",load);
  $("csv").addEventListener("click",()=>{
    const lines=[["وقت الزيارة","المعرّف التجريبي","الجهاز","المتصفح","الشاشة","التفاعل"]];
    for(const v of records){const ev=(v.cyberlab_events||[]).map(e=>e.event_type).join("، ")||"زيارة فقط";lines.push([fmt(v.created_at),v.session_code,v.device,v.browser,v.screen_size,ev]);}
    const csv="\uFEFF"+lines.map(row=>row.map(x=>'"'+String(x??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="cyberlab-results.csv";a.click();URL.revokeObjectURL(a.href);
  });
  if(!ready){showError("إعدادات Supabase غير مكتملة في config.js.");return;}
  db.auth.getSession().then(({data})=>{if(data.session)signedIn(data.session.user);});
})();
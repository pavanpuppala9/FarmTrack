/* FarmTrack: Supabase-backed CRUD application */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const cfg = window.FARMTRACK_CONFIG || {};
  const configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_URL.includes("PASTE_") && !cfg.SUPABASE_ANON_KEY.includes("PASTE_");
  let db = null, session = null, chart = null, authMode = "login";
  let farmers = [], transactions = [], lands = [];
  const currency = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(n)||0);
  const today = () => new Date().toISOString().slice(0,10);
  const safe = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),3200);}
  function setBusy(button,busy,label){if(!button)return;button.disabled=busy;if(busy){button.dataset.old=button.textContent;button.textContent=label||"Please wait…";}else{button.textContent=button.dataset.old||button.textContent;}}
  function showAuth(){ $("authScreen").classList.remove("hidden");$("app").classList.add("hidden"); }
  function showApp(){ $("authScreen").classList.add("hidden");$("app").classList.remove("hidden");$("userEmail").textContent=session?.user?.email||"Account"; }
  function openDialog(id){const d=$(id);if(!d.open)d.showModal();}
  function closeDialog(id){$(id).close();}
  async function request(promise){const {data,error}=await promise;if(error)throw error;return data;}
  function requireConfigured(){if(!configured){toast("Add your Supabase URL and anon key in config.js first.");return false;}return true;}

  async function init(){
    if(!configured){showAuth();$("authTitle").textContent="Connect your cloud database";$("authDescription").textContent="Set up Supabase using the instructions in README.md, then add your project URL and anon key to config.js.";$("authForm").classList.add("hidden");$("authSwitch").classList.add("hidden");return;}
    db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
    const {data:{session:s}}=await db.auth.getSession();session=s;
    if(session){showApp();await refreshAll();}else showAuth();
    db.auth.onAuthStateChange((_event,newSession)=>{session=newSession;if(session){showApp();setTimeout(()=>refreshAll().catch(e=>toast(e.message)),0);}else showAuth();});
  }

  $("authSwitch").addEventListener("click",()=>{authMode=authMode==="login"?"signup":"login";$("authTitle").textContent=authMode==="login"?"Welcome back":"Create your account";$("authDescription").textContent=authMode==="login"?"Sign in to manage your farm finances.":"Create an account to securely save your farm records."; $("authSubmit").textContent=authMode==="login"?"Sign in":"Create account";$("authSwitchText").textContent=authMode==="login"?"New to FarmTrack?":"Already have an account?";$("authSwitch").textContent=authMode==="login"?"Create an account":"Sign in";$("authPassword").autocomplete=authMode==="login"?"current-password":"new-password";});
  $("authForm").addEventListener("submit",async e=>{e.preventDefault();if(!requireConfigured())return;const btn=$("authSubmit");setBusy(btn,true);try{const email=$("authEmail").value.trim(),password=$("authPassword").value;if(authMode==="signup"){const {data,error}=await db.auth.signUp({email,password});if(error)throw error;if(!data.session)toast("Account created. Check your email to confirm, then sign in.");else toast("Account created successfully.");}else{const {error}=await db.auth.signInWithPassword({email,password});if(error)throw error;toast("Signed in successfully.");}}catch(err){toast(err.message||"Authentication failed.");}finally{setBusy(btn,false);}});
  $("signOutBtn").addEventListener("click",async()=>{try{await db.auth.signOut();}catch(e){toast(e.message);}});

  async function refreshAll(){
    if(!session)return;
    try{
      const [f,t,l]=await Promise.all([
        request(db.from("farmers").select("*").order("name")),
        request(db.from("transactions").select("*").order("transaction_date",{ascending:false})),
        request(db.from("land_parcels").select("*").order("created_at",{ascending:false}))
      ]);
      farmers=f||[];transactions=t||[];lands=l||[];
      populateSelects();renderAll();
    }catch(err){toast("Could not load cloud data: "+err.message);}
  }
  function populateSelects(){
    const filter=$("farmerFilter"),current=filter.value||"all";
    filter.innerHTML='<option value="all">All farmers</option>'+farmers.map(f=>`<option value="${f.id}">${safe(f.name)}</option>`).join("");
    filter.value=farmers.some(f=>f.id===current)?current:"all";
    const options=farmers.map(f=>`<option value="${f.id}">${safe(f.name)}</option>`).join("");
    $("recordFarmer").innerHTML=options;$("landFarmer").innerHTML=options;
  }
  function filteredTransactions(){const id=$("farmerFilter").value;return id==="all"?transactions:transactions.filter(t=>t.farmer_id===id);}
  function renderAll(){renderDashboard();renderTransactions();renderFarmers();renderLands();}
  function renderDashboard(){
    const rows=filteredTransactions(),sum=type=>rows.filter(x=>x.type===type).reduce((a,x)=>a+Number(x.amount),0);
    const income=sum("income"),expense=sum("expense"),investment=sum("investment"),net=income-expense-investment;
    $("totalIncome").textContent=currency(income);$("totalExpense").textContent=currency(expense);$("totalInvestment").textContent=currency(investment);
    $("netProfit").textContent=currency(net);$("netProfit").style.color=net>=0?"#26814b":"#c65353";
    $("recentRows").innerHTML=rows.slice(0,6).map(t=>`<tr><td>${safe(t.transaction_date)}</td><td>${safe(farmerName(t.farmer_id))}</td><td>${safe(t.crop)}</td><td>${safe(t.category)}</td><td>${pill(t.type)}</td><td class="amount-cell">${currency(t.amount)}</td></tr>`).join("")||emptyRow(6,"No transactions yet.");
    const groups={};rows.forEach(t=>{const k=t.crop||"Unspecified";groups[k]??={income:0,out:0};if(t.type==="income")groups[k].income+=Number(t.amount);else groups[k].out+=Number(t.amount);});
    const entries=Object.entries(groups).sort((a,b)=>(b[1].income-b[1].out)-(a[1].income-a[1].out));
    $("cropSummary").innerHTML=entries.length?entries.slice(0,7).map(([name,v])=>{const net=v.income-v.out;return `<div class="crop-row"><div><b>${safe(name)}</b><small>Sales ${currency(v.income)} · Costs ${currency(v.out)}</small></div><div class="crop-value" style="color:${net>=0?"#26814b":"#c65353"}">${currency(net)}</div></div>`;}).join(""):'<div class="empty-state">Add transactions to see crop performance.</div>';
    drawChart(income,expense+investment);
  }
  function drawChart(income,outflow){
    if(!window.Chart)return; if(chart)chart.destroy();
    chart=new Chart($("financeChart"),{type:"bar",data:{labels:["Income","Expenses + investment"],datasets:[{data:[income,outflow],backgroundColor:["#3b9660","#e4a24b"],borderRadius:8,maxBarThickness:65}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>currency(c.raw)}}},scales:{x:{grid:{display:false},ticks:{color:"#78857c",font:{family:"DM Sans"}}},y:{beginAtZero:true,grid:{color:"#edf1ed"},ticks:{color:"#78857c",callback:v=>"₹"+Number(v).toLocaleString("en-IN")}}}}});
  }
  function farmerName(id){return farmers.find(f=>f.id===id)?.name||"Unknown farmer";}
  function pill(type){return `<span class="type-pill type-${safe(type)}">${safe(type)}</span>`;}
  function emptyRow(cols,text){return `<tr><td colspan="${cols}" class="muted">${text}</td></tr>`;}
  function renderTransactions(){const rows=filteredTransactions();$("transactionRows").innerHTML=rows.map(t=>`<tr><td>${safe(t.transaction_date)}</td><td>${safe(farmerName(t.farmer_id))}</td><td>${safe(t.crop)}</td><td>${safe(t.category)}</td><td>${pill(t.type)}</td><td class="amount-cell">${currency(t.amount)}</td><td><div class="action-group"><button class="small-btn" data-edit-record="${t.id}">Edit</button><button class="small-btn danger" data-delete-record="${t.id}">Delete</button></div></td></tr>`).join("")||emptyRow(7,"No transactions found.");}
  function renderFarmers(){$("farmerCards").innerHTML=farmers.map(f=>`<article class="entity-card"><div class="entity-top"><div><h3>${safe(f.name)}</h3><p>${safe(f.village||"Village not added")}</p><p>${safe(f.phone||"Phone not added")}</p></div><div class="entity-icon">👨‍🌾</div></div><div class="entity-actions"><button class="small-btn" data-edit-farmer="${f.id}">Edit</button><button class="small-btn danger" data-delete-farmer="${f.id}">Delete</button></div></article>`).join("")||'<div class="empty-state">No farmers yet. Add your first farmer.</div>';}
  function renderLands(){$("landCards").innerHTML=lands.map(l=>`<article class="entity-card"><div class="entity-top"><div><h3>${safe(l.name)}</h3><p>${safe(farmerName(l.farmer_id))}</p><p>${safe(l.crop)}</p><p><b>${Number(l.area)} ${safe(l.unit)}</b></p></div><div class="entity-icon">🌾</div></div><div class="entity-actions"><button class="small-btn" data-edit-land="${l.id}">Edit</button><button class="small-btn danger" data-delete-land="${l.id}">Delete</button></div></article>`).join("")||'<div class="empty-state">No land parcels yet. Add your first field.</div>';}

  function openRecord(t=null){$("recordModalTitle").textContent=t?"Edit transaction":"Add transaction";$("recordId").value=t?.id||"";$("recordFarmer").value=t?.farmer_id||farmers[0]?.id||"";$("recordType").value=t?.type||"expense";$("recordDate").value=t?.transaction_date||today();$("recordCrop").value=t?.crop||"";$("recordCategory").value=t?.category||"Other";$("recordAmount").value=t?.amount??"";$("recordNotes").value=t?.notes||"";openDialog("recordDialog");}
  $("recordForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("recordId").value;const payload={farmer_id:$("recordFarmer").value,type:$("recordType").value,transaction_date:$("recordDate").value,crop:$("recordCrop").value.trim(),category:$("recordCategory").value,amount:Number($("recordAmount").value),notes:$("recordNotes").value.trim()};if(!payload.farmer_id){toast("Add a farmer before adding transactions.");return;}try{if(id)await request(db.from("transactions").update(payload).eq("id",id));else await request(db.from("transactions").insert(payload));closeDialog("recordDialog");toast(id?"Transaction updated.":"Transaction saved.");await refreshAll();}catch(err){toast(err.message);}});
  function openFarmer(f=null){$("farmerModalTitle").textContent=f?"Edit farmer":"Add farmer";$("farmerId").value=f?.id||"";$("farmerName").value=f?.name||"";$("farmerPhone").value=f?.phone||"";$("farmerVillage").value=f?.village||"";openDialog("farmerDialog");}
  $("farmerForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("farmerId").value;const payload={name:$("farmerName").value.trim(),phone:$("farmerPhone").value.trim(),village:$("farmerVillage").value.trim()};try{if(id)await request(db.from("farmers").update(payload).eq("id",id));else await request(db.from("farmers").insert(payload));closeDialog("farmerDialog");toast(id?"Farmer updated.":"Farmer added.");await refreshAll();}catch(err){toast(err.message);}});
  function openLand(l=null){$("landModalTitle").textContent=l?"Edit land":"Add land";$("landId").value=l?.id||"";$("landFarmer").value=l?.farmer_id||farmers[0]?.id||"";$("landName").value=l?.name||"";$("landArea").value=l?.area??"";$("landUnit").value=l?.unit||"acres";$("landCrop").value=l?.crop||"";openDialog("landDialog");}
  $("landForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("landId").value;const payload={farmer_id:$("landFarmer").value,name:$("landName").value.trim(),area:Number($("landArea").value),unit:$("landUnit").value,crop:$("landCrop").value.trim()};try{if(id)await request(db.from("land_parcels").update(payload).eq("id",id));else await request(db.from("land_parcels").insert(payload));closeDialog("landDialog");toast(id?"Land updated.":"Land saved.");await refreshAll();}catch(err){toast(err.message);}});

  async function remove(table,id,label){if(!confirm(`Delete this ${label}? This cannot be undone.`))return;try{await request(db.from(table).delete().eq("id",id));toast(`${label[0].toUpperCase()+label.slice(1)} deleted.`);await refreshAll();}catch(err){toast(err.message);}}
  document.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.page){document.querySelectorAll(".nav-item[data-page]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));$("page-"+b.dataset.page).classList.add("active");$("pageTitle").textContent=({dashboard:"Dashboard",transactions:"Transactions",farmers:"Farmers",land:"Land & crops"})[b.dataset.page];$("sidebar").classList.remove("open");}
    if(b.dataset.goto){document.querySelector('[data-page="transactions"]').click();}
    if(b.dataset.close)closeDialog(b.dataset.close);
    if(b.id==="quickAddBtn"||b.id==="addTransactionBtn")openRecord();
    if(b.id==="addFarmerBtn")openFarmer();
    if(b.id==="addLandBtn")openLand();
    if(b.dataset.editRecord){const t=transactions.find(x=>x.id===b.dataset.editRecord);if(t)openRecord(t);}
    if(b.dataset.deleteRecord)remove("transactions",b.dataset.deleteRecord,"transaction");
    if(b.dataset.editFarmer){const f=farmers.find(x=>x.id===b.dataset.editFarmer);if(f)openFarmer(f);}
    if(b.dataset.deleteFarmer)remove("farmers",b.dataset.deleteFarmer,"farmer");
    if(b.dataset.editLand){const l=lands.find(x=>x.id===b.dataset.editLand);if(l)openLand(l);}
    if(b.dataset.deleteLand)remove("land_parcels",b.dataset.deleteLand,"land record");
  });
  $("farmerFilter").addEventListener("change",renderAll);
  $("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  $("quickAddBtn").addEventListener("click",()=>{if(!farmers.length){toast("Add a farmer first.");openFarmer();}});
  $("addTransactionBtn").addEventListener("click",()=>{if(!farmers.length){toast("Add a farmer first.");openFarmer();}});
  $("recordDate").value=today();
  init();
})();
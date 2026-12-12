/* FarmTrack: Supabase-backed CRUD application */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const cfg = window.FARMTRACK_CONFIG || {};
  const configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_URL.includes("PASTE_") && !cfg.SUPABASE_ANON_KEY.includes("PASTE_");
  let db = null, session = null, chart = null, authMode = "login";
  let farmers = [], transactions = [], lands = [];
  let fieldMap = null, drawnItems = null, currentBoundary = [];
  const currency = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(n)||0);

  const today = () => new Date().toISOString().slice(0,10);
  const translations = {
    te: {
      "WORKSPACE":"పని విభాగం","Dashboard":"డాష్‌బోర్డ్","Transactions":"లావాదేవీలు","Farmers":"రైతులు","Land & crops":"భూమి & పంటలు",
      "Language":"భాష","Add transaction":"లావాదేవీ చేర్చండి","Make every season count.":"ప్రతి సాగు సీజన్‌ను సద్వినియోగం చేసుకోండి.",
      "Track investments, monitor crop sales and understand your returns.":"పెట్టుబడులను నమోదు చేయండి, పంట అమ్మకాలను గమనించండి, లాభనష్టాలను తెలుసుకోండి.",
      "Total income":"మొత్తం ఆదాయం","Crop sales and other income":"పంట అమ్మకాలు మరియు ఇతర ఆదాయం","Operating expenses":"నిర్వహణ ఖర్చులు",
      "Day-to-day farming costs":"రోజువారీ వ్యవసాయ ఖర్చులు","Capital investment":"మూలధన పెట్టుబడి","Initial and long-term investment":"ప్రారంభ మరియు దీర్ఘకాలిక పెట్టుబడి",
      "Net cash result":"నికర నగదు ఫలితం","Income − expenses − investment":"ఆదాయం − ఖర్చులు − పెట్టుబడి","Income & outflow":"ఆదాయం మరియు ఖర్చులు",
      "Crop performance":"పంట పనితీరు","Add transactions to see crop performance.":"పంట పనితీరును చూడటానికి లావాదేవీలను చేర్చండి.",
      "Recent transactions":"ఇటీవలి లావాదేవీలు","Record and update every rupee flowing into or out of your farm.":"వ్యవసాయంలో వచ్చే మరియు వెళ్లే ప్రతి రూపాయిని నమోదు చేయండి.",
      "Add farmer":"రైతును చేర్చండి","Manage the farmers whose records you maintain.":"మీరు నిర్వహించే రైతుల వివరాలను నిర్వహించండి.",
      "Add land":"భూమిని చేర్చండి","Keep track of land parcels, area measurements and crops.":"భూమి వివరాలు, విస్తీర్ణం మరియు పంటలను నమోదు చేయండి.",
      "Land name / location":"భూమి పేరు / స్థానం","Mark the field boundary":"పొలం సరిహద్దును గుర్తించండి",
      "Zoom and move the map, then choose the polygon tool and click each corner of the field.":"మ్యాప్‌ను జూమ్ చేసి కదిలించండి. బహుభుజి సాధనాన్ని ఎంచుకుని పొలం ప్రతి మూలపై క్లిక్ చేయండి.",
      "Clear boundary":"సరిహద్దును తొలగించండి","No boundary drawn yet":"ఇంకా సరిహద్దు గీయలేదు","Area":"విస్తీర్ణం","Unit":"కొలమానం","Crop grown":"సాగు పంట",
      "Save land":"భూమి వివరాలను సేవ్ చేయండి","All farmers":"రైతులందరూ","Sign out":"సైన్ అవుట్","Cloud connected":"క్లౌడ్‌కు కనెక్ట్ అయింది",
      "Add your first field.":"మీ మొదటి పొలాన్ని చేర్చండి.","Village not added":"గ్రామం నమోదు కాలేదు","Phone not added":"ఫోన్ నంబర్ నమోదు కాలేదు",
      "No transactions yet.":"ఇంకా లావాదేవీలు లేవు.","No transactions found.":"లావాదేవీలు కనబడలేదు.","Edit":"మార్చండి","Delete":"తొలగించండి",
      "No farmers yet. Add your first farmer.":"ఇంకా రైతులు లేరు. మొదటి రైతును చేర్చండి.","No land parcels yet. Add your first field.":"ఇంకా భూమి వివరాలు లేవు. మొదటి పొలాన్ని చేర్చండి.",
      "Field boundary drawn":"పొలం సరిహద్దు గీయబడింది","Draw a polygon to calculate area":"విస్తీర్ణం లెక్కించడానికి బహుభుజిని గీయండి",
      "Boundary cleared":"సరిహద్దు తొలగించబడింది","Field area calculated":"పొలం విస్తీర్ణం లెక్కించబడింది","Total cultivated area":"మొత్తం సాగు భూమి","Boundary saved":"సరిహద్దు సేవ్ అయింది","FARM FINANCE, MADE SIMPLE":"వ్యవసాయ ఆర్థిక నిర్వహణ సులభంగా","Welcome back":"స్వాగతం","Sign in to manage your farm finances.":"వ్యవసాయ ఆర్థిక వివరాలను నిర్వహించడానికి సైన్ ఇన్ చేయండి.","Email address":"ఇమెయిల్ చిరునామా","Password":"పాస్‌వర్డ్","Sign in":"సైన్ ఇన్","New to FarmTrack?":"FarmTrack కు కొత్తవారా?","Create an account":"ఖాతా సృష్టించండి","Your data is private to your account and stored in your Supabase cloud database.":"మీ డేటా మీ ఖాతాలో భద్రంగా Supabase క్లౌడ్‌లో నిల్వ ఉంటుంది.","YOUR FARM AT A GLANCE":"మీ వ్యవసాయ స్థితి","FINANCIAL SUMMARY":"ఆర్థిక సారాంశం","CROP BREAKDOWN":"పంటల వివరాలు","LATEST ACTIVITY":"ఇటీవలి కార్యకలాపాలు","Date":"తేదీ","Farmer":"రైతు","Crop":"పంట","Category":"వర్గం","Type":"రకం","Amount":"మొత్తం","Actions":"చర్యలు","FINANCIAL ENTRY":"ఆర్థిక నమోదు","FARMER PROFILE":"రైతు వివరాలు","LAND REGISTER":"భూమి రిజిస్టర్","Transaction type":"లావాదేవీ రకం","Amount (₹)":"మొత్తం (₹)","Notes":"గమనికలు","Land name / location":"భూమి పేరు / స్థానం","Mark the field boundary":"పొలం సరిహద్దును గుర్తించండి","Zoom and move the map, then choose the polygon tool and click each corner of the field.":"మ్యాప్‌ను జూమ్ చేసి కదిలించండి. బహుభుజి సాధనాన్ని ఎంచుకుని పొలం ప్రతి మూలపై క్లిక్ చేయండి.","Clear boundary":"సరిహద్దును తొలగించండి","No boundary drawn yet":"ఇంకా సరిహద్దు గీయలేదు","Area":"విస్తీర్ణం","Unit":"కొలమానం","Crop grown":"సాగు పంట","Save land":"భూమి వివరాలను సేవ్ చేయండి"
    }
  };
  let currentLanguage = localStorage.getItem("farmtrack-language") || "en";
  function tr(value){return currentLanguage==="te" ? (translations.te[value] || value) : value;}
  function applyLanguage(){
    document.documentElement.lang=currentLanguage==="te"?"te":"en";
    document.querySelectorAll("[data-i18n]").forEach(el=>{const key=el.getAttribute("data-i18n");el.textContent=tr(key);});
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>el.placeholder=tr(el.getAttribute("data-i18n-placeholder")));
    const selector=$("languageSelect");if(selector)selector.value=currentLanguage;
  }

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
  function renderAll(){renderDashboard();renderTransactions();renderFarmers();renderLands();applyLanguage();}
  function renderDashboard(){
    const rows=filteredTransactions(),sum=type=>rows.filter(x=>x.type===type).reduce((a,x)=>a+Number(x.amount),0);
    const income=sum("income"),expense=sum("expense"),investment=sum("investment"),net=income-expense-investment;
    $("totalIncome").textContent=currency(income);$("totalExpense").textContent=currency(expense);$("totalInvestment").textContent=currency(investment);
    $("netProfit").textContent=currency(net);$("netProfit").style.color=net>=0?"#26814b":"#c65353";
    $("recentRows").innerHTML=rows.slice(0,6).map(t=>`<tr><td>${safe(t.transaction_date)}</td><td>${safe(farmerName(t.farmer_id))}</td><td>${safe(t.crop)}</td><td>${safe(t.category)}</td><td>${pill(t.type)}</td><td class="amount-cell">${currency(t.amount)}</td></tr>`).join("")||emptyRow(6,tr("No transactions yet."));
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
  function renderTransactions(){const rows=filteredTransactions();$("transactionRows").innerHTML=rows.map(t=>`<tr><td>${safe(t.transaction_date)}</td><td>${safe(farmerName(t.farmer_id))}</td><td>${safe(t.crop)}</td><td>${safe(t.category)}</td><td>${pill(t.type)}</td><td class="amount-cell">${currency(t.amount)}</td><td><div class="action-group"><button class="small-btn" data-edit-record="${t.id}">${safe(tr("Edit"))}</button><button class="small-btn danger" data-delete-record="${t.id}">${safe(tr("Delete"))}</button></div></td></tr>`).join("")||emptyRow(7,tr("No transactions found."));}
  function renderFarmers(){$("farmerCards").innerHTML=farmers.map(f=>`<article class="entity-card"><div class="entity-top"><div><h3>${safe(f.name)}</h3><p>${safe(f.village||"Village not added")}</p><p>${safe(f.phone||"Phone not added")}</p></div><div class="entity-icon">👨‍🌾</div></div><div class="entity-actions"><button class="small-btn" data-edit-farmer="${f.id}">${safe(tr("Edit"))}</button><button class="small-btn danger" data-delete-farmer="${f.id}">${safe(tr("Delete"))}</button></div></article>`).join("")||`<div class="empty-state">${safe(tr("No farmers yet. Add your first farmer."))}</div>`;}
  function renderLands(){
    const totalSqm=lands.reduce((sum,l)=>sum+(Number(l.area_sqm)||Number(l.area)*(SQM_PER_UNIT[l.unit]||SQM_PER_UNIT.acres)),0);
    const totalAcres=totalSqm/SQM_PER_UNIT.acres;
    $("landCards").innerHTML=`<article class="entity-card land-total-card"><p class="eyebrow">${safe(tr("Total cultivated area"))}</p><h3>${totalAcres.toFixed(3)} acres</h3><p>${(totalSqm/10000).toFixed(3)} hectares · ${(totalSqm/SQM_PER_UNIT.cents).toFixed(1)} cents</p></article>`+
    (lands.map(l=>`<article class="entity-card"><div class="entity-top"><div><h3>${safe(l.name)}</h3><p>${safe(farmerName(l.farmer_id))}</p><p>${safe(l.crop)}</p><p><b>${Number(l.area)} ${safe(l.unit)}</b></p>${l.boundary?`<p class="boundary-tag">✓ ${safe(tr("Boundary saved"))}</p>`:""}</div><div class="entity-icon">🌾</div></div><div class="entity-actions"><button class="small-btn" data-edit-land="${l.id}">${safe(tr("Edit"))}</button><button class="small-btn danger" data-delete-land="${l.id}">${safe(tr("Delete"))}</button></div></article>`).join("")||`<div class="empty-state">${safe(tr("No land parcels yet. Add your first field."))}</div>`);
  }

  function openRecord(t=null){$("recordModalTitle").textContent=t?"Edit transaction":"Add transaction";$("recordId").value=t?.id||"";$("recordFarmer").value=t?.farmer_id||farmers[0]?.id||"";$("recordType").value=t?.type||"expense";$("recordDate").value=t?.transaction_date||today();$("recordCrop").value=t?.crop||"";$("recordCategory").value=t?.category||"Other";$("recordAmount").value=t?.amount??"";$("recordNotes").value=t?.notes||"";openDialog("recordDialog");}
  $("recordForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("recordId").value;const payload={farmer_id:$("recordFarmer").value,type:$("recordType").value,transaction_date:$("recordDate").value,crop:$("recordCrop").value.trim(),category:$("recordCategory").value,amount:Number($("recordAmount").value),notes:$("recordNotes").value.trim()};if(!payload.farmer_id){toast("Add a farmer before adding transactions.");return;}try{if(id)await request(db.from("transactions").update(payload).eq("id",id));else await request(db.from("transactions").insert(payload));closeDialog("recordDialog");toast(id?"Transaction updated.":"Transaction saved.");await refreshAll();}catch(err){toast(err.message);}});
  function openFarmer(f=null){$("farmerModalTitle").textContent=f?"Edit farmer":"Add farmer";$("farmerId").value=f?.id||"";$("farmerName").value=f?.name||"";$("farmerPhone").value=f?.phone||"";$("farmerVillage").value=f?.village||"";openDialog("farmerDialog");}
  $("farmerForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("farmerId").value;const payload={name:$("farmerName").value.trim(),phone:$("farmerPhone").value.trim(),village:$("farmerVillage").value.trim()};try{if(id)await request(db.from("farmers").update(payload).eq("id",id));else await request(db.from("farmers").insert(payload));closeDialog("farmerDialog");toast(id?"Farmer updated.":"Farmer added.");await refreshAll();}catch(err){toast(err.message);}});

  const SQM_PER_UNIT = {acres:4046.8564224,cents:40.468564224,hectares:10000};
  function polygonAreaSqm(points){
    if(!points || points.length<3)return 0;
    const radius=6378137, rad=Math.PI/180;let total=0;
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      total+=(b[1]-a[1])*rad*(2+Math.sin(a[0]*rad)+Math.sin(b[0]*rad));
    }
    return Math.abs(total*radius*radius/2);
  }
  function updateBoundary(points){
    currentBoundary=points||[];
    $("landBoundary").value=JSON.stringify(currentBoundary);
    const sqm=polygonAreaSqm(currentBoundary);
    if(currentBoundary.length>=3 && sqm>0){
      const unit=$("landUnit").value||"acres";
      $("landArea").value=(sqm/SQM_PER_UNIT[unit]).toFixed(3);
      $("boundaryStatus").textContent=`${tr("Field area calculated")}: ${(sqm/SQM_PER_UNIT[unit]).toFixed(3)} ${unit}`;
      $("boundaryStatus").classList.add("boundary-ready");
    }else{
      $("boundaryStatus").textContent=tr("No boundary drawn yet");
      $("boundaryStatus").classList.remove("boundary-ready");
    }
  }
  function pointsFromLayer(layer){return layer.getLatLngs()[0].map(p=>[p.lat,p.lng]);}
  function initFieldMap(){
    if(!window.L){$("boundaryStatus").textContent="Map library could not load. Check your internet connection.";return;}
    if(!fieldMap){
      fieldMap=L.map("fieldMap").setView([16.5,80.6],13);
      const streetLayer=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'});
      const satelliteLayer=L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,attribution:'Imagery &copy; Esri'});
      // Esri's transparent reference overlay adds village, town, city and road labels over satellite imagery.
      const satelliteLabels=L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,pane:'overlayPane',opacity:1,attribution:'Labels &copy; Esri'});
      const terrainLayer=L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",{maxZoom:17,attribution:'Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; OpenTopoMap'});
      const baseLayers={street:streetLayer,satellite:satelliteLayer,terrain:terrainLayer};
      let activeBaseLayer=streetLayer;
      streetLayer.addTo(fieldMap);
      document.querySelectorAll("[data-map-layer]").forEach(button=>{
        button.addEventListener("click",()=>{
          const nextLayer=baseLayers[button.dataset.mapLayer];
          if(!nextLayer)return;
          if(activeBaseLayer)fieldMap.removeLayer(activeBaseLayer);
          if(fieldMap.hasLayer(satelliteLabels))fieldMap.removeLayer(satelliteLabels);
          nextLayer.addTo(fieldMap);
          if(button.dataset.mapLayer==='satellite')satelliteLabels.addTo(fieldMap);
          activeBaseLayer=nextLayer;
          document.querySelectorAll("[data-map-layer]").forEach(b=>b.classList.toggle("active",b===button));
          setTimeout(()=>fieldMap.invalidateSize(true),120);
        });
      });
      drawnItems=new L.FeatureGroup();fieldMap.addLayer(drawnItems);
      fieldMap.addControl(new L.Control.Draw({draw:{polyline:false,rectangle:false,circle:false,circlemarker:false,marker:false,polygon:{allowIntersection:false,showArea:true}},edit:{featureGroup:drawnItems,remove:true}}));
      fieldMap.on(L.Draw.Event.CREATED,e=>{drawnItems.clearLayers();drawnItems.addLayer(e.layer);updateBoundary(pointsFromLayer(e.layer));});
      fieldMap.on(L.Draw.Event.EDITED,()=>{const layer=drawnItems.getLayers()[0];updateBoundary(layer?pointsFromLayer(layer):[]);});
      fieldMap.on(L.Draw.Event.DELETED,()=>updateBoundary([]));
    }
    drawnItems.clearLayers();
    if(currentBoundary.length>=3){const layer=L.polygon(currentBoundary);drawnItems.addLayer(layer);fieldMap.fitBounds(layer.getBounds(),{padding:[20,20]});}
    setTimeout(()=>fieldMap.invalidateSize(true),250);
  }
  const mapBox=document.querySelector(".map-instructions");
  $("mapFullscreenBtn").addEventListener("click",async()=>{
    try{
      if(!document.fullscreenElement){await mapBox.requestFullscreen();$("mapFullscreenBtn").textContent="✕ Exit full screen";}
      else{await document.exitFullscreen();$("mapFullscreenBtn").textContent="⛶ Full screen map";}
    }catch(_){mapBox.classList.toggle("map-expanded");}
    setTimeout(()=>fieldMap?.invalidateSize(true),350);
  });
  document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement){$("mapFullscreenBtn").textContent="⛶ Full screen map";}setTimeout(()=>fieldMap?.invalidateSize(true),400);});
  window.addEventListener("resize",()=>setTimeout(()=>fieldMap?.invalidateSize(true),200));
  $("clearBoundaryBtn").addEventListener("click",()=>{if(drawnItems)drawnItems.clearLayers();updateBoundary([]);toast(tr("Boundary cleared"));});
  $("landUnit").addEventListener("change",()=>{if(currentBoundary.length>=3)updateBoundary(currentBoundary);});
  function openLand(l=null){
    $("landModalTitle").textContent=l?"Edit land":"Add land";$("landId").value=l?.id||"";
    $("landFarmer").value=l?.farmer_id||farmers[0]?.id||"";$("landName").value=l?.name||"";
    $("landArea").value=l?.area??"";$("landUnit").value=l?.unit||"acres";
    const savedCrops=String(l?.crop||"").split(",").map(x=>x.trim()).filter(Boolean);
    document.querySelectorAll('input[name="landCropOption"]').forEach(box=>{box.checked=savedCrops.includes(box.value);});
    try{currentBoundary=Array.isArray(l?.boundary)?l.boundary:JSON.parse(l?.boundary||"[]");}catch(_){currentBoundary=[];}
    $("landBoundary").value=JSON.stringify(currentBoundary);updateBoundary(currentBoundary);
    openDialog("landDialog");setTimeout(initFieldMap,180);
  }
  $("landForm").addEventListener("submit",async e=>{
    e.preventDefault();const id=$("landId").value;const boundary=currentBoundary.length>=3?currentBoundary:null;
    const areaSqm=boundary?polygonAreaSqm(boundary):Number($("landArea").value)*SQM_PER_UNIT[$("landUnit").value];
    const selectedCrops=[...document.querySelectorAll('input[name="landCropOption"]:checked')].map(box=>box.value);
    if(!selectedCrops.length){toast("Select at least one crop grown on this land.");return;}
    const payload={farmer_id:$("landFarmer").value,name:$("landName").value.trim(),area:Number($("landArea").value),unit:$("landUnit").value,crop:selectedCrops.join(", "),boundary,area_sqm:areaSqm||null};
    try{if(id)await request(db.from("land_parcels").update(payload).eq("id",id));else await request(db.from("land_parcels").insert(payload));closeDialog("landDialog");toast(id?"Land updated.":"Land saved.");await refreshAll();}
    catch(err){toast(err.message);}
  });

  async function remove(table,id,label){if(!confirm(`Delete this ${label}? This cannot be undone.`))return;try{await request(db.from(table).delete().eq("id",id));toast(`${label[0].toUpperCase()+label.slice(1)} deleted.`);await refreshAll();}catch(err){toast(err.message);}}
  document.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.page){document.querySelectorAll(".nav-item[data-page]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));$("page-"+b.dataset.page).classList.add("active");$("pageTitle").textContent=tr(({dashboard:"Dashboard",transactions:"Transactions",farmers:"Farmers",land:"Land & crops"})[b.dataset.page]);$("sidebar").classList.remove("open");}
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
  $("languageSelect").addEventListener("change",e=>{currentLanguage=e.target.value;localStorage.setItem("farmtrack-language",currentLanguage);applyLanguage();renderAll();});
  applyLanguage();
  $("recordDate").value=today();
  init();
})();
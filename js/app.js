(() => {
"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const Backend=window.FrontierBackend;
const financeCategories={
  income:["Salário","Freela","Venda","Reembolso","Rendimentos","Presente","Benefício","Renda extra","Outros"],
  expense:["Moradia","Alimentação","Transporte","Saúde","Educação","Lazer","Animais","Veículos","Viagem","Projetos","Contas","Dívidas","Assinaturas","Livros","Outros"],
  reserve:["Reserva de emergência","Estudos","Viagem","Veículo","Casa","Projeto","Compra","Outro"],
  transfer:["Transferência"]
};
const categories=[...new Set(Object.values(financeCategories).flat())];
const reserveDefaultTargets=["Reserva de emergência","Estudos","Viagem","Veículo","Casa","Curso","Concurso","Projeto","Compra"];
const tableMap={projects:"projects",finance:"finance_entries",accounts:"accounts",notes:"notes",noteFolders:"note_folders",pets:"pets",calendar:"calendar_events",vehicles:"vehicles",studySessions:"study_sessions",books:"books",habits:"habits",habitLogs:"habit_logs",notifications:"notifications",debts:"debts"};
const projectTypes={
  purchase:{category:"Compra",icon:"🚗",title:"Compra",desc:"Carro, moto, computador ou outra compra importante."},
  travel:{category:"Viagem",icon:"🌎",title:"Viagem",desc:"Roteiro, orçamento, checklist, documentos e gastos."},
  learning:{category:"Aprendizado",icon:"💻",title:"Aprendizado",desc:"IA, programação, idioma, curso ou habilidade."},
  career:{category:"Carreira",icon:"📚",title:"Carreira / Concurso",desc:"Provas, matérias, horas de estudo e etapas."},
  personal:{category:"Pessoal",icon:"✨",title:"Projeto pessoal",desc:"Objetivo livre acompanhado por tarefas e etapas."}
};
let user=null,state=Backend.blankState(),activeNoteId=null,projectFilter="",calendarCursor=new Date(),selectedCalendarDate="",noteSaveTimer=null;
let wizard={step:1,type:"",milestones:[],tasks:[],data:{}};
let editingFinanceId=null,editingDebtId=null,payingDebtId=null,editingCalendarId=null,editingVehicleId=null,editingBookId=null,editingProjectId=null,editingHabitId=null,deferredInstallPrompt=null;
let appPrefs={display_name:"",week_start:"sunday",theme:"dark",default_page:"dashboard"};

function uid(prefix="id"){return prefix+"_"+Date.now()+"_"+Math.random().toString(36).slice(2,8)}
function esc(v=""){return String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
function stripHtml(html=""){const d=document.createElement("div");d.innerHTML=html;return d.textContent||""}
const brlFormatter=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL",minimumFractionDigits:2,maximumFractionDigits:2});
function money(v){return brlFormatter.format(Number(v||0))}
function parseMoney(v){
  if(typeof v==="number")return Number.isFinite(v)?v:0;
  let s=String(v??"").trim().replace(/R\$/gi,"").replace(/\s/g,"");
  if(!s)return 0;
  if(s.includes(","))s=s.replace(/\./g,"").replace(",",".");
  else if(/^[-+]?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,"");
  s=s.replace(/[^0-9+\-.]/g,"");
  const n=Number(s);return Number.isFinite(n)?n:0
}
function formatCurrencyField(el){if(!el)return;const raw=String(el.value||"").trim();el.value=raw?money(parseMoney(raw)):""}
function dateKeyLocal(d=new Date()){const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,"0"),day=String(d.getDate()).padStart(2,"0");return `${y}-${m}-${day}`}
function today(){return dateKeyLocal(new Date())}
function localDate(s){return s?new Date(s+"T12:00:00"):null}
function dateBR(s){const d=localDate(s);return d?d.toLocaleDateString("pt-BR"):"—"}
function addMonths(dateString,count){const d=localDate(dateString)||new Date();const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+count);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return dateKeyLocal(d)}
function addDays(dateString,count){const d=localDate(dateString)||new Date();d.setDate(d.getDate()+count);return dateKeyLocal(d)}
function addYears(dateString,count){const d=localDate(dateString)||new Date();const month=d.getMonth(),day=d.getDate();d.setFullYear(d.getFullYear()+count);if(d.getMonth()!==month){d.setDate(0)}return dateKeyLocal(d)}
function monthKey(s){return String(s||"").slice(0,7)}
function isCurrentMonth(s){return monthKey(s)===today().slice(0,7)}
function daysUntil(s,base=today()){
  if(!s)return null;
  // Hoje é a data local. Compare as duas datas à meia-noite UTC para ignorar mudanças de fuso.
  return (Date.parse(s+"T00:00:00Z")-Date.parse(base+"T00:00:00Z"))/86400000
}
function showMessage(el,msg,type=""){el.textContent=msg;el.className="form-message "+type}
function toast(message,type="success"){
  const stack=$("#toastStack");if(!stack)return;
  const item=document.createElement("div");item.className=`toast ${type}`;item.innerHTML=`<span>${type==="error"?"!":"✓"}</span><div>${esc(message)}</div>`;stack.appendChild(item);
  requestAnimationFrame(()=>item.classList.add("show"));setTimeout(()=>{item.classList.remove("show");setTimeout(()=>item.remove(),250)},3000)
}
function currentPreferences(){const m=user?.user_metadata||{};return {display_name:m.display_name||user?.email?.split("@")[0]||"Usuário",week_start:m.week_start||"sunday",theme:m.theme||localStorage.getItem("frontier_theme")||"dark",default_page:m.default_page||"dashboard"}}
const THEME_COPY_DEFAULT={
  ".brand small":"Build your own path",
  "#habits .page-head .section-kicker":"RHYTHM",
  "#projects .page-head .section-kicker":"TRAILS",
  "#studies .page-head .section-kicker":"STUDY CAMP",
  "#vehicles .page-head .section-kicker":"GARAGE",
  "#books .page-head .section-kicker":"LIBRARY",
  "#calendar .page-head .section-kicker":"TRAIL CALENDAR",
  "#notes .page-head .section-kicker":"FIELD NOTES",
  "#pets .page-head .section-kicker":"RANCH",
  "#pets .stats-grid .stat-card:first-child small":"no seu rancho",
  "#settings .page-head .section-kicker":"BASE SETTINGS",
  "#alerts .page-head .section-kicker":"WATCHTOWER",
  "#projectModal .section-kicker":"NEW TRAIL",
  "#projectDetailModal .section-kicker":"PROJECT CAMP",
  "#projectEditModal .section-kicker":"EDIT TRAIL",
  "#calendarModal .section-kicker":"NEW DATE",
  "#studyModal .section-kicker":"STUDY LOG",
  "#vehicleModal .section-kicker":"NEW RIDE",
  "#vehicleDetailModal .section-kicker":"GARAGE FILE",
  "#petModal .section-kicker":"NEW RANCH MEMBER",
  "#petDetailModal .section-kicker":"RANCH FILE",
  "#bookModal .section-kicker":"NEW BOOK",
  "#bookDetailModal .section-kicker":"READING FILE",
  "#habitModal .section-kicker":"NEW RHYTHM",
  "#monthlyReviewModal .section-kicker":"MONTHLY REVIEW"
};
const THEME_COPY_KUROMI={
  ".brand small":"Cute chaos. Your path.",
  "#habits .page-head .section-kicker":"MISCHIEF ROUTINE",
  "#projects .page-head .section-kicker":"DARK PLANS",
  "#studies .page-head .section-kicker":"STUDY DEN",
  "#vehicles .page-head .section-kicker":"MIDNIGHT GARAGE",
  "#books .page-head .section-kicker":"MIDNIGHT LIBRARY",
  "#calendar .page-head .section-kicker":"MISCHIEF CALENDAR",
  "#notes .page-head .section-kicker":"SECRET NOTES",
  "#pets .page-head .section-kicker":"PET HIDEOUT",
  "#pets .stats-grid .stat-card:first-child small":"no seu pet hideout",
  "#settings .page-head .section-kicker":"STYLE LAB",
  "#alerts .page-head .section-kicker":"MISCHIEF CENTER",
  "#projectModal .section-kicker":"NEW DARK PLAN",
  "#projectDetailModal .section-kicker":"DARK PROJECT",
  "#projectEditModal .section-kicker":"EDIT DARK PLAN",
  "#calendarModal .section-kicker":"NEW MISCHIEF DATE",
  "#studyModal .section-kicker":"STUDY DIARY",
  "#vehicleModal .section-kicker":"NEW MIDNIGHT RIDE",
  "#vehicleDetailModal .section-kicker":"MIDNIGHT GARAGE",
  "#petModal .section-kicker":"NEW PET",
  "#petDetailModal .section-kicker":"PET PROFILE",
  "#bookModal .section-kicker":"MIDNIGHT BOOK",
  "#bookDetailModal .section-kicker":"READING DIARY",
  "#habitModal .section-kicker":"NEW MISCHIEF ROUTINE",
  "#monthlyReviewModal .section-kicker":"MONTHLY MOOD"
};
const THEME_COPY_BARBIE={
  ".brand small":"Dream it. Live it.",
  "#habits .page-head .section-kicker":"GLOW ROUTINE",
  "#projects .page-head .section-kicker":"DREAM PLANS",
  "#studies .page-head .section-kicker":"STUDY STUDIO",
  "#vehicles .page-head .section-kicker":"DREAM GARAGE",
  "#books .page-head .section-kicker":"BOOK CLUB",
  "#calendar .page-head .section-kicker":"DREAM CALENDAR",
  "#notes .page-head .section-kicker":"PINK NOTES",
  "#pets .page-head .section-kicker":"PET CLUB",
  "#pets .stats-grid .stat-card:first-child small":"no seu pet club",
  "#settings .page-head .section-kicker":"STYLE STUDIO",
  "#alerts .page-head .section-kicker":"SPARKLE CENTER",
  "#projectModal .section-kicker":"NEW DREAM PLAN",
  "#projectDetailModal .section-kicker":"DREAM PROJECT",
  "#projectEditModal .section-kicker":"EDIT DREAM PLAN",
  "#calendarModal .section-kicker":"NEW DATE",
  "#studyModal .section-kicker":"STUDY DIARY",
  "#vehicleModal .section-kicker":"DREAM RIDE",
  "#vehicleDetailModal .section-kicker":"DREAM GARAGE",
  "#petModal .section-kicker":"NEW PET",
  "#petDetailModal .section-kicker":"PET PROFILE",
  "#bookModal .section-kicker":"BOOK CLUB",
  "#bookDetailModal .section-kicker":"READING DIARY",
  "#habitModal .section-kicker":"NEW ROUTINE",
  "#monthlyReviewModal .section-kicker":"MONTHLY GLOW"
};
function applyThemeCopy(theme="dark"){
  let copy=THEME_COPY_DEFAULT;
  if(theme==="barbie")copy={...THEME_COPY_DEFAULT,...THEME_COPY_BARBIE};
  if(theme==="kuromi")copy={...THEME_COPY_DEFAULT,...THEME_COPY_KUROMI};
  Object.entries(copy).forEach(([selector,value])=>{const el=document.querySelector(selector);if(el)el.textContent=value});
}
function applyTheme(theme="dark"){
  document.body.classList.remove("theme-light","theme-kuromi","theme-barbie");
  if(theme==="light")document.body.classList.add("theme-light");
  if(theme==="kuromi")document.body.classList.add("theme-kuromi");
  if(theme==="barbie")document.body.classList.add("theme-barbie");
  localStorage.setItem("frontier_theme",theme);
  applyThemeCopy(theme);
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta){meta.setAttribute("content",theme==="light"?"#f3e7d5":theme==="kuromi"?"#211225":theme==="barbie"?"#f45bb4":"#2b1b14")}
  if(user){requestAnimationFrame(()=>{renderDashboard();if($("#finance")?.classList.contains("active"))renderFinance()})}
}
function applyPreferences(){appPrefs=currentPreferences();applyTheme(appPrefs.theme);const name=appPrefs.display_name||"Usuário";if($("#sideUserName"))$("#sideUserName").textContent=name;if($("#sideUserEmail"))$("#sideUserEmail").textContent=user?.email||"";if($("#userAvatar"))$("#userAvatar").textContent=name.charAt(0).toUpperCase()}
function isStandalone(){return window.matchMedia?.("(display-mode: standalone)").matches||window.navigator.standalone===true}
function updatePwaUi(){const title=$("#pwaStatusTitle"),text=$("#pwaStatusText"),btn=$("#installPwaBtn");if(!title||!text||!btn)return;if(isStandalone()){title.textContent="Frontier instalado";text.textContent="Você está usando o Frontier como aplicativo.";btn.textContent="Aplicativo instalado";btn.disabled=true;return}title.textContent="Instalar Frontier";text.textContent=deferredInstallPrompt?"Instalação disponível neste dispositivo.":"Você pode instalar o Frontier pelo navegador e abrir como um aplicativo.";btn.textContent="Instalar Frontier";btn.disabled=false}
async function installPwa(){if(isStandalone()){toast("O Frontier já está instalado.");return}if(deferredInstallPrompt){deferredInstallPrompt.prompt();const choice=await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;updatePwaUi();if(choice?.outcome==="accepted")toast("Frontier instalado com sucesso.");return}toast("No menu do navegador, escolha ‘Instalar aplicativo’ ou ‘Adicionar à tela inicial’.","info")}
function isStateEmpty(){return !state.accounts.some(a=>Number(a.initial))&&!state.projects.length&&!state.finance.length&&!state.notes.length&&!state.pets.length&&!state.calendar.length&&!state.vehicles.length&&!state.studySessions.length&&!state.books.length&&!state.habits.length&&!state.debts.length}

async function persist(kind,entity){await Backend.upsertEntity(user,tableMap[kind],entity);await Backend.saveState(user,state)}
async function removePersist(kind,id){await Backend.deleteEntity(user,tableMap[kind],id);await Backend.saveState(user,state)}
async function persistLocalOnly(){await Backend.saveState(user,state)}

async function boot(){
  applyTheme(localStorage.getItem("frontier_theme")||"dark");
  if("serviceWorker" in navigator && (location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1")){navigator.serviceWorker.register("./service-worker.js").catch(err=>console.warn("Service Worker:",err))}
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstallPrompt=e;updatePwaUi()});
  window.addEventListener("appinstalled",()=>{deferredInstallPrompt=null;updatePwaUi()});
  Backend.onAuthStateChange(async(event,authUser)=>{
    if(event==="PASSWORD_RECOVERY"){
      const newPassword=prompt("Digite sua nova senha (mínimo 6 caracteres):");
      if(newPassword&&newPassword.length>=6){
        try{await Backend.updatePassword(newPassword);alert("Senha atualizada com sucesso.")}catch(err){alert(err.message||"Não foi possível atualizar a senha.")}
      }
    }
  });
  $("#backendModeLabel").textContent=Backend.mode==="supabase"
    ?"Modo Supabase ativo: autenticação e dados serão salvos no projeto configurado."
    :"Modo demonstração local: funciona agora no navegador. Configure o Supabase depois para sincronizar entre dispositivos.";
  bindStaticEvents();
  user=await Backend.getCurrentUser();
  if(user){await enterApp()}
}
function bindStaticEvents(){
  $$(".auth-tabs button").forEach(b=>b.onclick=()=>switchAuthTab(b.dataset.authTab));
  $("#loginForm").addEventListener("submit",onLogin);
  $("#registerForm").addEventListener("submit",onRegister);
  $("#forgotPasswordBtn").onclick=onForgotPassword;
  $("#logoutBtn").onclick=onLogout;
  $$(".nav button").forEach(b=>b.onclick=()=>openPage(b.dataset.page));
  $$(`[data-mobile-page]`).forEach(b=>b.onclick=()=>openPage(b.dataset.mobilePage));
  bindDashboard();
  $$("[data-page-link]").forEach(b=>b.onclick=e=>{e.preventDefault();openPage(b.dataset.pageLink)});
  bindDialogs();
  bindHeader();
  $$(".auth-tabs button,#financeSectionTabs button,#projectCategoryTabs button").forEach(b=>setActive(b,b.classList.contains("active")));
  document.addEventListener("focusin",e=>{if(e.target?.matches?.("[data-currency]")){e.target.select?.()}});
  document.addEventListener("focusout",e=>{if(e.target?.matches?.("[data-currency]"))formatCurrencyField(e.target)});
  $("#projectSearch").addEventListener("input",renderProjects);
  $("#projectStatusFilter").addEventListener("change",renderProjects);
  $("#projectHealthFilter").addEventListener("change",renderProjects);
  $$("#projectCategoryTabs button").forEach(b=>b.onclick=()=>{$$("#projectCategoryTabs button").forEach(x=>setActive(x,x===b));projectFilter=b.dataset.filter;renderProjects()});
  bindFinancePanel();
  $$("#financeSectionTabs [data-finance-section]").forEach(b=>b.onclick=()=>openFinanceSection(b.dataset.financeSection));
  $("#debtForm")?.addEventListener("submit",saveDebt);
  $("#debtPaymentForm")?.addEventListener("submit",saveDebtPayment);
  $("#debtHistoryBody")?.addEventListener("click",handleDebtHistoryAction);
  document.addEventListener("click",e=>{const target=e.target instanceof Element?e.target:null;const btn=target?.closest("[data-open-debt]");if(!btn)return;e.preventDefault();openDebtModal()});
  $("#fType").addEventListener("change",()=>updateFinanceFormUi());
  $("#fCategory").addEventListener("change",onFinanceCategoryChange);
  $("#fSourceType").addEventListener("change",()=>{fillFinanceSourceSelect();updateFinanceFormUi()});
  $("#fSourceId").addEventListener("change",()=>{if($("#fType").value==="reserve")updateFinanceDynamicHint()});
  $("#fNature").addEventListener("change",updateFinanceRecurrenceUi);
  $("#fUseReserveTarget").addEventListener("change",onReserveUseChange);
  $("#financeForm").addEventListener("submit",saveFinanceEntry);
  $("#accountForm").addEventListener("submit",saveAccount);
  $("#calendarForm").addEventListener("submit",saveCalendarEvent);
  $("#calendarPrev").onclick=()=>{calendarCursor=new Date(calendarCursor.getFullYear(),calendarCursor.getMonth()-1,1);selectedCalendarDate=dateKeyLocal(calendarCursor);renderCalendar()};
  $("#calendarNext").onclick=()=>{calendarCursor=new Date(calendarCursor.getFullYear(),calendarCursor.getMonth()+1,1);selectedCalendarDate=dateKeyLocal(calendarCursor);renderCalendar()};
  $("#folderForm").addEventListener("submit",saveNoteFolder);
  $("#noteSearch").addEventListener("input",renderNotes);
  $("#noteFolderFilter").addEventListener("change",renderNotes);
  $("#noteTitle").addEventListener("input",queueNoteSave);
  $("#noteTags").addEventListener("input",queueNoteSave);
  $("#noteFolder").addEventListener("change",queueNoteSave);
  $("#noteColor").addEventListener("input",queueNoteSave);
  $("#noteContent").addEventListener("input",queueNoteSave);
  $("#notePinBtn").onclick=toggleNotePin;
  $("#noteDeleteBtn").onclick=deleteActiveNote;
  $$(".rich-toolbar [data-cmd]").forEach(b=>b.onclick=()=>{document.execCommand(b.dataset.cmd,false,b.dataset.value||null);$("#noteContent").focus();queueNoteSave()});
  $$(".rich-toolbar [data-symbol]").forEach(b=>b.onclick=()=>{document.execCommand("insertText",false,b.dataset.symbol+" ");$("#noteContent").focus();queueNoteSave()});
  $("#petForm").addEventListener("submit",savePet);
  $("#studyForm").addEventListener("submit",saveStudySession);
  $("#vehicleForm").addEventListener("submit",saveVehicle);
  $("#bookForm").addEventListener("submit",saveBook);
  $("#habitForm").addEventListener("submit",saveHabit);
  $("#notificationFilter").addEventListener("change",renderAlerts);
  $("#markAllNotificationsBtn").onclick=markAllNotificationsRead;
  $("#reviewMonthInput").addEventListener("change",renderMonthlyReviewModal);
  $("#enablePushBtn").onclick=togglePushNotifications;
  $("#bookSearch").addEventListener("input",renderBooks);
  $("#bookStatusFilter").addEventListener("change",renderBooks);
  $("#projectEditForm").addEventListener("submit",saveProjectEdit);
  $("#settingsForm").addEventListener("submit",saveSettings);
  $("#installPwaBtn").addEventListener("click",installPwa);

  $("#projectBackBtn").onclick=wizardBack;
  $("#projectNextBtn").onclick=wizardNext;
}
function switchAuthTab(tab){$$(".auth-tabs button").forEach(b=>setActive(b,b.dataset.authTab===tab));$$(".auth-form").forEach(f=>f.classList.toggle("active",f.id===(tab==="login"?"loginForm":"registerForm")))}
async function onLogin(e){e.preventDefault();showMessage($("#loginMessage"),"Entrando...");try{const data=await Backend.login({email:$("#loginEmail").value,password:$("#loginPassword").value});user=data.user;await enterApp()}catch(err){showMessage($("#loginMessage"),err.message||"Não foi possível entrar.","error")}}
async function onRegister(e){e.preventDefault();const p=$("#registerPassword").value,p2=$("#registerPassword2").value;if(p!==p2){showMessage($("#registerMessage"),"As senhas não coincidem.","error");return}showMessage($("#registerMessage"),"Criando conta...");try{const data=await Backend.register({name:$("#registerName").value.trim(),email:$("#registerEmail").value,password:p});if(data.needsConfirmation){showMessage($("#registerMessage"),"Conta criada. Verifique seu e-mail para confirmar o cadastro.","success");return}user=data.user;await enterApp()}catch(err){showMessage($("#registerMessage"),err.message||"Não foi possível criar a conta.","error")}}
async function onForgotPassword(){const email=$("#loginEmail").value.trim();if(!email){showMessage($("#loginMessage"),"Informe seu e-mail primeiro.","error");return}try{await Backend.resetPassword(email);showMessage($("#loginMessage"),"Se a conta existir, o link de recuperação foi enviado.","success")}catch(err){showMessage($("#loginMessage"),err.message,"error")}}
async function onLogout(){try{const sub=await currentPushSubscription();if(sub){await Backend.removePushSubscription(user,sub.endpoint);await sub.unsubscribe()}}catch{}await Backend.logout();location.reload()}
async function enterApp(){
  if(Backend.mode==="local"){
    $("#loginPassword").value="";
    $("#registerPassword").value="";
    $("#registerPassword2").value="";
  }
  state=await Backend.loadState(user);normalizeState();
  $("#authScreen").classList.add("hidden");$("#appShell").classList.remove("hidden");
  applyPreferences();
  $("#currentDateLabel").textContent=new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"long"});
  fillStaticOptions();renderAll();renderSettings();openPage(appPrefs.default_page||"dashboard",false);updatePwaUi();
}
function normalizeState(){
  const blank=Backend.blankState();state={...blank,...state};
  Object.keys(blank).forEach(k=>{if(!Array.isArray(state[k]))state[k]=[]});
  // Um pagamento pode ter sido salvo mesmo quando a atualização da dívida falhou.
  state.debts.forEach(d=>{
    ensureDebtBaseline(d);
    const expected=Math.max(0,Math.round(d.registeredBalance*100)-Math.round(debtPaymentAmount(d.id)*100));
    if(Math.round(d.balance*100)!==expected)recomputeDebtFromFinance(d)
  });
}
function setActive(button,active){
  button.classList.toggle("active",active);
  button.setAttribute("aria-pressed",String(active))
}
function openPage(id,moveFocus=true){
  const page=document.getElementById(id);
  if(!page?.classList.contains("page"))return;
  $$(".page").forEach(p=>p.classList.toggle("active",p===page));
  $$(".nav [data-page],[data-mobile-page]").forEach(button=>{
    const active=(button.dataset.page||button.dataset.mobilePage)===id;
    button.classList.toggle("active",active);
    if(active)button.setAttribute("aria-current","page");
    else button.removeAttribute("aria-current")
  });
  closeSearch();
  const render={finance:renderFinance,calendar:renderCalendar,notes:renderNotes,pets:renderPets,studies:renderStudies,vehicles:renderVehicles,books:renderBooks,habits:renderHabits,alerts:renderAlerts,settings:renderSettings};
  render[id]?.();
  const title=page.querySelector("h1");
  title.tabIndex=-1;
  if(moveFocus)title.focus({preventScroll:true})
  window.scrollTo({top:0})
}

// O diálogo nativo mantém a página de fundo inativa, inclusive ao abrir uma segunda janela.
const modalStack=[];
function openModal(id){
  const dialog=document.getElementById(id);
  if(dialog.open)return;
  if(document.activeElement.closest("#quickAddMenu"))$("#quickAddBtn").focus();
  if(document.activeElement.closest("#globalSearchResults"))$("#globalSearch").focus();
  closeSearch();
  dialog.classList.remove("hidden");
  const first=dialog.querySelector("form :is(input,select,textarea):not([type=hidden],:disabled,.hidden *),.type-card,#reviewMonthInput");
  const target=first||dialog.querySelector(".close-btn");
  target.autofocus=true;
  modalStack.push(dialog);
  dialog.append($("#toastStack"));
  dialog.querySelector(".modal-card").scrollTop=0;
  dialog.showModal();
  target.autofocus=false
}
function closeModal(id){
  const dialog=document.getElementById(id);
  if(!dialog?.open)return;
  modalStack.splice(modalStack.indexOf(dialog),1);
  delete dialog.dataset.dirty;
  dialog.querySelectorAll("[data-unsaved]").forEach(el=>delete el.dataset.unsaved);
  dialog.close();
  dialog.classList.add("hidden");
  (modalStack.at(-1)||document.body).append($("#toastStack"));
  // Ao salvar, a lista pode reconstruir o botão que abriu a janela.
  queueMicrotask(()=>{
    if(document.activeElement===document.body){
      (modalStack.at(-1)?.querySelector(".close-btn")||$(".page.active h1")||$("#main")).focus({preventScroll:true})
    }
  })
}
function requestClose(dialog){
  if(dialog.inert)return;
  const changed=dialog.dataset.dirty||dialog.querySelector("[data-unsaved]");
  if(changed&&!confirm("Descartar as alterações não salvas?"))return;
  closeModal(dialog.id)
}
function bindDialogs(){
  $$("dialog.modal").forEach(dialog=>{
    dialog.addEventListener("cancel",event=>{
      event.preventDefault();
      requestClose(dialog)
    });
    dialog.addEventListener("input",event=>{
      if(event.target.closest("form,#projectWizardBody"))dialog.dataset.dirty="true";
      else if(event.target.closest(".mini-form,.vehicle-entry-form"))event.target.dataset.unsaved="true"
    });
    dialog.addEventListener("keydown",event=>{
      if(event.key!=="Tab"||event.defaultPrevented)return;
      const stops=[...dialog.querySelectorAll("button,input,select,textarea,a[href],[tabindex]")].filter(el=>
        el.tabIndex>=0&&!el.matches(":disabled")&&el.getClientRects().length&&getComputedStyle(el).visibility==="visible"
      );
      if(event.target===(event.shiftKey?stops[0]:stops.at(-1))){
        event.preventDefault();
        (event.shiftKey?stops.at(-1):stops[0]).focus()
      }
    })
  });
  $$("[data-close]").forEach(b=>b.onclick=()=>requestClose(b.closest("dialog")))
}

function closeQuickMenu(){
  $("#quickAddMenu").classList.add("hidden");
  $("#quickAddBtn").setAttribute("aria-expanded","false")
}
function closeSearch(){
  $("#globalSearchResults").classList.add("hidden");
  $("#searchStatus").textContent=""
}
function bindHeader(){
  const trigger=$("#quickAddBtn"),menu=$("#quickAddMenu"),search=$("#globalSearch"),results=$("#globalSearchResults");
  trigger.onclick=()=>{
    if(!menu.classList.contains("hidden"))return closeQuickMenu();
    closeSearch();
    menu.classList.remove("hidden");
    trigger.setAttribute("aria-expanded","true");
    menu.querySelector("button").focus()
  };
  search.addEventListener("input",renderGlobalSearch);
  function dismissOutside(event){
    if(!menu.classList.contains("hidden")&&!event.target.closest("#quickAddBtn,#quickAddMenu"))closeQuickMenu();
    if(!results.classList.contains("hidden")&&!event.target.closest("#globalSearch,#globalSearchResults"))closeSearch()
  }
  document.addEventListener("focusin",dismissOutside);
  document.addEventListener("click",dismissOutside);
  document.addEventListener("keydown",event=>{
    if(event.defaultPrevented||event.isComposing||modalStack.length)return;
    const quick=menu.contains(event.target);
    if(!quick&&!results.contains(event.target)&&event.target!==search)return;
    const panel=quick?menu:results,origin=quick?trigger:search;
    if(panel.classList.contains("hidden"))return;
    const buttons=[...panel.querySelectorAll("button")],index=buttons.indexOf(event.target);
    if(event.key==="Escape"){
      event.preventDefault();
      if(quick)closeQuickMenu();else closeSearch();
      origin.focus()
    }else if(buttons.length&&["ArrowDown","ArrowUp"].includes(event.key)){
      event.preventDefault();
      const next=event.key==="ArrowDown"?index+1:index-1;
      if(!quick&&next<0)origin.focus();
      else buttons[(next+buttons.length)%buttons.length].focus()
    }else if(quick&&event.key==="Tab"&&(event.shiftKey?index===0:index===buttons.length-1)){
      if(event.shiftKey)event.preventDefault();
      closeQuickMenu();
      trigger.focus()
    }
  })
}
function fillStaticOptions(){
  $("#finCategory").innerHTML='<option value="">Todas as categorias</option>'+categories.map(x=>`<option>${esc(x)}</option>`).join("");
  updateFinanceCategoryOptions();
}
function renderAll(){fillAccountSelects();renderDashboard();renderProjects();renderStudies();renderVehicles();renderBooks();renderFinance();renderCalendar();renderNotes();renderPets();renderHabits();renderAlerts();updatePushUi()}
function renderGlobalSearch(){
  const q=$("#globalSearch").value.trim().toLowerCase(),box=$("#globalSearchResults");if(q.length<2){closeSearch();return}
  const results=[];
  state.projects.filter(x=>`${x.name} ${x.why||""}`.toLowerCase().includes(q)).slice(0,5).forEach(x=>results.push({kind:"Projeto",title:x.name,sub:x.category,action:`Frontier.openProjectDetail('${x.id}')`}));
  state.notes.filter(x=>`${x.title} ${stripHtml(x.content)}`.toLowerCase().includes(q)).slice(0,5).forEach(x=>results.push({kind:"Nota",title:x.title||"Sem título",sub:(x.tags||[]).join(", "),action:`Frontier.openNoteFromSearch('${x.id}')`}));
  state.finance.filter(x=>`${x.description} ${x.category}`.toLowerCase().includes(q)).slice(0,5).forEach(x=>results.push({kind:"Finanças",title:x.description,sub:`${x.category} • ${money(x.amount)}`,action:`Frontier.goFinanceEntry('${x.id}')`}));
  state.pets.filter(x=>`${x.name} ${x.species} ${x.breed||""}`.toLowerCase().includes(q)).slice(0,5).forEach(x=>results.push({kind:"Animal",title:x.name,sub:`${x.species}${x.breed?" • "+x.breed:""}`,action:`Frontier.openPetDetail('${x.id}')`}));
  state.vehicles.filter(x=>`${x.name} ${x.brand||""} ${x.model||""} ${x.plate||""}`.toLowerCase().includes(q)).slice(0,4).forEach(x=>results.push({kind:"Veículo",title:x.name,sub:`${x.brand||""} ${x.model||""}`.trim(),action:`Frontier.openVehicleDetail('${x.id}')`}));
  state.studySessions.filter(x=>`${x.subject} ${x.note||""}`.toLowerCase().includes(q)).slice(0,4).forEach(x=>results.push({kind:"Estudo",title:x.subject,sub:`${x.minutes} min`,action:`Frontier.goStudies()`}));
  state.books.filter(x=>`${x.title} ${x.author||""} ${x.category||""}`.toLowerCase().includes(q)).slice(0,5).forEach(x=>results.push({kind:"Livro",title:x.title,sub:`${x.author||"Autor não informado"} • ${x.status}`,action:`Frontier.openBookDetail('${x.id}')`}));
  state.habits.filter(x=>`${x.name} ${x.note||""}`.toLowerCase().includes(q)).slice(0,5).forEach(x=>results.push({kind:"Hábito",title:x.name,sub:`Sequência: ${habitStreak(x)} dia(s)`,action:`Frontier.openPagePublic('habits')`}));
  state.debts.filter(x=>`${x.creditor||""} ${x.name||""} ${x.note||""}`.toLowerCase().includes(q)).slice(0,5).forEach(x=>results.push({kind:"Dívida",title:x.name||x.creditor,sub:`${x.creditor||""} • ${money(x.balance)}`,action:`Frontier.goDebt('${x.id}')`}));
  getCalendarEvents().filter(x=>`${x.title} ${x.type||""}`.toLowerCase().includes(q)).slice(0,4).forEach(x=>results.push({kind:"Agenda",title:x.title,sub:`${dateBR(x.date)} • ${x.type||""}`,action:`Frontier.goCalendar()` }));
  box.innerHTML=results.length?results.slice(0,12).map(r=>`<button class="search-result" onclick="${r.action}"><b>${esc(r.title)}</b><small>${r.kind} • ${esc(r.sub||"")}</small></button>`).join(""):'<div class="search-result"><small>Nada encontrado.</small></div>';box.classList.remove("hidden");
  const count=box.querySelectorAll("button").length;
  $("#searchStatus").textContent=count?(count===1?"Um resultado.":count+" resultados.")+" Use a seta para baixo para navegar.":"Nada encontrado."
}

/* DASHBOARD */
function overviewIcon(name){
  return `<svg class="overview-icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function bindBalance(button,amounts,placeholder){
  const toggle=$(button);
  toggle.onclick=()=>{
    const hidden=$(amounts).classList.toggle("concealed");
    $(placeholder).classList.toggle("hidden",!hidden);
    toggle.title=hidden?"Mostrar saldo":"Ocultar saldo";
    toggle.setAttribute("aria-label",toggle.title);
    toggle.innerHTML=overviewIcon(hidden?"hidden":"eye")
  };
}
function renderBalanceAmount(selector,amount){
  $(selector).innerHTML=brlFormatter.formatToParts(amount).map(part=>
    part.type==="currency"?`<span>${esc(part.value)}</span>`:esc(part.value)
  ).join("");
}
function renderBalance(available,total,reserved){
  renderBalanceAmount(available,availableBalanceTotal());
  $(total).textContent=money(physicalBalanceTotal());
  $(reserved).textContent=money(reservedTotal());
}
function bindDashboard(){
  bindBalance("#toggleBalance","#overviewAmounts","#balanceHidden");
  $("#dashboardContent").addEventListener("click",async event=>{
    const button=event.target.closest("[data-overview]");
    if(!button)return;
    const {overview,id}=button.dataset;
    if(overview==="project")openProjectDetail(id);
    if(overview==="debt")goDebt(id);
    if(overview==="reading")openPage("books");
    if(overview==="calendar"){selectCalendarDay(id);goCalendar()}
    if(overview==="habit"){
      const list=button.parentElement,index=[...list.children].indexOf(button);
      await toggleHabitToday(id);
      // A marcação reconstrói as duas listas. Devolva o foco ao controle mais próximo.
      if(document.activeElement===document.body){
        const next=list.children[index]||list.lastElementChild;
        (next?.matches("button")?next:$("#dashboardHabits button")||$("#dashboard h1")).focus()
      }
    }
  })
}

function renderDashboard(){
  const empty=isStateEmpty();
  $("#dashboardEmpty").classList.toggle("hidden",!empty);
  $("#dashboardContent").classList.toggle("hidden",empty);
  if(empty)return;

  const events=getCalendarEvents(),alerts=getAlerts();
  renderBalance("#dashAvailable","#dashBalance","#dashReserved");
  renderTodayDashboard(events);
  renderDashboardHabits();
  renderDashboardReview();
  renderDashboardProjects();
  renderMoneyCharts(state.finance,$("#dashExpenseChart"),$("#dashCashChart"),true);

  const upcoming=events.filter(e=>{const days=daysUntil(e.date);return days>0&&days<=30}).slice(0,5);
  $("#dashboardCalendar").innerHTML=upcoming.map(e=>{
    const date=localDate(e.date).toLocaleDateString("pt-BR",{day:"numeric",month:"long"});
    const sub=[date,e.time,e.source==="finance"?"Previsão":e.type,eventAmount(e)].filter(Boolean).join(" · ");
    return overviewRow({icon:eventIcon(e),title:e.title,sub,action:"calendar",id:e.date})
  }).join("")||overviewEmpty("Nada agendado para os próximos 30 dias.");

  const actions=[];
  state.projects.forEach(p=>(p.tasks||[]).filter(t=>!t.done).slice(0,2).forEach(t=>actions.push({title:t.text,sub:p.name})));
  // Compromissos e vencimentos já aparecem em Hoje e Em breve. Mantenha os atrasados e as revisões.
  alerts.filter(a=>a.date<today()||a.domain==="review").slice(0,5).forEach(a=>actions.push({title:a.title,sub:a.subtitle}));
  $("#dashboardNextActions").innerHTML=actions.slice(0,7).map(x=>overviewSummary(x.title,x.sub)).join("")||overviewEmpty("Nenhuma pendência importante.");

  $("#dashPetCount").textContent=state.pets.length;
  const care=alerts.filter(a=>a.domain==="pet").length;
  $("#dashPetSub").textContent=care?care+(care===1?" cuidado próximo":" cuidados próximos"):"";
  $("#dashboardPets").innerHTML=state.pets.slice(0,4).map(p=>{
    const exp=financeTotals(state.finance.filter(f=>f.sourceType==="pet"&&f.sourceId===p.id)).expense;
    return overviewSummary(p.name,`${p.species} · Gastos de ${money(exp)}`)
  }).join("")||overviewEmpty("Nenhum animal cadastrado.");

  const weekMinutes=state.studySessions.filter(x=>{const d=localDate(x.date);return d&&((new Date()-d)/86400000)<=7&&d<=new Date()}).reduce((a,x)=>a+Number(x.minutes||0),0);
  const sessions=state.studySessions.length;
  $("#dashboardStudies").innerHTML=sessions?overviewSummary(`${(weekMinutes/60).toLocaleString("pt-BR",{maximumFractionDigits:1})} h nos últimos 7 dias`,sessions+(sessions===1?" sessão registrada":" sessões registradas")):overviewEmpty("Nenhuma sessão de estudo.");
  $("#dashboardVehicles").innerHTML=state.vehicles.slice(0,4).map(v=>{
    const exp=financeTotals(state.finance.filter(f=>f.sourceType==="vehicle"&&f.sourceId===v.id&&isCurrentMonth(f.date))).expense;
    return overviewSummary(v.name,`${Number(v.odometer||0).toLocaleString("pt-BR")} km · ${money(exp)} no mês`)
  }).join("")||overviewEmpty("Nenhum veículo cadastrado.");
  const reading=state.books.filter(b=>b.status==="Lendo");
  $("#dashboardBooks").innerHTML=reading.slice(0,4).map(b=>overviewSummary(b.title,`${bookProgress(b)}% · ${b.currentPage||0}/${b.totalPages||"?"} páginas`)).join("")||
    (state.books.length?overviewSummary("Nenhum livro em leitura","Livros na biblioteca: "+state.books.length):overviewEmpty("Nenhum livro cadastrado."));
  const recent=[...state.notes].sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt)).slice(0,4);
  $("#dashboardNotes").innerHTML=recent.map(n=>overviewSummary((n.pinned?"Fixada · ":"")+(n.title||"Sem título"),stripHtml(n.content).slice(0,65)||"Nota vazia")).join("")||overviewEmpty("Nenhuma nota ainda.")
}

function overviewEmpty(text){return `<p class="overview-empty">${esc(text)}</p>`}
function overviewSummary(title,sub){return `<div class="overview-summary"><b>${esc(title)}</b><small>${esc(sub)}</small></div>`}
function overviewBar(percent){
  return `<span class="overview-track" aria-hidden="true"><span style="width:${Math.max(0,Math.min(100,percent))}%"></span></span>`
}

function renderDashboardProjects(){
  const active=state.projects.filter(p=>p.status!=="Concluído");
  const completed=state.projects.filter(p=>p.status==="Concluído");
  const count=state.projects.length;
  $("#dashProjectCount").textContent=active.length;
  $("#dashProgress").textContent=(count?Math.round(state.projects.reduce((s,p)=>s+projectProgress(p),0)/count):0)+"%";
  $("#dashProjectChart").innerHTML=[...active,...completed].slice(0,8).map(p=>{
    const percent=projectProgress(p);
    const next=p.status!=="Concluído"&&(p.tasks||[]).find(t=>!t.done);
    const detail=next?"Próxima tarefa · "+next.text:p.status||p.category;
    return `<button class="overview-project" data-overview="project" data-id="${esc(p.id)}" aria-haspopup="dialog">
      <span class="overview-pair"><b>${esc(p.name)}</b><b>${percent}%</b></span>
      ${overviewBar(percent)}<small>${esc(detail)}</small></button>`
  }).join("")||overviewEmpty("Crie um projeto para acompanhar o progresso.")
}

// A Visão Geral limita as categorias ao mês atual. Em Finanças, vale o filtro do extrato.
function renderMoneyCharts(entries,expenses,flow,currentMonthOnly){
  const categories=new Map(),months=new Map();
  let total=0;
  for(const f of entries){
    if(!isFinanceRealized(f)||!["income","expense"].includes(f.type))continue;
    const amount=Number(f.amount||0),month=monthKey(f.date);
    if(month){
      if(!months.has(month))months.set(month,{income:0,expense:0});
      months.get(month)[f.type]+=amount
    }
    if(f.type==="expense"&&(!currentMonthOnly||isCurrentMonth(f.date))){
      const label=f.category||"Sem categoria";
      categories.set(label,(categories.get(label)||0)+amount);
      total+=amount
    }
  }
  const sorted=[...categories].sort((a,b)=>b[1]-a[1]);
  expenses.innerHTML=sorted.map(([category,value])=>{
    const percent=total?value/total*100:0;
    return `<div class="overview-summary"><div class="overview-pair"><span>${esc(category)} · ${Math.round(percent)}%</span><b>${money(value)}</b></div>${overviewBar(percent)}</div>`
  }).join("")+(sorted.length?`<p class="overview-average">Total de gastos <b>${money(total)}</b></p>`:overviewEmpty(currentMonthOnly?"Sem gastos no mês.":"Sem gastos no período."));
  const keys=[...months.keys()].sort().slice(-6);
  const max=Math.max(1,...keys.flatMap(key=>Object.values(months.get(key))));
  flow.innerHTML=keys.map(key=>{
    const {income,expense}=months.get(key);
    return `<div class="overview-summary"><b>${esc(monthLabel(key))}</b>
      <div class="overview-pair">Entradas <b>${money(income)}</b></div>${overviewBar(income/max*100)}
      <div class="overview-pair">Saídas <b>${money(expense)}</b></div>${overviewBar(expense/max*100)}</div>`
  }).join("")||overviewEmpty("Sem movimentações.")
}
function stackItem(icon,title,sub){return `<div class="stack-item"><div><b>${icon} ${esc(title)}</b><small>${esc(sub||"")}</small></div></div>`}

/* TODAY + HABITS + MONTHLY REVIEW */
function habitDueOn(h,date=today()){const d=localDate(date);return !!(h?.active!==false&&d&&(h.days||[0,1,2,3,4,5,6]).map(Number).includes(d.getDay()))}
function habitLogFor(habitId,date=today()){return state.habitLogs.find(x=>x.habitId===habitId&&x.date===date)}
function habitDone(habitId,date=today()){return !!habitLogFor(habitId,date)}
function habitStreak(h){
  let streak=0,d=localDate(today());
  for(let i=0;i<370;i++){
    const key=dateKeyLocal(d);
    if(habitDueOn(h,key)){if(habitDone(h.id,key))streak++;else if(key!==today()||habitDueOn(h,key))break}
    d.setDate(d.getDate()-1)
  }
  return streak
}
function habitMonthStats(month=today().slice(0,7)){
  const now=today(),[y,m]=month.split("-").map(Number),last=new Date(y,m,0).getDate();let due=0,done=0;
  state.habits.filter(h=>h.active!==false).forEach(h=>{for(let day=1;day<=last;day++){const key=`${month}-${String(day).padStart(2,"0")}`;if(key>now)continue;if(habitDueOn(h,key)){due++;if(habitDone(h.id,key))done++}}});
  return {due,done,rate:due?Math.round(done/due*100):0}
}
async function toggleHabitToday(id,date=today()){
  const h=state.habits.find(x=>x.id===id);if(!h||!habitDueOn(h,date))return;
  const existing=habitLogFor(id,date);
  if(existing){state.habitLogs=state.habitLogs.filter(x=>x.id!==existing.id);await removePersist("habitLogs",existing.id);toast(`${h.name}: marcação removida.`,"info")}
  else{const log={id:uid("hlog"),habitId:id,date,createdAt:new Date().toISOString()};state.habitLogs.unshift(log);await persist("habitLogs",log);toast(`${h.name} concluído hoje.`)}
  renderAll()
}
function eventAmount(e){
  if(e.source==="finance")return money(e.plannedAmount);
  if(e.source==="debt"){
    const d=e.debt;
    return money(Math.min(Number(d.installmentAmount||d.balance||0),Number(d.balance||0)))
  }
  return ""
}
function eventIcon(e){
  if(e.source==="debt")return "debt";
  if(e.type==="Financeiro")return "finance";
  if(e.source==="project")return "projects";
  return e.time?"clock":"calendar"
}
function overviewRow({icon,title,sub,action,id,todayItem=false,done=false}){
  const habit=action==="habit",classes=todayItem?"today-item"+(habit?" action":""):done?"done":"";
  return `<button class="overview-row ${classes}" data-overview="${action}" data-id="${esc(id)}"${action==="project"?' aria-haspopup="dialog"':""}${habit?` aria-pressed="${done}"`:""}>
    <span class="overview-mark">${overviewIcon(icon)}</span>
    <span class="overview-copy"><b>${esc(title)}</b><small>${esc(sub)}</small></span>
    ${habit?`<strong>${done?"Desfazer":"Marcar"}</strong>`:overviewIcon("next")}</button>`
}
function renderDashboardHabits(){
  const due=state.habits.filter(h=>habitDueOn(h));
  $("#dashboardHabits").innerHTML=due.slice(0,6).map(h=>{
    const done=habitDone(h.id),days=habitStreak(h);
    const sub=done?"Concluído hoje":days?days+(days===1?" dia seguido":" dias seguidos"):"Previsto para hoje";
    return overviewRow({action:"habit",id:h.id,icon:"habits",title:h.name,sub,done})
  }).join("")||overviewEmpty(state.habits.length?"Nenhum hábito previsto para hoje.":"Crie um hábito para acompanhar sua rotina.")
}
function renderTodayDashboard(events){
  const date=today(),items=[];
  // A Agenda já inclui os prazos e as parcelas. Use a origem para detalhar cada ocorrência.
  for(const e of events){
    if(e.date!==date)continue;
    const icon=eventIcon(e);
    if(e.source==="project"&&e.deadlineProject){
      const p=e.deadlineProject;
      if(p.status!=="Concluído")items.push({icon,title:e.title,sub:p.category||e.type,action:"project",id:p.id});
    }else if(e.source==="debt"){
      const d=e.debt;
      items.push({icon,title:`Parcela: ${d.name||d.creditor}`,sub:`${d.creditor} • ${eventAmount(e)}`,action:"debt",id:d.id});
    }else{
      const sub=[e.time,e.source==="finance"?"Previsão":e.type||"Agenda",eventAmount(e)].filter(Boolean).join(" · ");
      items.push({icon,title:e.title,sub,action:"calendar",id:e.date});
    }
  }
  state.habits.filter(h=>habitDueOn(h)&&!habitDone(h.id)).forEach(h=>items.push({icon:"habits",title:h.name,sub:"Hábito de hoje",action:"habit",id:h.id}));
  const count=items.length;
  $("#todaySummaryBadge").textContent=count?count+(count===1?" item":" itens"):"Tudo em ordem";
  const reading=state.books.find(b=>b.status==="Lendo");
  if(reading)items.push({icon:"books",title:reading.title,sub:`Leitura atual · ${bookProgress(reading)}%`,action:"reading",id:reading.id});
  $("#dashboardToday").innerHTML=items.map(item=>overviewRow({...item,todayItem:true})).join("")||overviewEmpty("Nenhuma pendência para hoje.")
}
function monthLabel(month){const [y,m]=month.split("-").map(Number);return new Date(y,m-1,1).toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}
function reviewForMonth(month){
  const fin=state.finance.filter(f=>monthKey(f.date)===month&&isFinanceRealized(f)),ft=financeTotals(fin,true);
  const studyMinutes=state.studySessions.filter(x=>monthKey(x.date)===month).reduce((a,x)=>a+Number(x.minutes||0),0);
  const completedBooks=state.books.filter(b=>b.endDate&&monthKey(b.endDate)===month&&b.status==="Concluído").length;
  const pages=state.books.reduce((sum,b)=>sum+(b.sessions||[]).filter(x=>monthKey(x.date)===month).reduce((a,x)=>a+Number(x.pages||0),0),0);
  const habit=habitMonthStats(month);
  let projectAdvance=0,projectCount=0;
  state.projects.forEach(p=>{const a=(p.progressHistory||[]).filter(x=>monthKey(x.date)===month);if(a.length>=2){projectAdvance+=Math.max(0,Number(a[a.length-1].progress||0)-Number(a[0].progress||0));projectCount++}});
  const debtPaid=fin.filter(f=>f.sourceType==="debt"&&f.type==="expense").reduce((a,f)=>a+Number(f.amount||0),0),debtOutstanding=state.debts.filter(d=>debtEffectiveStatus(d)!=="Quitada").reduce((a,d)=>a+Number(d.balance||0),0);return {income:ft.income,expense:ft.expense,reserve:ft.reserve,balance:ft.income-ft.expense,studyHours:studyMinutes/60,completedBooks,pages,habitRate:habit.rate,habitDone:habit.done,habitDue:habit.due,projectAdvance:projectCount?Math.round(projectAdvance/projectCount):0,projectCount,debtPaid,debtOutstanding}
}
function renderDashboardReview(){const month=today().slice(0,7),r=reviewForMonth(month);$("#dashboardReviewMonth").textContent=monthLabel(month);$("#dashboardReview").innerHTML=`<div class="overview-review"><div><small>Saldo do mês</small><b>${money(r.balance)}</b></div><div><small>Estudos</small><b>${r.studyHours.toFixed(1).replace(".0","")}h</b></div><div><small>Hábitos</small><b>${r.habitRate}%</b></div><div><small>Leitura</small><b>${r.pages} pág.</b></div></div>`}
function openMonthlyReview(month=today().slice(0,7)){$("#reviewMonthInput").value=month;openModal("monthlyReviewModal");renderMonthlyReviewModal()}
function renderMonthlyReviewModal(){const month=$("#reviewMonthInput")?.value||today().slice(0,7),r=reviewForMonth(month),box=$("#monthlyReviewBody");if(!box)return;box.innerHTML=`<div class="review-hero"><span class="section-kicker">${esc(monthLabel(month).toUpperCase())}</span><h3>${r.balance>=0?"Mês positivo":"Mês de atenção"}</h3><p>${r.balance>=0?"Você fechou o período com saldo positivo entre entradas e saídas.":"As saídas passaram das entradas neste período."}</p></div><div class="review-grid"><div class="review-metric"><small>Entradas</small><b>${money(r.income)}</b></div><div class="review-metric"><small>Saídas</small><b>${money(r.expense)}</b></div><div class="review-metric"><small>Saldo</small><b>${money(r.balance)}</b></div><div class="review-metric"><small>Reservas</small><b>${money(r.reserve)}</b></div><div class="review-metric"><small>Estudos</small><b>${r.studyHours.toFixed(1).replace(".0","")}h</b></div><div class="review-metric"><small>Páginas lidas</small><b>${r.pages}</b></div><div class="review-metric"><small>Livros concluídos</small><b>${r.completedBooks}</b></div><div class="review-metric"><small>Hábitos</small><b>${r.habitRate}%</b></div><div class="review-metric"><small>Avanço médio de projetos</small><b>+${r.projectAdvance}%</b></div><div class="review-metric"><small>Dívidas pagas</small><b>${money(r.debtPaid)}</b></div><div class="review-metric"><small>Saldo devedor</small><b>${money(r.debtOutstanding)}</b></div></div><div class="review-note"><b>Resumo</b><p>Você cumpriu ${r.habitDone} de ${r.habitDue} hábitos previstos, estudou ${r.studyHours.toFixed(1).replace(".0","")}h e concluiu ${r.completedBooks} livro(s). O saldo financeiro do período foi ${money(r.balance)}.</p></div>`}

/* HABITS */
function openHabitModal(id=""){
  editingHabitId=id||null;$("#habitForm").reset();$("#habitIcon").value="✅";$$('#habitDays input').forEach(x=>x.checked=true);$("#habitModalTitle").textContent=id?"Editar hábito":"Novo hábito";
  if(id){const h=state.habits.find(x=>x.id===id);if(!h)return;$("#habitIcon").value=h.icon||"✅";$("#habitName").value=h.name||"";$("#habitNote").value=h.note||"";$$('#habitDays input').forEach(x=>x.checked=(h.days||[]).map(Number).includes(Number(x.value)))}
  openModal("habitModal")
}
async function saveHabit(e){
  e.preventDefault();const name=$("#habitName").value.trim(),days=$$('#habitDays input:checked').map(x=>Number(x.value));if(!name||!days.length){toast("Escolha um nome e ao menos um dia da semana.","error");return}
  if(editingHabitId){const h=state.habits.find(x=>x.id===editingHabitId);Object.assign(h,{name,icon:$("#habitIcon").value.trim()||"✅",note:$("#habitNote").value.trim(),days,updatedAt:new Date().toISOString()});await persist("habits",h);toast("Hábito atualizado.")}
  else{const h={id:uid("habit"),name,icon:$("#habitIcon").value.trim()||"✅",note:$("#habitNote").value.trim(),days,active:true,createdAt:new Date().toISOString()};state.habits.unshift(h);await persist("habits",h);toast("Hábito criado.")}
  editingHabitId=null;closeModal("habitModal");renderAll()
}
async function toggleHabitActive(id){const h=state.habits.find(x=>x.id===id);if(!h)return;h.active=h.active===false?true:false;h.updatedAt=new Date().toISOString();await persist("habits",h);renderAll();toast(h.active?"Hábito reativado.":"Hábito pausado.","info")}
async function deleteHabit(id){if(!confirm("Excluir este hábito e seu histórico de marcações?"))return;const logs=state.habitLogs.filter(x=>x.habitId===id);state.habits=state.habits.filter(x=>x.id!==id);state.habitLogs=state.habitLogs.filter(x=>x.habitId!==id);await removePersist("habits",id);for(const l of logs)await removePersist("habitLogs",l.id);renderAll();toast("Hábito excluído.")}
function renderHabits(){
  if(!$("#habitsGrid"))return;const active=state.habits.filter(h=>h.active!==false),due=active.filter(h=>habitDueOn(h)),done=due.filter(h=>habitDone(h.id)),stats=habitMonthStats();$("#habitStatActive").textContent=active.length;$("#habitStatToday").textContent=`${done.length}/${due.length}`;$("#habitStatRate").textContent=stats.rate+"%";$("#habitStatStreak").textContent=Math.max(0,...state.habits.map(h=>habitStreak(h)));
  $("#habitsGrid").innerHTML=state.habits.length?state.habits.map(h=>`<article class="habit-card ${h.active===false?"paused":""}"><div class="habit-card-top"><span class="habit-big-icon">${esc(h.icon||"✅")}</span><div><h3>${esc(h.name)}</h3><p>${esc(h.note||"Sem observação")}</p></div></div><div class="habit-week">${[0,1,2,3,4,5,6].map(d=>`<span class="${(h.days||[]).map(Number).includes(d)?"on":""}">${["D","S","T","Q","Q","S","S"][d]}</span>`).join("")}</div><div class="metric-grid"><div class="metric-box"><small>Sequência</small><b>${habitStreak(h)} dias</b></div><div class="metric-box"><small>Hoje</small><b>${habitDueOn(h)?(habitDone(h.id)?"Feito ✓":"Pendente"):"Folga"}</b></div></div><div class="habit-actions">${habitDueOn(h)?`<button class="btn ${habitDone(h.id)?"ghost":"secondary"}" onclick="Frontier.toggleHabitToday('${h.id}')">${habitDone(h.id)?"Desmarcar":"Concluir hoje"}</button>`:""}<button class="btn ghost" onclick="Frontier.openHabitModal('${h.id}')">Editar</button><button class="btn ghost" onclick="Frontier.toggleHabitActive('${h.id}')">${h.active===false?"Reativar":"Pausar"}</button><button class="btn danger" onclick="Frontier.deleteHabit('${h.id}')">Excluir</button></div></article>`).join(""):'<div class="empty-grid">Nenhum hábito criado. Comece com algo simples e útil.</div>'
}

/* PROJECTS */
function projectLinkedReserveBalance(p,finance=state.finance){
  if(!p?.id)return 0;
  let allocated=0,used=0;
  finance.forEach(f=>{
    if(!isFinanceRealized(f))return;
    if(f.type==="reserve"&&f.sourceType==="project"&&f.sourceId===p.id)allocated+=Number(f.amount||0);
    if(hasExpenseReserve(f)&&f.reserveSourceType==="project"&&f.reserveSourceId===p.id)used+=Number(f.amount||0);
  });
  return Math.max(0,Number((allocated-used).toFixed(2)))
}
function projectMoneyCurrent(p,finance){return Number((Math.max(0,Number(p.current||0))+projectLinkedReserveBalance(p,finance)).toFixed(2))}
function projectTravelReserved(p){return Number((Math.max(0,Number(p.reserved||0))+projectLinkedReserveBalance(p)).toFixed(2))}
function projectProgress(p,finance){
  if(p.trackMode==="money"&&Number(p.target)>0)return Math.max(0,Math.min(100,Math.round(projectMoneyCurrent(p,finance)/Number(p.target)*100)));
  if(p.trackMode==="hours"&&Number(p.target)>0)return Math.max(0,Math.min(100,Math.round(Number(p.current||0)/Number(p.target)*100)));
  const all=[...(p.milestones||[]),...(p.tasks||[])];return all.length?Math.round(all.filter(x=>x.done).length/all.length*100):Number(p.manualProgress||0)
}
function projectHealth(p){
  if(p.status==="Concluído"||projectProgress(p)>=100)return {code:"good",label:"Concluído"};
  if(!p.deadline)return {code:"warn",label:"Sem prazo"};
  const end=localDate(p.deadline),start=new Date(p.createdAt||Date.now()),now=new Date(),total=Math.max(1,end-start),elapsed=Math.max(0,Math.min(total,now-start)),expected=elapsed/total*100,diff=projectProgress(p)-expected;
  if(end<now)return {code:"bad",label:"Atrasado"};if(diff>=-10)return {code:"good",label:"No ritmo"};if(diff>=-25)return {code:"warn",label:"Atenção"};return {code:"bad",label:"Abaixo do ritmo"}
}
function renderProjects(){
  const q=$("#projectSearch").value.toLowerCase(),status=$("#projectStatusFilter").value,health=$("#projectHealthFilter").value;
  const arr=state.projects.filter(p=>(!projectFilter||p.category===projectFilter)&&(!status||p.status===status)&&(!health||projectHealth(p).code===health)&&(!q||`${p.name} ${p.why||""}`.toLowerCase().includes(q)));
  $("#projectsGrid").innerHTML=arr.length?arr.map(p=>{const h=projectHealth(p);return `<article class="project-card"><span class="badge">${p.icon} ${esc(p.category)}</span><h3><button type="button" class="card-open" aria-haspopup="dialog" onclick="Frontier.openProjectDetail('${p.id}')">${esc(p.name)}</button></h3><p>${esc(p.why||"")}</p><div class="progress"><span style="width:${projectProgress(p)}%"></span></div><div class="project-footer"><span>${projectProgress(p)}%</span><span class="badge ${h.code}">${h.label}</span></div></article>`}).join(""):'<div class="empty-grid">Nenhum projeto encontrado. <button class="link-btn" onclick="Frontier.openProjectWizard()">Criar um projeto</button></div>';
}
function openProjectWizard(type=""){
  wizard={step:1,type:"",milestones:[],tasks:[],data:{}};if(type)wizard.type=type;renderWizard();openModal("projectModal")
}
function renderWizard(){
  $$(".wizard-steps span").forEach(x=>{
    const current=Number(x.dataset.wstepLabel)===wizard.step;
    x.classList.toggle("active",current);
    if(current)x.setAttribute("aria-current","step");else x.removeAttribute("aria-current")
  });$("#projectBackBtn").style.visibility=wizard.step===1?"hidden":"visible";$("#projectNextBtn").textContent=wizard.step===4?"Criar projeto":"Continuar";
  let html="";
  if(wizard.step===1)html=`<div class="type-grid">${Object.entries(projectTypes).map(([k,v])=>`<button type="button" aria-pressed="${wizard.type===k}" class="type-card ${wizard.type===k?"active":""}" onclick="Frontier.selectProjectType('${k}')"><span class="type-icon">${v.icon}</span><b>${v.title}</b><small>${v.desc}</small></button>`).join("")}</div>`;
  if(wizard.step===2){
    const d=wizard.data;
    html=`<div class="form-grid"><label class="full">Nome do projeto<input id="wpName" value="${esc(d.name||"")}" placeholder="Ex.: Comprar meu carro"></label><label class="full">Por que isso é importante?<textarea id="wpWhy" placeholder="O motivo ou resultado que você quer alcançar.">${esc(d.why||"")}</textarea></label><label>Prioridade<select id="wpPriority"><option ${d.priority==="Alta"?"selected":""}>Alta</option><option ${!d.priority||d.priority==="Média"?"selected":""}>Média</option><option ${d.priority==="Baixa"?"selected":""}>Baixa</option></select></label><label>Prazo desejado<input id="wpDeadline" type="date" value="${d.deadline||""}"></label></div>${wizardSpecificFields()}`;
  }
  if(wizard.step===3)html=wizardTrackingFields();
  if(wizard.step===4)html=`<div class="dynamic-panel"><div class="card-head"><div><h3>Etapas principais</h3><p>Grandes marcos do projeto.</p></div>${suggestionsButton()}</div><div class="inline-builder"><input id="milestoneInput" aria-label="Nova etapa" placeholder="Ex.: pesquisar modelos"><button class="btn secondary" onclick="Frontier.addWizardItem('milestones')">Adicionar</button></div><div id="milestoneBuilder" class="builder-list"></div></div><div class="dynamic-panel"><h3>Tarefas iniciais</h3><div class="inline-builder"><input id="taskInput" aria-label="Nova tarefa" placeholder="Ex.: cotar seguro"><button class="btn secondary" onclick="Frontier.addWizardItem('tasks')">Adicionar</button></div><div id="taskBuilder" class="builder-list"></div></div>`;
  $("#projectWizardBody").innerHTML=html;renderWizardBuilders();
  if($("#projectModal").open)$("#projectWizardBody :is(input,textarea,select,.type-card)")?.focus()
}
function selectProjectType(type){
  wizard.type=type;
  $("#projectModal").dataset.dirty="true";
  const selected=$("#projectWizardBody .type-card:focus");
  renderWizard();
  if(selected)$("#projectWizardBody .type-card.active")?.focus()
}
function captureWizardStep(){
  if(wizard.step===2){wizard.data.name=$("#wpName")?.value.trim()||"";wizard.data.why=$("#wpWhy")?.value.trim()||"";wizard.data.priority=$("#wpPriority")?.value||"Média";wizard.data.deadline=$("#wpDeadline")?.value||"";["extra1","extra2","origin","destination","transport","tripStart","tripEnd","skillLevel"].forEach(k=>{const el=$("#wp_"+k);if(el)wizard.data[k]=el.value})}
  if(wizard.step===3){wizard.data.target=parseMoney($("#wpTarget")?.value);wizard.data.current=parseMoney($("#wpCurrent")?.value);wizard.data.budget=parseMoney($("#wpBudget")?.value);wizard.data.reserved=parseMoney($("#wpReserved")?.value)}
}
function wizardSpecificFields(){
  const d=wizard.data,t=wizard.type;
  if(t==="purchase")return `<div class="dynamic-panel"><div class="form-grid"><label>O que deseja comprar?<input id="wp_extra1" value="${esc(d.extra1||"")}" placeholder="Ex.: carro"></label><label>Modelo / preferência<input id="wp_extra2" value="${esc(d.extra2||"")}" placeholder="Ex.: ainda pesquisando"></label></div></div>`;
  if(t==="travel")return `<div class="dynamic-panel"><div class="form-grid"><label>Origem<input id="wp_origin" value="${esc(d.origin||"")}" placeholder="Sua cidade"></label><label>Destino<input id="wp_destination" value="${esc(d.destination||"")}" placeholder="Ex.: Ceará / Argentina"></label><label>Transporte<select id="wp_transport"><option ${d.transport==="Carro"?"selected":""}>Carro</option><option ${d.transport==="Moto"?"selected":""}>Moto</option><option ${d.transport==="Avião"?"selected":""}>Avião</option><option ${d.transport==="Ônibus"?"selected":""}>Ônibus</option><option ${d.transport==="A definir"?"selected":""}>A definir</option></select></label><label>Início da viagem<input id="wp_tripStart" type="date" value="${d.tripStart||""}"></label><label>Retorno<input id="wp_tripEnd" type="date" value="${d.tripEnd||""}"></label></div></div>`;
  if(t==="learning")return `<div class="dynamic-panel"><div class="form-grid"><label>O que deseja aprender?<input id="wp_extra1" value="${esc(d.extra1||"")}" placeholder="Ex.: IA / Programação"></label><label>Nível desejado<select id="wp_skillLevel"><option ${d.skillLevel==="Fundamentos"?"selected":""}>Fundamentos</option><option ${d.skillLevel==="Intermediário"?"selected":""}>Intermediário</option><option ${d.skillLevel==="Avançado"?"selected":""}>Avançado</option></select></label></div></div>`;
  if(t==="career")return `<div class="dynamic-panel"><div class="form-grid"><label>Concurso / objetivo<input id="wp_extra1" value="${esc(d.extra1||"")}" placeholder="Ex.: concurso público"></label><label>Área / cargo<input id="wp_extra2" value="${esc(d.extra2||"")}" placeholder="Ex.: administrativo"></label></div></div>`;
  return `<div class="dynamic-panel"><div class="form-grid"><label>Área do projeto<input id="wp_extra1" value="${esc(d.extra1||"")}" placeholder="Ex.: saúde, casa, pessoal"></label><label>Detalhe opcional<input id="wp_extra2" value="${esc(d.extra2||"")}"></label></div></div>`;
}
function wizardTrackingFields(){
  const d=wizard.data,t=wizard.type;
  if(t==="purchase")return `<div class="dynamic-panel"><h3>Meta financeira</h3><p class="muted">Comprar algo faz sentido ser acompanhado pelo valor.</p><div class="form-grid"><label>Valor estimado<input id="wpTarget" type="text" inputmode="decimal" data-currency placeholder="R$ 0,00" value="${d.target!==undefined&&d.target!==""?money(d.target):""}"></label><label>Já reservado antes do Frontier<input id="wpCurrent" type="text" inputmode="decimal" data-currency placeholder="R$ 0,00" value="${d.current!==undefined&&d.current!==""?money(d.current):""}"></label></div></div>`;
  if(t==="travel")return `<div class="dynamic-panel"><h3>Orçamento da viagem</h3><p class="muted">O progresso principal usa etapas; o dinheiro é acompanhado separadamente.</p><div class="form-grid"><label>Orçamento estimado<input id="wpBudget" type="text" inputmode="decimal" data-currency placeholder="R$ 0,00" value="${d.budget!==undefined&&d.budget!==""?money(d.budget):""}"></label><label>Já reservado<input id="wpReserved" type="text" inputmode="decimal" data-currency placeholder="R$ 0,00" value="${d.reserved!==undefined&&d.reserved!==""?money(d.reserved):""}"></label></div></div>`;
  if(t==="learning"||t==="career")return `<div class="dynamic-panel"><h3>Horas de dedicação</h3><p class="muted">Sem forçar valor financeiro onde ele não faz sentido.</p><div class="form-grid"><label>Meta de horas<input id="wpTarget" type="number" min="0" step="0.5" value="${d.target||""}"></label><label>Horas já realizadas<input id="wpCurrent" type="number" min="0" step="0.5" value="${d.current||""}"></label></div></div>`;
  return `<div class="dynamic-panel"><h3>Progresso por execução</h3><p class="muted">Este projeto será medido pelas etapas e tarefas concluídas.</p></div>`;
}
function suggestionsButton(){return `<button class="btn ghost" onclick="Frontier.addProjectSuggestions()">Adicionar sugestões</button>`}
function addProjectSuggestions(){
  const suggestions={
    purchase:{milestones:["Definir orçamento","Pesquisar opções","Comparar custos","Realizar a compra"],tasks:["Pesquisar 3 opções","Levantar custos extras"]},
    travel:{milestones:["Definir roteiro","Fechar orçamento","Preparar documentos","Realizar a viagem"],tasks:["Pesquisar hospedagem","Estimar combustível/transporte","Montar checklist de bagagem"]},
    learning:{milestones:["Concluir fundamentos","Fazer projeto prático","Revisar conteúdos"],tasks:["Definir material de estudo","Estudar primeira hora"]},
    career:{milestones:["Ler edital/definir objetivo","Montar ciclo de estudos","Fazer simulados","Realizar prova"],tasks:["Separar matérias","Definir horas semanais"]},
    personal:{milestones:["Definir resultado","Executar plano","Revisar progresso"],tasks:["Definir primeiro passo"]}
  }[wizard.type];
  wizard.milestones=[...new Set([...wizard.milestones,...suggestions.milestones])];wizard.tasks=[...new Set([...wizard.tasks,...suggestions.tasks])];renderWizardBuilders()
}
function addWizardItem(kind){const el=$("#"+(kind==="milestones"?"milestoneInput":"taskInput")),v=el.value.trim();if(!v)return;wizard[kind].push(v);el.value="";renderWizardBuilders()}
function removeWizardItem(kind,i){wizard[kind].splice(i,1);renderWizardBuilders()}
function renderWizardBuilders(){const m=$("#milestoneBuilder"),t=$("#taskBuilder");if(m)m.innerHTML=wizard.milestones.map((x,i)=>`<div class="builder-item"><span>${esc(x)}</span><button aria-label="Remover etapa ${i+1}" onclick="Frontier.removeWizardItem('milestones',${i})">✕</button></div>`).join("");if(t)t.innerHTML=wizard.tasks.map((x,i)=>`<div class="builder-item"><span>${esc(x)}</span><button aria-label="Remover tarefa ${i+1}" onclick="Frontier.removeWizardItem('tasks',${i})">✕</button></div>`).join("")}
function wizardNext(){
  captureWizardStep();
  if(wizard.step===1&&!wizard.type){alert("Escolha um tipo de projeto.");return}
  if(wizard.step===2&&!wizard.data.name){alert("Informe o nome do projeto.");return}
  if(wizard.step<4){wizard.step++;renderWizard();return}
  createProject()
}
function wizardBack(){captureWizardStep();if(wizard.step>1){wizard.step--;renderWizard()}}
async function createProject(){
  const meta=projectTypes[wizard.type],d=wizard.data;
  const trackMode=wizard.type==="purchase"?"money":(wizard.type==="learning"||wizard.type==="career")?"hours":"tasks";
  const project={id:uid("proj"),type:wizard.type,category:meta.category,icon:meta.icon,name:d.name,why:d.why,priority:d.priority||"Média",deadline:d.deadline||"",status:"Planejando",trackMode,target:Number(d.target||0),current:Number(d.current||0),budget:Number(d.budget||0),reserved:Number(d.reserved||0),extra1:d.extra1||"",extra2:d.extra2||"",travel:{origin:d.origin||"",destination:d.destination||"",transport:d.transport||"",startDate:d.tripStart||"",endDate:d.tripEnd||"",stops:[],packing:[],documents:[]},milestones:wizard.milestones.map(text=>({text,done:false})),tasks:wizard.tasks.map(text=>({text,done:false})),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),progressHistory:[]};
  recordProjectSnapshot(project);state.projects.unshift(project);await persist("projects",project);closeModal("projectModal");renderAll();openPage("projects");toast("Projeto criado com sucesso.")
}
function openProjectDetail(id){
  const p=state.projects.find(x=>x.id===id);if(!p)return;const h=projectHealth(p),fin=state.finance.filter(f=>f.sourceType==="project"&&f.sourceId===p.id),ft=financeTotals(fin);
  $("#projectDetailTitle").textContent=p.name;$("#projectDetailSub").textContent=`${p.category} • ${p.status} • ${h.label}`;
  $("#projectDetailBody").innerHTML=`<div class="detail-grid"><div class="detail-stack">
    <article class="card"><div class="card-head"><div><h3>Progresso</h3><p>${esc(p.why||"")}</p></div><span class="badge ${h.code}">${h.label}</span></div><div class="progress"><span style="width:${projectProgress(p)}%"></span></div><div class="project-footer"><span>${projectProgress(p)}% concluído</span><span>${p.deadline?"prazo "+dateBR(p.deadline):"sem prazo"}</span></div></article>
    <article class="card"><div class="card-head"><div><h3>Evolução</h3><p>Histórico do progresso ao longo do tempo.</p></div></div><canvas id="projectHistoryChart"></canvas><div id="projectHistoryEmpty" class="chart-empty hidden">A evolução aparecerá conforme o projeto avançar.</div></article>
    <article class="card"><div class="card-head"><div><h3>Etapas</h3></div></div>${renderCheckItems(p,"milestones")}</article>
    <article class="card"><div class="card-head"><div><h3>Tarefas</h3></div></div>${renderCheckItems(p,"tasks")}</article>
    ${p.type==="travel"?renderTravelProject(p):""}
  </div><div class="detail-stack">
    <article class="card"><h3>Acompanhamento</h3>${renderProjectMetrics(p)}${p.trackMode==="money"?`<button class="btn secondary wide" style="margin-top:10px" onclick="Frontier.openProjectReserve('${p.id}')">Adicionar reserva para este projeto</button>`:p.trackMode==="hours"?`<div class="mini-form"><input id="progressAdd" aria-label="Horas a adicionar" type="number" step="0.5" min="0" placeholder="Adicionar horas"><button class="btn secondary" onclick="Frontier.addProjectProgress('${p.id}')">Adicionar</button></div>`:""}</article>
    <article class="card"><h3>Financeiro vinculado</h3><div class="metric-grid"><div class="metric-box"><small>Entradas</small><b>${money(ft.income)}</b></div><div class="metric-box"><small>Saídas</small><b>${money(ft.expense)}</b></div><div class="metric-box"><small>Reservado agora</small><b>${money(projectLinkedReserveBalance(p))}</b></div><div class="metric-box"><small>Saldo</small><b>${money(ft.income-ft.expense)}</b></div></div><button class="btn secondary wide" style="margin-top:9px" onclick="Frontier.openFinanceModal('project','${p.id}')">Registrar movimentação</button></article>
    <article class="card"><h3>Status</h3><select class="wide-select" aria-label="Status do projeto" onchange="Frontier.changeProjectStatus('${p.id}',this.value)"><option ${p.status==="Planejando"?"selected":""}>Planejando</option><option ${p.status==="Em andamento"?"selected":""}>Em andamento</option><option ${p.status==="Pausado"?"selected":""}>Pausado</option><option ${p.status==="Concluído"?"selected":""}>Concluído</option></select><button class="btn secondary wide" style="margin-top:10px" onclick="Frontier.openProjectEdit('${p.id}')">Editar projeto</button><button class="btn danger wide" style="margin-top:8px" onclick="Frontier.deleteProject('${p.id}')">Excluir projeto</button></article>
  </div></div>`;
  openModal("projectDetailModal");drawProjectHistory(p)
}
function openProjectEdit(id){
  const p=state.projects.find(x=>x.id===id);if(!p)return;editingProjectId=id;
  const extraLabels=p.type==="purchase"?["O que deseja comprar?","Modelo / preferência"]:p.type==="learning"?["O que deseja aprender?","Nível / foco"]:p.type==="career"?["Concurso / objetivo","Área / cargo"]:["Informação adicional","Detalhe"];
  let tracking="";
  if(p.trackMode==="money")tracking=`<label>Meta financeira<input id="peTarget" data-currency inputmode="decimal" value="${money(p.target)}"></label><label>Valor inicial reservado<input id="peCurrent" data-currency inputmode="decimal" value="${money(p.current)}"></label>`;
  else if(p.trackMode==="hours")tracking=`<label>Meta de horas<input id="peTarget" type="number" step="0.5" min="0" value="${Number(p.target||0)}"></label><label>Horas atuais<input id="peCurrent" type="number" step="0.5" min="0" value="${Number(p.current||0)}"></label>`;
  else if(p.type==="travel")tracking=`<label>Orçamento<input id="peBudget" data-currency inputmode="decimal" value="${money(p.budget)}"></label><label>Valor reservado<input id="peReserved" data-currency inputmode="decimal" value="${money(p.reserved)}"></label>`;
  let specific="";
  if(p.type==="travel"){const t=p.travel||{};specific=`<div class="full dynamic-panel"><h3>Viagem</h3><div class="form-grid"><label>Origem<input id="peOrigin" value="${esc(t.origin||"")}"></label><label>Destino<input id="peDestination" value="${esc(t.destination||"")}"></label><label>Transporte<input id="peTransport" value="${esc(t.transport||"")}"></label><label>Saída<input id="peTripStart" type="date" value="${t.startDate||""}"></label><label>Retorno<input id="peTripEnd" type="date" value="${t.endDate||""}"></label></div></div>`}
  else if(p.type!=="personal")specific=`<label>${extraLabels[0]}<input id="peExtra1" value="${esc(p.extra1||"")}"></label><label>${extraLabels[1]}<input id="peExtra2" value="${esc(p.extra2||"")}"></label>`;
  $("#projectEditBody").innerHTML=`<div class="form-grid"><label class="full">Nome<input id="peName" required value="${esc(p.name)}"></label><label class="full">Motivo / descrição<textarea id="peWhy">${esc(p.why||"")}</textarea></label><label>Prioridade<select id="pePriority"><option${p.priority==="Alta"?" selected":""}>Alta</option><option${p.priority==="Média"?" selected":""}>Média</option><option${p.priority==="Baixa"?" selected":""}>Baixa</option></select></label><label>Prazo<input id="peDeadline" type="date" value="${p.deadline||""}"></label><label>Status<select id="peStatus"><option${p.status==="Planejando"?" selected":""}>Planejando</option><option${p.status==="Em andamento"?" selected":""}>Em andamento</option><option${p.status==="Pausado"?" selected":""}>Pausado</option><option${p.status==="Concluído"?" selected":""}>Concluído</option></select></label>${tracking}${specific}<label class="full">Etapas principais <small>(uma por linha)</small><textarea id="peMilestones">${esc((p.milestones||[]).map(x=>x.text).join("\n"))}</textarea></label><label class="full">Tarefas <small>(uma por linha)</small><textarea id="peTasks">${esc((p.tasks||[]).map(x=>x.text).join("\n"))}</textarea></label></div>`;
  openModal("projectEditModal")
}
async function saveProjectEdit(e){
  e.preventDefault();const p=state.projects.find(x=>x.id===editingProjectId);if(!p)return;
  p.name=$("#peName").value.trim();p.why=$("#peWhy").value.trim();p.priority=$("#pePriority").value;p.deadline=$("#peDeadline").value;p.status=$("#peStatus").value;
  if($("#peTarget"))p.target=p.trackMode==="money"?parseMoney($("#peTarget").value):Number($("#peTarget").value||0);
  if($("#peCurrent"))p.current=p.trackMode==="money"?parseMoney($("#peCurrent").value):Number($("#peCurrent").value||0);
  if($("#peBudget"))p.budget=parseMoney($("#peBudget").value);if($("#peReserved"))p.reserved=parseMoney($("#peReserved").value);
  if($("#peExtra1"))p.extra1=$("#peExtra1").value.trim();if($("#peExtra2"))p.extra2=$("#peExtra2").value.trim();
  if(p.type==="travel"){p.travel=p.travel||{};p.travel.origin=$("#peOrigin").value.trim();p.travel.destination=$("#peDestination").value.trim();p.travel.transport=$("#peTransport").value.trim();p.travel.startDate=$("#peTripStart").value;p.travel.endDate=$("#peTripEnd").value}
  const reconcile=(text,old)=>text.split("\n").map(x=>x.trim()).filter(Boolean).map(t=>({text:t,done:old.find(o=>o.text===t)?.done||false}));
  p.milestones=reconcile($("#peMilestones").value,p.milestones||[]);p.tasks=reconcile($("#peTasks").value,p.tasks||[]);p.updatedAt=new Date().toISOString();recordProjectSnapshot(p);await persist("projects",p);closeModal("projectEditModal");renderAll();openProjectDetail(p.id);toast("Projeto atualizado.")
}
function renderCheckItems(p,key){const arr=p[key]||[];return arr.length?`<div class="${key==="milestones"?"timeline":"stack-list"}">${arr.map((x,i)=>key==="milestones"?`<div class="timeline-item"><label class="check-row"><input type="checkbox" ${x.done?"checked":""} onchange="Frontier.toggleProjectItem('${p.id}','${key}',${i})"><span>${esc(x.text)}</span></label></div>`:`<label class="stack-item check-row"><span><input type="checkbox" ${x.done?"checked":""} onchange="Frontier.toggleProjectItem('${p.id}','${key}',${i})"> ${esc(x.text)}</span></label>`).join("")}</div>`:'<p class="muted">Nenhum item cadastrado.</p>'}
function renderProjectMetrics(p){
  if(p.trackMode==="money"){const linked=projectLinkedReserveBalance(p),total=projectMoneyCurrent(p);return `<div class="metric-grid"><div class="metric-box"><small>Já reservado</small><b>${money(total)}</b></div><div class="metric-box"><small>Meta</small><b>${money(p.target)}</b></div></div>${linked>0?`<p class="muted" style="margin:10px 0 0">${money(linked)} vieram de reservas vinculadas no Financeiro.</p>`:""}`};
  if(p.trackMode==="hours")return `<div class="metric-grid"><div class="metric-box"><small>Horas realizadas</small><b>${Number(p.current||0)} h</b></div><div class="metric-box"><small>Meta</small><b>${Number(p.target||0)} h</b></div></div>`;
  if(p.type==="travel")return `<div class="metric-grid"><div class="metric-box"><small>Orçamento</small><b>${money(p.budget)}</b></div><div class="metric-box"><small>Reservado</small><b>${money(projectTravelReserved(p))}</b></div></div>`;
  return `<div class="metric-grid"><div class="metric-box"><small>Progresso</small><b>${projectProgress(p)}%</b></div><div class="metric-box"><small>Itens concluídos</small><b>${[...(p.tasks||[]),...(p.milestones||[])].filter(x=>x.done).length}</b></div></div>`
}
function renderTravelProject(p){
  const t=p.travel||{},stops=t.stops||[],pack=t.packing||[],docs=t.documents||[];
  return `<article class="card"><div class="card-head"><div><h3>Planejamento da viagem</h3><p>${esc(t.origin||"Origem a definir")} → ${esc(t.destination||"Destino a definir")} • ${esc(t.transport||"transporte a definir")}</p></div></div>
  <div class="travel-grid"><div><h4>Roteiro / paradas</h4><div class="mini-form"><input id="travelStopInput" aria-label="Cidade ou parada" placeholder="Cidade / parada"><button class="btn secondary" onclick="Frontier.addTravelItem('${p.id}','stops')">Adicionar</button></div><div class="builder-list">${stops.map((x,i)=>`<div class="builder-item"><span>${esc(x)}</span><button aria-label="Remover parada ${i+1}" onclick="Frontier.removeTravelItem('${p.id}','stops',${i})">✕</button></div>`).join("")}</div></div>
  <div><h4>Bagagem / preparação</h4><div class="mini-form"><input id="travelPackingInput" aria-label="Item de bagagem" placeholder="Item"><button class="btn secondary" onclick="Frontier.addTravelItem('${p.id}','packing')">Adicionar</button></div><div class="builder-list">${pack.map((x,i)=>`<div class="builder-item"><span>${esc(x)}</span><button aria-label="Remover item de bagagem ${i+1}" onclick="Frontier.removeTravelItem('${p.id}','packing',${i})">✕</button></div>`).join("")}</div></div>
  <div><h4>Documentos</h4><div class="mini-form"><input id="travelDocumentsInput" aria-label="Documento ou exigência" placeholder="Documento / exigência"><button class="btn secondary" onclick="Frontier.addTravelItem('${p.id}','documents')">Adicionar</button></div><div class="builder-list">${docs.map((x,i)=>`<div class="builder-item"><span>${esc(x)}</span><button aria-label="Remover documento ${i+1}" onclick="Frontier.removeTravelItem('${p.id}','documents',${i})">✕</button></div>`).join("")}</div></div>
  <div><h4>Datas</h4><div class="metric-grid"><div class="metric-box"><small>Saída</small><b>${dateBR(t.startDate)}</b></div><div class="metric-box"><small>Retorno</small><b>${dateBR(t.endDate)}</b></div></div></div></div></article>`
}
async function toggleProjectItem(id,key,i){const p=state.projects.find(x=>x.id===id);p[key][i].done=!p[key][i].done;p.updatedAt=new Date().toISOString();recordProjectSnapshot(p);await persist("projects",p);renderAll()}
function openProjectReserve(id){
  const p=state.projects.find(x=>x.id===id);if(!p)return;
  openFinanceModal();
  $("#fType").value="reserve";updateFinanceFormUi();
  $("#fCategory").value="Projeto";onFinanceCategoryChange();
  $("#fSourceType").value="project";fillFinanceSourceSelect(id);$("#fSourceId").value=id;
  $("#fDescription").value=`Reserva — ${p.name}`;
  if(Number(p.target||0)>0)$("#fReserveGoal").value=money(p.target);
  updateFinanceFormUi();$("#fSourceId").value=id;updateFinanceDynamicHint()
}
async function addProjectProgress(id){const p=state.projects.find(x=>x.id===id),v=Number($("#progressAdd").value||0);if(v<=0)return;p.current=Number(p.current||0)+v;p.updatedAt=new Date().toISOString();recordProjectSnapshot(p);await persist("projects",p);renderAll();openProjectDetail(id)}
async function changeProjectStatus(id,status){const p=state.projects.find(x=>x.id===id);p.status=status;p.updatedAt=new Date().toISOString();recordProjectSnapshot(p);await persist("projects",p);renderAll()}
async function deleteProject(id){if(!confirm("Excluir este projeto? As movimentações financeiras vinculadas não serão apagadas automaticamente."))return;state.projects=state.projects.filter(x=>x.id!==id);await removePersist("projects",id);closeModal("projectDetailModal");renderAll();toast("Projeto excluído.")}
async function addTravelItem(id,key){const p=state.projects.find(x=>x.id===id),ids={stops:"#travelStopInput",packing:"#travelPackingInput",documents:"#travelDocumentsInput"},input=$(ids[key]),v=input?.value.trim()||"";if(!v)return;p.travel=p.travel||{};p.travel[key]=p.travel[key]||[];p.travel[key].push(v);await persist("projects",p);renderAll();openProjectDetail(id)}
async function removeTravelItem(id,key,i){const p=state.projects.find(x=>x.id===id);p.travel[key].splice(i,1);await persist("projects",p);renderAll();openProjectDetail(id)}


/* STUDIES */
function studyProjects(){return state.projects.filter(p=>p.type==="learning"||p.type==="career")}
function openStudyModal(){$("#studyForm").reset();$("#studyDate").value=today();$("#studyProject").innerHTML='<option value="">Sem projeto específico</option>'+studyProjects().map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join("");openModal("studyModal")}
async function saveStudySession(e){e.preventDefault();const x={id:uid("study"),projectId:$("#studyProject").value,subject:$("#studySubject").value.trim(),date:$("#studyDate").value||today(),minutes:Number($("#studyMinutes").value||0),score:$("#studyScore").value===""?null:Number($("#studyScore").value),note:$("#studyNote").value.trim(),createdAt:new Date().toISOString()};if(x.minutes<=0)return;state.studySessions.unshift(x);if(x.projectId){const p=state.projects.find(p=>p.id===x.projectId);if(p&&p.trackMode==="hours"){p.current=Number(p.current||0)+x.minutes/60;p.updatedAt=new Date().toISOString();recordProjectSnapshot(p);await persist("projects",p)}}await persist("studySessions",x);closeModal("studyModal");renderAll();toast("Sessão de estudo registrada.")}
function renderStudies(){const total=state.studySessions.reduce((a,x)=>a+Number(x.minutes||0),0),week=state.studySessions.filter(x=>{const d=localDate(x.date);return d&&d<=new Date()&&((new Date()-d)/86400000)<=7}).reduce((a,x)=>a+Number(x.minutes||0),0),scores=state.studySessions.filter(x=>x.score!==null&&x.score!==undefined).map(x=>Number(x.score));$("#studyHoursTotal").textContent=(total/60).toFixed(1).replace(".0","")+"h";$("#studyHoursWeek").textContent=(week/60).toFixed(1).replace(".0","")+"h";$("#studySessionCount").textContent=state.studySessions.length;$("#studyScoreAvg").textContent=scores.length?(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1)+"%":"—";$("#studyProjects").innerHTML=studyProjects().length?studyProjects().map(p=>stackItem(p.icon,p.name,`${projectProgress(p)}% • ${Number(p.current||0).toFixed(1).replace(".0","")}h registradas`)).join(""):'<div class="stack-item"><small>Nenhum projeto de aprendizado ou carreira.</small></div>';$("#studyRows").innerHTML=state.studySessions.length?state.studySessions.slice(0,30).map(x=>`<tr><td>${dateBR(x.date)}</td><td>${esc(state.projects.find(p=>p.id===x.projectId)?.name||"—")}</td><td>${esc(x.subject)}</td><td>${Math.round(x.minutes)} min</td><td>${x.score===null||x.score===undefined?"—":x.score+"%"}</td><td><button class="btn ghost" onclick="Frontier.deleteStudySession('${x.id}')">Excluir</button></td></tr>`).join(""):'<tr><td colspan="6" class="muted">Nenhuma sessão registrada.</td></tr>';drawStudySubjectChart()}
function drawStudySubjectChart(){const sums={};state.studySessions.forEach(x=>sums[x.subject]=(sums[x.subject]||0)+Number(x.minutes||0)/60);drawSimpleBars("studySubjectChart","studySubjectEmpty",Object.entries(sums).sort((a,b)=>b[1]-a[1]).slice(0,8),"h")}
async function deleteStudySession(id){const x=state.studySessions.find(s=>s.id===id);if(!x||!confirm("Excluir esta sessão?"))return;if(x.projectId){const p=state.projects.find(p=>p.id===x.projectId);if(p&&p.trackMode==="hours"){p.current=Math.max(0,Number(p.current||0)-Number(x.minutes||0)/60);recordProjectSnapshot(p);await persist("projects",p)}}state.studySessions=state.studySessions.filter(s=>s.id!==id);await removePersist("studySessions",id);renderAll()}
function goStudies(){openPage("studies");$("#globalSearch").value="";$("#globalSearchResults").classList.add("hidden")}

/* VEHICLES */
function vehicleIcon(type){return type==="Moto"?"🏍️":type==="Carro"?"🚘":"🚙"}
function openVehicleModal(id=""){editingVehicleId=id||null;$("#vehicleForm").reset();$("#vehicleModalTitle").textContent=id?"Editar veículo":"Cadastrar veículo";$("#vehicleSubmitBtn").textContent=id?"Salvar alterações":"Cadastrar";if(id){const v=state.vehicles.find(x=>x.id===id);if(!v)return;$("#vehicleName").value=v.name||"";$("#vehicleType").value=v.type||"Carro";$("#vehicleBrand").value=v.brand||"";$("#vehicleModel").value=v.model||"";$("#vehicleYear").value=v.year||"";$("#vehiclePlate").value=v.plate||"";$("#vehicleOdometer").value=Number(v.odometer||0);$("#vehiclePurchaseDate").value=v.purchaseDate||"";$("#vehicleNotes").value=v.notes||""}openModal("vehicleModal")}
function editVehicle(id){closeModal("vehicleDetailModal");openVehicleModal(id)}
async function saveVehicle(e){e.preventDefault();const base={name:$("#vehicleName").value.trim(),type:$("#vehicleType").value,brand:$("#vehicleBrand").value.trim(),model:$("#vehicleModel").value.trim(),year:Number($("#vehicleYear").value||0),plate:$("#vehiclePlate").value.trim().toUpperCase(),odometer:Number($("#vehicleOdometer").value||0),purchaseDate:$("#vehiclePurchaseDate").value,notes:$("#vehicleNotes").value.trim(),updatedAt:new Date().toISOString()};if(editingVehicleId){const v=state.vehicles.find(x=>x.id===editingVehicleId);if(!v)return;Object.assign(v,base);await persist("vehicles",v);editingVehicleId=null;closeModal("vehicleModal");renderAll();toast("Veículo atualizado.");return}const v={id:uid("veh"),...base,fuel:[],maintenances:[],createdAt:new Date().toISOString()};state.vehicles.unshift(v);await persist("vehicles",v);closeModal("vehicleModal");renderAll();toast("Veículo cadastrado.")}
function renderVehicles(){const monthExp=financeTotals(state.finance.filter(f=>f.sourceType==="vehicle"&&isCurrentMonth(f.date))).expense,fuelCount=state.vehicles.reduce((a,v)=>a+(v.fuel||[]).length,0),near=state.vehicles.reduce((a,v)=>a+(v.maintenances||[]).filter(m=>m.nextDate&&daysUntil(m.nextDate)>=0&&daysUntil(m.nextDate)<=30).length,0);$("#vehicleStatCount").textContent=state.vehicles.length;$("#vehicleStatExpense").textContent=money(monthExp);$("#vehicleStatFuel").textContent=fuelCount;$("#vehicleStatMaintenance").textContent=near;$("#vehiclesGrid").innerHTML=state.vehicles.length?state.vehicles.map(v=>{const exp=financeTotals(state.finance.filter(f=>f.sourceType==="vehicle"&&f.sourceId===v.id&&isCurrentMonth(f.date))).expense;return `<article class="vehicle-card"><div class="vehicle-icon">${vehicleIcon(v.type)}</div><span class="badge">${esc(v.type)}</span><h3><button type="button" class="card-open" aria-haspopup="dialog" onclick="Frontier.openVehicleDetail('${v.id}')">${esc(v.name)}</button></h3><p>${esc([v.brand,v.model,v.year||""].filter(Boolean).join(" ")||"Sem modelo informado")}</p><div class="metric-grid"><div class="metric-box"><small>KM</small><b>${Number(v.odometer||0).toLocaleString("pt-BR")}</b></div><div class="metric-box"><small>Gasto no mês</small><b>${money(exp)}</b></div></div></article>`}).join(""):'<div class="empty-grid">Nenhum veículo cadastrado.</div>'}
function openVehicleDetail(id){const v=state.vehicles.find(x=>x.id===id);if(!v)return;const fin=state.finance.filter(f=>f.sourceType==="vehicle"&&f.sourceId===id),ft=financeTotals(fin),fuel=v.fuel||[],maint=v.maintenances||[],liters=fuel.reduce((a,x)=>a+Number(x.liters||0),0),fuelCost=fuel.reduce((a,x)=>a+Number(x.amount||0),0);$("#vehicleDetailTitle").textContent=v.name;$("#vehicleDetailSub").textContent=[v.type,v.brand,v.model,v.plate].filter(Boolean).join(" • ");$("#vehicleDetailBody").innerHTML=`<div class="detail-grid"><div class="detail-stack"><article class="card"><h3>Ficha</h3><div class="metric-grid"><div class="metric-box"><small>Quilometragem</small><b>${Number(v.odometer||0).toLocaleString("pt-BR")} km</b></div><div class="metric-box"><small>Ano</small><b>${v.year||"—"}</b></div><div class="metric-box"><small>Combustível registrado</small><b>${liters.toFixed(1)} L</b></div><div class="metric-box"><small>Custo abastecimentos</small><b>${money(fuelCost)}</b></div></div><p class="muted">${esc(v.notes||"")}</p></article><article class="card"><h3>Abastecimentos</h3><div class="vehicle-entry-form"><input id="fuelDate" aria-label="Data do abastecimento" type="date" value="${today()}"><input id="fuelKm" aria-label="Quilometragem atual" type="number" placeholder="KM atual"><input id="fuelLiters" aria-label="Litros abastecidos" type="number" step="0.01" placeholder="Litros"><input id="fuelAmount" aria-label="Valor do abastecimento" type="text" inputmode="decimal" data-currency placeholder="R$ 0,00"><button class="btn secondary" onclick="Frontier.addVehicleFuel('${v.id}')">Registrar</button></div><div class="stack-list">${fuel.slice(0,8).map(x=>stackItem("⛽",`${dateBR(x.date)} • ${x.liters} L`,`${Number(x.odometer||0).toLocaleString("pt-BR")} km • ${money(x.amount)}`)).join("")||'<div class="stack-item"><small>Nenhum abastecimento.</small></div>'}</div></article><article class="card"><h3>Manutenções</h3><div class="vehicle-entry-form"><input id="maintService" aria-label="Serviço de manutenção" placeholder="Serviço"><input id="maintDate" aria-label="Data da manutenção" type="date" value="${today()}"><input id="maintKm" aria-label="Quilometragem da manutenção" type="number" placeholder="KM"><input id="maintCost" aria-label="Custo da manutenção" type="text" inputmode="decimal" data-currency placeholder="R$ 0,00"><input id="maintNextDate" aria-label="Próxima manutenção" type="date"><button class="btn secondary" onclick="Frontier.addVehicleMaintenance('${v.id}')">Registrar</button></div><div class="stack-list">${maint.slice(0,8).map(x=>stackItem("🔧",x.service,`${dateBR(x.date)} • ${money(x.cost)}${x.nextDate?" • próxima "+dateBR(x.nextDate):""}`)).join("")||'<div class="stack-item"><small>Nenhuma manutenção.</small></div>'}</div></article></div><div class="detail-stack"><article class="card"><h3>Financeiro</h3><div class="metric-grid"><div class="metric-box"><small>Gastos</small><b>${money(ft.expense)}</b></div><div class="metric-box"><small>Entradas</small><b>${money(ft.income)}</b></div></div><button class="btn secondary wide" style="margin-top:9px" onclick="Frontier.openFinanceModal('vehicle','${v.id}')">Registrar outro gasto</button></article><article class="card"><h3>Atualizar KM</h3><div class="mini-form"><input id="vehicleOdometerUpdate" aria-label="Atualizar quilometragem" type="number" value="${Number(v.odometer||0)}"><button class="btn secondary" onclick="Frontier.updateVehicleOdometer('${v.id}')">Salvar</button></div></article><button class="btn secondary" onclick="Frontier.editVehicle('${v.id}')">Editar veículo</button><button class="btn danger" onclick="Frontier.deleteVehicle('${v.id}')">Excluir veículo</button></div></div>`;openModal("vehicleDetailModal")}
async function addVehicleFuel(id){const v=state.vehicles.find(x=>x.id===id),date=$("#fuelDate").value||today(),od=Number($("#fuelKm").value||v.odometer||0),liters=Number($("#fuelLiters").value||0),amount=parseMoney($("#fuelAmount").value);if(liters<=0)return;v.fuel.unshift({date,odometer:od,liters,amount});v.odometer=Math.max(Number(v.odometer||0),od);v.updatedAt=new Date().toISOString();await persist("vehicles",v);if(amount>0)await createLinkedFinance({type:"expense",amount,description:`Abastecimento — ${v.name}`,category:"Transporte",date,sourceType:"vehicle",sourceId:v.id});renderAll();openVehicleDetail(id);toast("Abastecimento registrado.")}
async function addVehicleMaintenance(id){const v=state.vehicles.find(x=>x.id===id),service=$("#maintService").value.trim(),date=$("#maintDate").value||today(),od=Number($("#maintKm").value||v.odometer||0),cost=parseMoney($("#maintCost").value),nextDate=$("#maintNextDate").value;if(!service)return;v.maintenances.unshift({service,date,odometer:od,cost,nextDate});v.odometer=Math.max(Number(v.odometer||0),od);v.updatedAt=new Date().toISOString();await persist("vehicles",v);if(cost>0)await createLinkedFinance({type:"expense",amount:cost,description:`${service} — ${v.name}`,category:"Transporte",date,sourceType:"vehicle",sourceId:v.id});renderAll();openVehicleDetail(id);toast("Manutenção registrada.")}
async function updateVehicleOdometer(id){const v=state.vehicles.find(x=>x.id===id),val=Number($("#vehicleOdometerUpdate").value||0);v.odometer=val;v.updatedAt=new Date().toISOString();await persist("vehicles",v);renderAll();openVehicleDetail(id)}
async function createLinkedFinance(entry){
  const f=makeFinanceEntry({accountId:"",note:"",...entry});
  if(!await saveFinancialChange("finance",[f]))toast("O registro de origem foi salvo. Confira a despesa em Finanças antes de lançá-la novamente.","error")
}
async function deleteVehicle(id){if(!confirm("Excluir este veículo? O histórico financeiro continuará preservado."))return;state.vehicles=state.vehicles.filter(x=>x.id!==id);await removePersist("vehicles",id);closeModal("vehicleDetailModal");renderAll();toast("Veículo excluído.")}

/* PROJECT HISTORY + MINI CHARTS */
function recordProjectSnapshot(p,finance){p.progressHistory=p.progressHistory||[];const key=today(),value=projectProgress(p,finance),last=p.progressHistory[p.progressHistory.length-1];if(last&&last.date===key)last.progress=value;else p.progressHistory.push({date:key,progress:value});if(p.progressHistory.length>120)p.progressHistory=p.progressHistory.slice(-120)}
function drawProjectHistory(p){const data=p.progressHistory||[],c=$("#projectHistoryChart"),empty=$("#projectHistoryEmpty");if(!c||!empty)return;c.classList.toggle("hidden",data.length<2);empty.classList.toggle("hidden",data.length>=2);if(data.length<2)return;const {ctx,w,h}=simpleCanvas(c,255),left=36,right=10,top=18,bottom=35,pw=w-left-right,ph=h-top-bottom;ctx.strokeStyle="rgba(240,221,192,.09)";[0,25,50,75,100].forEach(v=>{const y=top+ph-v/100*ph;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(w-right,y);ctx.stroke()});ctx.beginPath();data.forEach((x,i)=>{const px=left+i*(pw/Math.max(1,data.length-1)),py=top+ph-Number(x.progress||0)/100*ph;i?ctx.lineTo(px,py):ctx.moveTo(px,py)});ctx.strokeStyle="#c7895b";ctx.lineWidth=3;ctx.stroke();ctx.fillStyle="#baa58f";ctx.font="9px system-ui";ctx.textAlign="center";[0,Math.floor((data.length-1)/2),data.length-1].forEach(i=>{const x=left+i*(pw/Math.max(1,data.length-1));ctx.fillText(new Date(data[i].date+"T12:00:00").toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"}),x,h-9)})}
function simpleCanvas(c,height=255){const r=c.getBoundingClientRect(),dpr=window.devicePixelRatio||1;c.width=Math.max(1,r.width*dpr);c.height=height*dpr;const ctx=c.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,r.width,height);return {ctx,w:r.width,h:height}}
function drawSimpleBars(id,emptyId,entries,suffix=""){const c=$("#"+id),e=$("#"+emptyId),has=entries.length>0;c.classList.toggle("hidden",!has);e.classList.toggle("hidden",has);if(!has)return;const {ctx,w,h}=simpleCanvas(c,255),left=95,right=16,top=16,bottom=16,pw=w-left-right,rowH=Math.max(22,(h-top-bottom)/entries.length),max=Math.max(1,...entries.map(x=>x[1]));ctx.font="10px system-ui";entries.forEach(([label,val],i)=>{const y=top+i*rowH+3,bw=val/max*pw;ctx.fillStyle="#baa58f";ctx.textAlign="right";ctx.fillText(String(label).slice(0,16),left-8,y+12);ctx.fillStyle="#a65f3d";ctx.fillRect(left,y,bw,13);ctx.fillStyle="#e8d7c4";ctx.textAlign="left";ctx.fillText(`${Number(val).toFixed(1).replace(".0","")}${suffix}`,Math.min(left+bw+6,w-35),y+11)})}

/* FINANCE */
function isFinanceRealized(f,includeFuture=false){
  return !!f&&f.status!=="planned"&&(includeFuture||!f.date||f.date<=today())
}
function financeTotals(arr,includeFuture=false){
  const base=(arr||[]).filter(f=>isFinanceRealized(f,includeFuture));
  return base.reduce((a,f)=>{
    if(f.type==="income"||f.type==="expense"||f.type==="reserve")a[f.type]+=Number(f.amount||0);
    return a
  },{income:0,expense:0,reserve:0})
}
function reserveKey(accountId,target,sourceType="",sourceId=""){return `${accountId||""}|||${String(target||"").trim().toLowerCase()}|||${sourceType||""}|||${sourceId||""}`}
function hasExpenseReserve(f){
  return f?.type==="expense"&&!!(f.reserveUse||f.reserveKey||(f.reserveTarget&&f.reserveAccountId!=null))
}
function expenseReserveAccountId(f){
  // "" identifica uma reserva sem conta, mesmo que o pagamento tenha saído de uma conta.
  return f.reserveAccountId??f.accountId
}
function reserveBuckets(entries=state.finance){
  const map=new Map();
  const ensure=(accountId,target,sourceType="",sourceId="")=>{
    const clean=String(target||"Reserva").trim()||"Reserva",key=reserveKey(accountId,clean,sourceType,sourceId);
    if(!map.has(key))map.set(key,{key,accountId:accountId||"",target:clean,sourceType:sourceType||"",sourceId:sourceId||"",allocated:0,used:0,balance:0,goal:0});
    return map.get(key)
  };
  (entries||[]).forEach(f=>{
    if(!isFinanceRealized(f))return;
    if(f.type==="reserve"){
      const b=ensure(f.accountId,f.reserveTarget||f.description||f.category||"Reserva",f.sourceType||"",f.sourceId||"");
      b.allocated+=Number(f.amount||0);b.goal=Math.max(b.goal,Number(f.reserveGoal||0))
    }else if(hasExpenseReserve(f)&&f.reserveTarget){
      const b=ensure(expenseReserveAccountId(f),f.reserveTarget,f.reserveSourceType,f.reserveSourceId);
      b.used+=Number(f.amount||0)
    }
  });
  return [...map.values()].map(b=>({...b,balance:Math.max(0,Number((b.allocated-b.used).toFixed(2)))}))
}
function reserveBucketByKey(key,entries=state.finance){return reserveBuckets(entries).find(b=>b.key===key)||null}
function reserveAvailableForKey(key,excludeEntryId=""){return reserveBucketByKey(key,state.finance.filter(f=>f.id!==excludeEntryId))?.balance||0}
function reservedBalanceForAccount(accountId){return reserveBuckets().filter(b=>b.accountId===accountId).reduce((a,b)=>a+b.balance,0)}
function reservedTotal(){return reserveBuckets().reduce((a,b)=>a+b.balance,0)}
function accountBalance(a){
  let balance=Number(a.initial||0);
  state.finance.forEach(f=>{
    if(!isFinanceRealized(f))return;
    const amount=Number(f.amount||0);
    if(f.type==="income"&&f.accountId===a.id)balance+=amount;
    else if(f.type==="expense"&&f.accountId===a.id)balance-=amount;
    else if(f.type==="transfer"){
      if(f.accountId===a.id)balance-=amount;
      if(f.toAccountId===a.id)balance+=amount
    }
  });
  return Number(balance.toFixed(2))
}
function physicalBalanceTotal(){
  const initial=state.accounts.reduce((a,x)=>a+Number(x.initial||0),0),t=financeTotals(state.finance);
  return Number((initial+t.income-t.expense).toFixed(2))
}
function availableBalance(a){return Number((accountBalance(a)-reservedBalanceForAccount(a.id)).toFixed(2))}
function availableBalanceTotal(){return Number((physicalBalanceTotal()-reservedTotal()).toFixed(2))}
function setFieldLabelText(id,text){
  const label=$("#"+id);if(!label)return;
  const node=[...label.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
  if(node)node.textContent=text;else label.prepend(document.createTextNode(text))
}
function showFinanceField(id,show){$("#"+id)?.classList.toggle("hidden",!show)}
function financeTypeLabel(type){return type==="income"?"Entrada":type==="expense"?"Saída":type==="reserve"?"Reserva":type==="transfer"?"Transferência":"Movimentação"}
function financeStatusLabel(f){
  const planned=f?.status==="planned";
  if(f?.type==="income")return planned?"Prevista":"Recebida";
  if(f?.type==="expense")return planned?"Prevista":"Paga";
  if(f?.type==="reserve")return planned?"Planejada":"Reservada";
  if(f?.type==="transfer")return planned?"Agendada":"Concluída";
  return planned?"Prevista":"Realizada"
}
function updateFinanceStatusOptions(){
  const type=$("#fType")?.value||"expense",current=$("#fStatus")?.value||"completed";
  const labels=type==="income"?["Recebida","Prevista"]:type==="expense"?["Paga","Prevista"]:type==="reserve"?["Reservada","Planejada"]:["Concluída","Agendada"];
  $("#fStatus").innerHTML=`<option value="completed">${labels[0]}</option><option value="planned">${labels[1]}</option>`;
  $("#fStatus").value=current==="planned"?"planned":"completed"
}
function updateFinanceCategoryOptions(selected=""){
  const type=$("#fType")?.value||"expense",list=financeCategories[type]||financeCategories.expense,current=selected||$("#fCategory")?.value||"";
  if($("#fCategory")){
    $("#fCategory").innerHTML=list.map(x=>`<option>${esc(x)}</option>`).join("");
    $("#fCategory").value=list.includes(current)?current:list[0]
  }
}
function financeSourceOptions(type=$("#fType")?.value||"expense"){
  if(type==="expense")return [["manual","Geral"],["project","Projeto"],["study","Estudos"],["travel","Viagem"],["pet","Animal"],["vehicle","Veículo"],["book","Livro"],["debt","Dívida"]];
  if(type==="income")return [["manual","Sem destinação"],["project","Projeto"],["study","Estudos"],["travel","Viagem"]];
  if(type==="reserve")return [["manual","Sem vínculo"],["project","Projeto"],["study","Estudos"],["travel","Viagem"],["vehicle","Veículo"]];
  return [["manual","Geral"]]
}
function fillFinanceSourceTypeOptions(preferred=""){
  const select=$("#fSourceType");if(!select)return;
  const current=preferred||select.value||"manual",opts=financeSourceOptions();
  select.innerHTML=opts.map(([v,l])=>`<option value="${v}">${esc(l)}</option>`).join("");
  select.value=opts.some(x=>x[0]===current)?current:"manual"
}
function financeUiSourceType(f){
  if(f?.linkKind==="study"||f?.linkKind==="travel")return f.linkKind;
  if(f?.sourceType==="project"){
    const p=state.projects.find(x=>x.id===f.sourceId);
    if(p?.type==="learning"||p?.type==="career")return "study";
    if(p?.type==="travel")return "travel"
  }
  return f?.sourceType||"manual"
}
function fillFinanceSourceSelect(preferred=""){
  const type=$("#fSourceType")?.value||"manual";let items=[];
  if(type==="project")items=state.projects.filter(p=>!["learning","career","travel"].includes(p.type)).map(p=>[p.id,p.name]);
  if(type==="study")items=studyProjects().map(p=>[p.id,p.name]);
  if(type==="travel")items=state.projects.filter(p=>p.type==="travel").map(p=>[p.id,p.name]);
  if(type==="pet")items=state.pets.map(p=>[p.id,p.name]);
  if(type==="vehicle")items=state.vehicles.map(v=>[v.id,v.name]);
  if(type==="book")items=state.books.map(b=>[b.id,b.title]);
  if(type==="debt"){
    // Preserve a dívida do pagamento em edição mesmo se ela já estiver quitada.
    const payment=editingFinanceId&&state.finance.find(f=>f.id===editingFinanceId&&f.type==="expense"&&f.sourceType==="debt");
    items=state.debts.filter(d=>d.id===payment?.sourceId||debtEffectiveStatus(d)!=="Quitada").map(d=>[d.id,d.name||d.creditor])
  }
  const current=preferred||$("#fSourceId")?.value||"";
  $("#fSourceId").innerHTML='<option value="">Nenhum</option>'+items.map(([id,name])=>`<option value="${id}">${esc(name)}</option>`).join("");
  if(items.some(x=>x[0]===current))$("#fSourceId").value=current
}
function financeSourceName(type,id){
  if(type==="project")return state.projects.find(p=>p.id===id)?.name||"Projeto removido";
  if(type==="pet")return state.pets.find(p=>p.id===id)?.name||"Animal removido";
  if(type==="vehicle")return state.vehicles.find(v=>v.id===id)?.name||"Veículo removido";
  if(type==="book")return state.books.find(b=>b.id===id)?.title||"Livro removido";
  if(type==="debt")return state.debts.find(d=>d.id===id)?.name||state.debts.find(d=>d.id===id)?.creditor||"Dívida removida";
  return ""
}
function expenseReserveKey(f){
  if(!hasExpenseReserve(f))return "";
  // Use os mesmos campos do cálculo do saldo, inclusive em lançamentos antigos sem chave.
  if(!f.reserveTarget)return f.reserveKey||"";
  return reserveKey(expenseReserveAccountId(f),f.reserveTarget,f.reserveSourceType,f.reserveSourceId)
}
function fillReserveTargetOptions(){
  const all=reserveBuckets();
  const suggestions=[...new Set([...reserveDefaultTargets,...all.map(b=>b.target)])];
  if($("#reserveTargetSuggestions"))$("#reserveTargetSuggestions").innerHTML=suggestions.map(x=>`<option value="${esc(x)}"></option>`).join("");
  const select=$("#fUseReserveTarget");
  if(!select)return;
  const current=select.value,editing=editingFinanceId&&state.finance.find(f=>f.id===editingFinanceId);
  const linkedKey=expenseReserveKey(editing);
  // A reserva da própria despesa deve continuar selecionável mesmo com saldo zero.
  const buckets=all.filter(b=>b.balance>0.009||b.key===linkedKey);
  select.replaceChildren(new Option("Não usar reserva",""));
  for(const b of buckets){
    const account=state.accounts.find(a=>a.id===b.accountId)?.name||"Sem conta";
    const linked=b.sourceType&&b.sourceId?` • ${financeSourceName(b.sourceType,b.sourceId)}`:"";
    select.add(new Option(`${b.target}${linked} — ${money(b.balance)} (${account})`,b.key))
  }
  if(linkedKey&&!buckets.some(b=>b.key===linkedKey))select.add(new Option(`${editing.reserveTarget} (indisponível)`,linkedKey));
  select.value=current;
  if(select.selectedIndex<0)select.value=""
}
function fillDebtAccountSelects(){
  const options=state.accounts.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join("");
  const debtAccount=$("#debtAccount"),paymentAccount=$("#debtPaymentAccount");
  if(debtAccount){const current=debtAccount.value||"";debtAccount.innerHTML='<option value="">Sem conta específica</option>'+options;if(state.accounts.some(a=>a.id===current))debtAccount.value=current}
  if(paymentAccount){const current=paymentAccount.value||"";paymentAccount.innerHTML='<option value="">Sem conta específica</option>'+options;if(state.accounts.some(a=>a.id===current))paymentAccount.value=current}
}
function fillAccountSelects(){
  const options=state.accounts.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join("");
  const fAccount=$("#fAccount"),fToAccount=$("#fToAccount"),finAccount=$("#finAccount");
  const currentAccount=fAccount?.value||"",currentTo=fToAccount?.value||"";
  if(fAccount){fAccount.innerHTML='<option value="">Sem conta específica</option>'+options;if(state.accounts.some(a=>a.id===currentAccount))fAccount.value=currentAccount}
  if(fToAccount){fToAccount.innerHTML='<option value="">Selecione a conta</option>'+options;if(state.accounts.some(a=>a.id===currentTo))fToAccount.value=currentTo}
  if(finAccount){
    const selected=finAccount.value;
    finAccount.innerHTML='<option value="">Todas as contas</option>'+options;
    if(state.accounts.some(a=>a.id===selected))finAccount.value=selected
  }
  fillDebtAccountSelects();
  fillReserveTargetOptions();
  if($("#fSourceType"))fillFinanceSourceSelect()
}
function openAccountModal(){$("#aName").value="";$("#aInitial").value=money(0);openModal("accountModal")}
async function saveAccount(e){e.preventDefault();const a={id:uid("acc"),name:$("#aName").value.trim(),type:$("#aType").value,initial:parseMoney($("#aInitial").value),color:$("#aColor").value,createdAt:new Date().toISOString()};
  if(!await saveFinancialChange("accounts",[a],{modal:"accountModal",message:"Conta criada."}))return;
  closeModal("accountModal");renderAll()
}
function updateFinanceDynamicHint(){
  const type=$("#fType")?.value||"expense",box=$("#financeDynamicHint");if(!box)return;
  let text="";
  if(type==="income")text="Entrada é dinheiro novo que entrou. A destinação é opcional e não cria um segundo lançamento.";
  else if(type==="expense")text="Saída é dinheiro realmente gasto. Se vincular a uma dívida, o saldo devedor será atualizado automaticamente.";
  else if(type==="reserve")text="Reserva separa dinheiro que continua sendo seu. Escolha a finalidade; se vincular a um projeto, essa reserva também atualiza automaticamente a meta financeira dele.";
  else text="Transferência apenas move dinheiro entre suas contas. Não conta como entrada nem como saída.";
  const key=$("#fUseReserveTarget")?.value||"",b=key?reserveBucketByKey(key):null;
  if(type==="expense"&&b)text+=` Você está usando a reserva “${b.target}”, com ${money(b.balance)} disponíveis.`;
  box.textContent=text
}
function updateFinanceFormUi(){
  const type=$("#fType")?.value||"expense";
  updateFinanceCategoryOptions();updateFinanceStatusOptions();fillFinanceSourceTypeOptions($("#fSourceType")?.value);fillFinanceSourceSelect();fillReserveTargetOptions();
  const transfer=type==="transfer",reserve=type==="reserve",expense=type==="expense",reserveLinked=reserve&&$("#fSourceType").value!=="manual";
  const reserveNeedsName=reserve&&!reserveLinked&&["Outro","Compra"].includes($("#fCategory").value);
  showFinanceField("fCategoryLabel",!transfer);showFinanceField("fToAccountLabel",transfer);showFinanceField("fSourceTypeLabel",!transfer&&!reserve);showFinanceField("fSourceIdLabel",!transfer&&$("#fSourceType").value!=="manual");
  showFinanceField("fReserveTargetLabel",reserveNeedsName);showFinanceField("fReserveGoalLabel",reserve);showFinanceField("fUseReserveLabel",expense&&$("#fUseReserveTarget").options.length>1);showFinanceField("fNatureLabel",!transfer);
  setFieldLabelText("fCategoryLabel",reserve?"Finalidade da reserva":"Categoria");
  setFieldLabelText("fAccountLabel",type==="income"?"Conta que recebeu":type==="expense"?"Conta de pagamento":type==="reserve"?"Conta onde o dinheiro ficará":"Conta de origem");
  setFieldLabelText("fSourceTypeLabel",type==="income"?"Destinação (opcional)":"Relacionar gasto a");
  const sourceLabels={project:"Projeto",study:"Projeto de estudos",travel:"Projeto de viagem",vehicle:"Veículo",pet:"Animal",book:"Livro",debt:"Dívida"};
  setFieldLabelText("fSourceIdLabel",reserve?(sourceLabels[$("#fSourceType").value]||"Vincular a"):"Vincular a");
  if(transfer){$("#fNature").value="single";$("#fCategory").value="Transferência"}
  updateFinanceRecurrenceUi();updateFinanceDynamicHint()
}
function onFinanceCategoryChange(){
  const type=$("#fType").value,cat=$("#fCategory").value;let source="";
  if(type==="expense")source={"Animais":"pet","Veículos":"vehicle","Dívidas":"debt","Educação":"study","Viagem":"travel","Projetos":"project","Livros":"book"}[cat]||"";
  if(type==="reserve")source={"Estudos":"study","Viagem":"travel","Veículo":"vehicle","Projeto":"project"}[cat]||"";
  if(type==="expense"||type==="reserve"){fillFinanceSourceTypeOptions(source||"manual");$("#fSourceType").value=source||"manual";fillFinanceSourceSelect();showFinanceField("fSourceIdLabel",!!source)}
  if(type==="reserve"&&!["Outro","Compra"].includes(cat))$("#fReserveTarget").value="";
  updateFinanceFormUi()
}
function onReserveUseChange(){
  const b=reserveBucketByKey($("#fUseReserveTarget").value);
  if(b?.accountId&&state.accounts.some(a=>a.id===b.accountId))$("#fAccount").value=b.accountId;
  updateFinanceDynamicHint()
}
function openFinanceModal(sourceType="manual",sourceId=""){
  editingFinanceId=null;$("#financeForm").reset();$("#financeModalTitle").textContent="Nova movimentação";$("#financeSubmitBtn").textContent="Salvar";$("#fType").disabled=false;$("#fNature").disabled=false;$("#fInstallments").disabled=false;
  $("#fType").value="expense";$("#fDate").value=today();$("#fStatus").value="completed";$("#fInstallments").value=1;$("#fNature").value="single";$("#fRecurring").value="monthly";$("#fRepeatCount").value=12;$("#fReserveGoal").value="";
  updateFinanceFormUi();
  let uiSource=sourceType||"manual";
  if(sourceType==="project"&&sourceId){const p=state.projects.find(x=>x.id===sourceId);if(p?.type==="learning"||p?.type==="career")uiSource="study";else if(p?.type==="travel")uiSource="travel"}
  fillFinanceSourceTypeOptions(uiSource);$("#fSourceType").value=financeSourceOptions("expense").some(x=>x[0]===uiSource)?uiSource:"manual";fillFinanceSourceSelect(sourceId);$("#fSourceId").value=sourceId||"";
  showFinanceField("fSourceIdLabel",$("#fSourceType").value!=="manual");updateFinanceDynamicHint();openModal("financeModal")
}
function editFinance(id){
  const f=state.finance.find(x=>x.id===id);if(!f)return;editingFinanceId=id;$("#financeForm").reset();$("#financeModalTitle").textContent="Editar movimentação";$("#financeSubmitBtn").textContent="Salvar alterações";
  $("#fType").value=f.type||"expense";$("#fType").disabled=false;updateFinanceFormUi();updateFinanceCategoryOptions(f.category||"");$("#fCategory").value=f.category||$("#fCategory").value;
  $("#fAmount").value=money(f.amount);$("#fDescription").value=f.description||"";$("#fDate").value=f.date||today();$("#fStatus").value=f.status==="planned"?"planned":"completed";updateFinanceStatusOptions();$("#fAccount").value=f.accountId||"";$("#fToAccount").value=f.toAccountId||"";
  const uiSource=financeUiSourceType(f);fillFinanceSourceTypeOptions(uiSource);$("#fSourceType").value=uiSource;fillFinanceSourceSelect(f.sourceId||"");$("#fSourceId").value=f.sourceId||"";
  $("#fReserveTarget").value=f.type==="reserve"?(f.reserveTarget||""):"";$("#fReserveGoal").value=f.reserveGoal?money(f.reserveGoal):"";
  $("#fUseReserveTarget").value=expenseReserveKey(f);
  $("#fNote").value=f.note||"";$("#fInstallments").value=1;$("#fNature").value=f.recurring?"recurring":"single";$("#fNature").disabled=true;$("#fInstallments").disabled=true;updateFinanceFormUi();$("#fNature").disabled=true;$("#fInstallments").disabled=true;
  openModal("financeModal")
}
function updateFinanceRecurrenceUi(){
  const type=$("#fType")?.value||"expense",recurring=type!=="transfer"&&$("#fNature")?.value==="recurring";
  $("#fRecurringGroup")?.classList.toggle("hidden",!recurring);
  const showInstallments=type==="expense"&&!recurring&&!editingFinanceId;
  showFinanceField("fInstallmentsLabel",showInstallments);
  if($("#fInstallments"))$("#fInstallments").disabled=!showInstallments||!!editingFinanceId
}
function financeFormPayload(amount,description,date){
  const type=$("#fType").value,uiSource=type==="transfer"?"manual":$("#fSourceType").value||"manual",selectedSourceId=uiSource==="manual"?"":$("#fSourceId").value,hasLink=!!selectedSourceId,sourceType=hasLink?(uiSource==="study"||uiSource==="travel"?"project":uiSource):"manual";
  const payload={type,amount:Number(amount.toFixed(2)),description,category:type==="transfer"?"Transferência":$("#fCategory").value,date,status:$("#fStatus").value==="planned"?"planned":"completed",accountId:$("#fAccount").value,toAccountId:type==="transfer"?$("#fToAccount").value:"",sourceType,sourceId:hasLink?selectedSourceId:"",linkKind:hasLink&&(uiSource==="study"||uiSource==="travel")?uiSource:"",note:$("#fNote").value.trim()};
  if(type==="reserve"){
    const linkedName=hasLink?financeSourceName(sourceType,selectedSourceId):"";
    payload.reserveTarget=linkedName||$("#fReserveTarget").value.trim()||payload.category;payload.reserveGoal=Number(parseMoney($("#fReserveGoal").value).toFixed(2))
  }
  if(type==="expense"&&$("#fUseReserveTarget").value){const b=reserveBucketByKey($("#fUseReserveTarget").value);if(b){payload.reserveUse=true;payload.reserveTarget=b.target;payload.reserveAccountId=b.accountId;payload.reserveKey=b.key;payload.reserveSourceType=b.sourceType||"";payload.reserveSourceId=b.sourceId||""}}
  return payload
}
function realizedTotalCents(entries){
  return entries.filter(f=>isFinanceRealized(f)).reduce((sum,f)=>sum+Math.round(Number(f.amount)*100),0)
}
function validateDebtPayment(payment,{excludeEntryId="",entries=[]}={}){
  if(payment.type!=="expense"||payment.sourceType!=="debt")return true;
  const debt=state.debts.find(d=>d.id===payment.sourceId);
  if(!debt){toast("Dívida não encontrada. Confira o vínculo da movimentação.","error");return false}
  // Na edição, o novo valor substitui o anterior. Previsões ainda não reduzem o saldo.
  const cents=value=>Math.round(Number(value)*100);
  const otherPaidCents=debtPayments(debt.id)
    .filter(f=>f.id!==excludeEntryId)
    .reduce((sum,f)=>sum+cents(f.amount),0);
  const limitCents=Math.max(0,cents(debt.registeredBalance)-otherPaidCents);
  if(cents(payment.amount)>limitCents){
    toast(`O valor máximo para este pagamento é ${money(limitCents/100)}.`,"error");
    return false
  }
  // Uma série pode registrar várias saídas pagas de uma só vez.
  if(entries.length>1){
    const paidNowCents=realizedTotalCents(entries);
    if(paidNowCents>limitCents){
      toast(`As saídas pagas somam ${money(paidNowCents/100)} e o saldo da dívida é ${money(limitCents/100)}.`,"error");
      return false
    }
  }
  return true
}
function validateReserveChange(entry,replacement=null){
  if(entry.type!=="reserve")return true;
  // Use a mesma identificação de conta, finalidade e vínculo dos saldos exibidos.
  const [original]=reserveBuckets([entry]);
  if(!original)return true; // Um aporte previsto ainda não financia despesas.
  const updated=replacement?.type==="reserve"?reserveBucketByKey(original.key,[replacement]):null;
  const keptCents=Math.round((updated?.allocated||0)*100);
  if(keptCents>=Math.round(original.allocated*100))return true;

  // O saldo exibido nunca é negativo. Compare o uso com os demais aportes em centavos.
  const others=reserveBucketByKey(original.key,state.finance.filter(f=>f.id!==entry.id));
  if(!others)return true;
  const minimumCents=Math.round(others.used*100)-Math.round(others.allocated*100);
  if(keptCents>=minimumCents)return true;
  toast(`A reserva “${original.target}” já cobriu ${money(others.used)} em despesas. Mantenha pelo menos ${money(minimumCents/100)} neste aporte ou desvincule as despesas.`,"error");
  return false
}
function validateReserveUse(payload,{excludeEntryId="",entries=[]}={}){
  if(payload.status==="planned"||!hasExpenseReserve(payload))return true;
  if(!payload.reserveTarget){
    toast("Reserva incompleta. Edite a saída e selecione a reserva ou escolha “Não usar reserva”.","error");
    return false
  }
  const available=reserveAvailableForKey(expenseReserveKey(payload),excludeEntryId);
  // Na recorrência o valor informado é por ocorrência. Só as saídas pagas consomem a reserva agora.
  const recurring=entries[0]?.nature==="recurring";
  const requiredCents=recurring?realizedTotalCents(entries):Math.round(payload.amount*100);
  if(requiredCents<=Math.round(available*100))return true;
  toast(recurring
    ?`As saídas pagas da série somam ${money(requiredCents/100)}. A reserva “${payload.reserveTarget}” tem ${money(available)} disponíveis.`
    :`Essa reserva tem apenas ${money(available)} disponíveis.`,"error");
  return false
}
function validateFinancePayload(payload,excludeEntryId=""){
  if(payload.type==="transfer"){
    if(!payload.accountId||!payload.toAccountId){toast("Escolha a conta de origem e a conta de destino.","error");return false}
    if(payload.accountId===payload.toAccountId){toast("A conta de origem e destino precisam ser diferentes.","error");return false}
  }
  if(payload.type==="reserve"&&$("#fSourceType").value!=="manual"&&!$("#fSourceId").value){toast("Selecione a qual item esta reserva será vinculada.","error");return false}
  if(payload.type==="reserve"&&!payload.reserveTarget){toast("Informe a finalidade da reserva.","error");return false}
  if(payload.type==="expense"&&$("#fSourceType").value==="debt"&&!$("#fSourceId").value){toast("Selecione qual dívida será paga.","error");return false}
  if(excludeEntryId&&!validateDebtPayment(payload,{excludeEntryId}))return false;
  if(payload.type==="expense"&&$("#fUseReserveTarget").value&&!payload.reserveUse){
    toast("Reserva indisponível. Selecione outra ou escolha “Não usar reserva”.","error");return false
  }
  return !excludeEntryId||validateReserveUse(payload,{excludeEntryId})
}
function financeOccurrenceStatus(requested,date){return requested==="planned"||String(date||"")>today()?"planned":"completed"}
function makeFinanceEntry(payload,extra={}){return {id:uid("fin"),...payload,...extra,createdAt:new Date().toISOString()}}
function financeAffectedProjectIds(f){return [...new Set([f?.sourceType==="project"?f.sourceId:"",f?.reserveSourceType==="project"?f.reserveSourceId:""].filter(Boolean))]}

// Calcule os vínculos em cópias. Uma falha no lançamento não pode alterar saldos nem o histórico.
function financialLinks(finance,affected){
  const debtIds=new Set(affected.filter(f=>f.sourceType==="debt").map(f=>f.sourceId));
  const projectIds=new Set(affected.flatMap(financeAffectedProjectIds));
  const debts=state.debts.filter(d=>debtIds.has(d.id)).map(d=>{
    const next={...d};
    recomputeDebtFromFinance(next,finance);
    return next
  });
  const projects=state.projects.filter(p=>projectIds.has(p.id)).map(p=>{
    const next={...p,progressHistory:(p.progressHistory||[]).map(item=>({...item})),updatedAt:new Date().toISOString()};
    recordProjectSnapshot(next,finance);
    return next
  });
  return {debts,projects}
}

function financialWriteError(error,kind,removing){
  if(error?.uncertain){
    financialReloadRequired=true;
    toast("Sem confirmação do servidor. Reconecte e recarregue a página antes de repetir a operação.","error")
  }else if(error?.code==="PGRST301"||error?.code==="PGRST303"||error?.status===401){
    toast("Sessão expirada. Entre novamente e confira os lançamentos.","error")
  }else if(error?.code==="42501"){
    toast(`Não foi possível ${removing?"excluir":"salvar"}. Confira sua sessão e as permissões de acesso.`,"error")
  }else if(kind==="debts"&&["42P01","PGRST205"].includes(error?.code)){
    toast("A tabela de dívidas não foi encontrada. Confira a migração de dívidas no Supabase.","error")
  }else{
    const advice=Backend.mode==="local"?"Confira o espaço livre do navegador.":"Confira a conexão e tente novamente.";
    toast(`Não foi possível ${removing?"excluir":"salvar"}. ${advice}`,"error")
  }
}

let financialWritePending=false,financialReloadRequired=false;
async function saveFinancialChange(kind,entries,{previous=null,modal="",message=""}={}){
  if(financialReloadRequired){toast("Recarregue a página e confira os lançamentos antes de continuar.","error");return false}
  if(financialWritePending){toast("Aguarde a gravação em andamento.","info");return false}
  financialWritePending=true;
  const dialog=modal&&$("#"+modal);
  const previousFocus=document.activeElement;
  if(dialog)dialog.inert=true;
  let savedOnServer=false;
  try{
    const next=previous
      ?state[kind].flatMap(item=>item.id===previous.id?entries:[item])
      :kind==="accounts"?[...state[kind],...entries]:[...entries,...state[kind]];
    if(Backend.mode==="supabase"){
      await Backend.writeFinancialRows(user,tableMap[kind],entries,previous);
      savedOnServer=true;
      state[kind]=next
    }

    // Ler os vínculos só depois da resposta preserva edições feitas durante o envio.
    const changes={[kind]:next};
    const links=kind==="finance"?financialLinks(next,previous?[previous,...entries]:entries):{};
    const linked=Object.entries(links).filter(([,rows])=>rows.length);
    for(const [key,rows] of linked){
      changes[key]=state[key].map(item=>rows.find(row=>row.id===item.id)||item)
    }
    if(Backend.mode==="local")await Backend.saveState(user,{...state,...changes});
    Object.assign(state,changes);

    if(savedOnServer&&linked.length){
      const results=await Promise.allSettled(linked.map(([key,rows])=>
        Backend.upsertEntity(user,tableMap[key],rows.length===1?rows[0]:rows)
      ));
      const failed=results.find(result=>result.status==="rejected");
      if(failed)throw failed.reason
    }
    if(message)toast(message);
    return true
  }catch(error){
    if(savedOnServer){
      toast(`Movimentação ${entries.length?"salva":"excluída"}. Falha ao atualizar os dados vinculados. Confira os saldos sem repetir a operação.`,"error");
      return true
    }
    financialWriteError(error,kind,!entries.length);
    return false
  }finally{
    if(dialog){
      dialog.inert=false;
      if(dialog.contains(previousFocus))previousFocus.focus({preventScroll:true})
    }
    financialWritePending=false
  }
}
function splitInstallmentCents(totalCents,count){
  // Cada centavo que sobra na divisão vai para uma das primeiras parcelas.
  const baseCents=Math.floor(totalCents/count),extraCents=totalCents%count;
  return Array.from({length:count},(_,i)=>baseCents+(i<extraCents?1:0))
}
async function saveFinanceEntry(e){
  e.preventDefault();const amount=parseMoney($("#fAmount").value),description=$("#fDescription").value.trim(),date=$("#fDate").value||today();if(amount<=0||!description){toast("Informe uma descrição e um valor válido.","error");return}
  const payload=financeFormPayload(amount,description,date);if(!validateFinancePayload(payload,editingFinanceId||""))return;
  if(editingFinanceId){
    const f=state.finance.find(x=>x.id===editingFinanceId);
    if(!f||!validateReserveChange(f,payload))return;
    // Adiar um gasto não pode debitar a reserva automaticamente no vencimento.
    if(payload.reserveUse)payload.status=financeOccurrenceStatus(payload.status,date);
    const updated={...f,...payload,updatedAt:new Date().toISOString()};
    for(const key of ["reserveUse","reserveAccountId","reserveKey","reserveSourceType","reserveSourceId","reserveTarget","reserveGoal"]){
      if(!(key in payload))delete updated[key]
    }
    if(!await saveFinancialChange("finance",[updated],{previous:f,modal:"financeModal",message:"Movimentação atualizada."}))return;
    editingFinanceId=null;closeModal("financeModal");renderAll();return
  }
  const type=payload.type,nature=type==="transfer"?"single":$("#fNature").value,installments=type==="expense"?Math.max(1,Number($("#fInstallments").value||1)):1,recurring=$("#fRecurring").value,repeatCount=Math.max(2,Math.min(60,Number($("#fRepeatCount").value||12))),entries=[];
  if(nature==="recurring"){
    const groupId=uid("rec");for(let i=0;i<repeatCount;i++){const occurrenceDate=recurring==="weekly"?addDays(date,i*7):recurring==="yearly"?addYears(date,i):addMonths(date,i);entries.push(makeFinanceEntry({...payload,date:occurrenceDate,status:financeOccurrenceStatus(payload.status,occurrenceDate)},{groupId,recurring,occurrence:i+1,occurrences:repeatCount,nature:"recurring"}))}
  }else if(installments>1){
    const totalCents=Math.round(payload.amount*100);
    if(!Number.isSafeInteger(totalCents)){toast("Valor muito alto para parcelar com precisão.","error");return}
    if(totalCents<installments){toast("Reduza o número de parcelas. Cada parcela deve ter pelo menos R$ 0,01.","error");return}
    const parts=splitInstallmentCents(totalCents,installments),groupId=uid("grp");
    for(let i=0;i<installments;i++){
      const occurrenceDate=addMonths(date,i);
      entries.push(makeFinanceEntry({
        ...payload,amount:parts[i]/100,description:`${description} (${i+1}/${installments})`,
        date:occurrenceDate,status:financeOccurrenceStatus(payload.status,occurrenceDate)
      },{groupId,installment:i+1,installments,nature:"single"}))
    }
  }else entries.push(makeFinanceEntry({...payload,status:financeOccurrenceStatus(payload.status,date)},{nature:"single"}));
  if(!validateReserveUse(payload,{entries})||!validateDebtPayment(payload,{entries}))return;
  const message=entries.length>1?`${entries.length} movimentações criadas.`:"Movimentação salva.";
  if(!await saveFinancialChange("finance",entries,{modal:"financeModal",message}))return;
  closeModal("financeModal");renderAll()
}
function filteredFinance(){
  const q=$("#finSearch").value.toLowerCase(),type=$("#finType").value,cat=$("#finCategory").value,acc=$("#finAccount").value,nature=$("#finNature").value,status=$("#finStatus")?.value||"",month=$("#finMonth").value;
  return state.finance.filter(f=>(!q||`${f.description} ${f.category} ${financeSourceLabel(f)} ${f.reserveTarget||""}`.toLowerCase().includes(q))&&(!type||f.type===type)&&(!cat||f.category===cat)&&(!acc||f.accountId===acc||f.toAccountId===acc)&&(!nature||(nature==="recurring"?!!f.recurring:!f.recurring))&&(!status||(status==="planned"?f.status==="planned":f.status!=="planned"))&&(!month||monthKey(f.date)===month))
}
function financeSourceLabel(f){
  if(f.type==="transfer")return "Entre contas";
  if(f.sourceType==="project"){const p=state.projects.find(p=>p.id===f.sourceId);const kind=f.linkKind==="study"?"Estudos":f.linkKind==="travel"?"Viagem":"Projeto";return `${kind}: ${p?.name||"removido"}`}
  if(f.sourceType==="pet")return "Animal: "+(state.pets.find(p=>p.id===f.sourceId)?.name||"removido");
  if(f.sourceType==="vehicle")return "Veículo: "+(state.vehicles.find(v=>v.id===f.sourceId)?.name||"removido");
  if(f.sourceType==="book")return "Livro: "+(state.books.find(b=>b.id===f.sourceId)?.title||"removido");
  if(f.sourceType==="debt")return "Dívida: "+(state.debts.find(d=>d.id===f.sourceId)?.name||state.debts.find(d=>d.id===f.sourceId)?.creditor||"removida");
  if(f.type==="reserve"&&f.reserveTarget)return "Reserva: "+f.reserveTarget;
  if(hasExpenseReserve(f)&&f.reserveTarget)return "Reserva: "+f.reserveTarget;
  return "Geral"
}
function financeAccountLabel(f){
  const from=state.accounts.find(a=>a.id===f.accountId)?.name||"—";
  if(f.type==="transfer"){const to=state.accounts.find(a=>a.id===f.toAccountId)?.name||"—";return `${from} → ${to}`}
  return from
}
function bindListFilters(panel,prefix,render){
  const filters=$(panel),toggle=$("#show"+prefix+"Filters"),search=filters.querySelector("input");
  function showFilters(visible){
    filters.classList.toggle("hidden",!visible);
    toggle.setAttribute("aria-expanded",String(visible));
    (visible?search:toggle).focus()
  }
  toggle.onclick=()=>showFilters(filters.classList.contains("hidden"));
  $("#close"+prefix+"Filters").onclick=()=>showFilters(false);
  filters.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&(event.target!==search||!search.value))showFilters(false)
  });
  filters.addEventListener("input",render);
  $("#clear"+prefix+"Filters").onclick=$("#remove"+prefix+"Filters").onclick=()=>{
    for(const field of filters.querySelectorAll("input,select"))field.value="";
    render();
    (filters.classList.contains("hidden")?toggle:search).focus()
  }
}
function filterLabels(panel){
  return [...panel.querySelectorAll("input,select")].filter(el=>el.value).map(el=>{
    if(el.id==="finMonth")return monthLabel(el.value);
    return el.selectedOptions?el.selectedOptions[0].textContent:`“${el.value}”`
  })
}
function bindFinancePanel(){
  bindBalance("#toggleFinanceBalance","#financeAmounts","#financeBalanceHidden");
  bindListFilters("#financeFilters","Fin",renderLedger);
  bindListFilters("#debtFilters","Debt",renderDebtList);
  $("#debtsGrid").addEventListener("click",handleDebtAction);
  $("#goAccounts").onclick=()=>{
    $("#accountsTitle").focus({preventScroll:true});
    $("#accountsTitle").scrollIntoView({block:"center"})
  };
  $("#addReserve").onclick=()=>{
    openFinanceModal();
    $("#fType").value="reserve";
    updateFinanceFormUi()
  };
  $("#financeRows").addEventListener("click",async event=>{
    const action=event.target.closest("[data-entry-action]");
    if(!action)return;
    const row=action.closest("[data-entry-id]"),id=row.dataset.entryId;
    if(action.dataset.entryAction==="edit")return editFinance(id);
    const index=[...row.parentElement.children].indexOf(row);
    if(action.dataset.entryAction==="confirm")await realizeFinance(id);
    if(action.dataset.entryAction==="delete")await deleteFinance(id);
    if(document.activeElement===document.body&&$("#finance").classList.contains("active")){
      const rows=$("#financeRows").children;
      ((rows[index]||rows[rows.length-1])?.querySelector("summary")||$("#showFinFilters")).focus()
    }
  })
}

function renderReserveGoals(){
  const buckets=reserveBuckets().filter(b=>b.allocated>0.009||b.used>0.009).sort((a,b)=>b.balance-a.balance);
  $("#reserveGoalsGrid").innerHTML=buckets.map(b=>{
    const account=state.accounts.find(a=>a.id===b.accountId)?.name||"Sem conta específica";
    const progress=b.goal>0?Math.min(100,Math.round(b.balance/b.goal*100)):0;
    return `<article class="overview-panel">
      <div class="overview-pair"><h3>${esc(b.target)}</h3><b>${money(b.balance)}</b></div>
      <small>${esc(account)}</small>
      ${b.goal>0?overviewBar(progress)+`<p>${progress}% da meta de ${money(b.goal)}</p>`:""}
      <p>Aportes de ${money(b.allocated)} · Uso de ${money(b.used)}</p>
    </article>`
  }).join("")||overviewEmpty("Nenhuma reserva realizada. Use + Reserva para separar um valor.")
}

function renderFinance(){
  $("#accountsStrip").innerHTML=state.accounts.map(a=>{
    const total=accountBalance(a),reserved=reservedBalanceForAccount(a.id);
    const color=/^#[0-9a-f]{6}$/i.test(a.color)?a.color:"var(--accent)";
    return `<div class="overview-summary">
      <div class="overview-pair"><b><span class="account-color" style="background:${color}"></span>${esc(a.name)} <span class="account-type">· ${esc(a.type)}</span></b><b class="account-amount">${money(total)}</b></div>
      <small class="account-amount">${reserved>0.009?`${money(availableBalance(a))} disponível · ${money(reserved)} em reservas`:"Saldo disponível"}</small>
    </div>`
  }).join("")||overviewEmpty("Nenhuma conta cadastrada. Você pode registrar movimentações sem uma conta específica.");
  renderBalance("#finAvailable","#finBalance","#finReserve");
  renderReserveGoals();
  renderLedger();
  renderDebts()
}

function renderLedger(){
  const entries=filteredFinance().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
  const totals=financeTotals(entries);
  $("#finIncome").textContent=money(totals.income);
  $("#finExpense").textContent=money(totals.expense);
  const active=filterLabels($("#financeFilters"));
  const month=$("#finMonth").value;
  const months=new Set(entries.map(f=>monthKey(f.date)));
  const period=month||(months.size===1?monthKey(entries[0].date):"");
  $("#finPeriod").textContent=period?monthLabel(period):"Todos os meses";
  $("#finPeriodScope").textContent=active.length?"Realizado no filtro":"Realizado no período";
  $("#finApplied").classList.toggle("hidden",!active.length);
  $("#finFilterSummary").textContent=active.join(" · ");
  const count=entries.length+(entries.length===1?" registro":" registros");
  $("#financeCount").textContent=count;
  $("#closeFinFilters").textContent="Ver "+count;
  const empty=active.length?"Nenhuma movimentação com estes filtros.":"Nenhuma movimentação ainda. Registre a primeira com + Movimentação.";
  $("#financeRows").innerHTML=entries.map(financeItem).join("")||`<li class="overview-empty">${empty}</li>`;
  renderMoneyCharts(entries,$("#financePieChart"),$("#financeLineChart"),false)
}

function financeItem(f){
  const planned=f.status==="planned",realized=isFinanceRealized(f);
  const sign=!realized?"":f.type==="income"?"+ ":f.type==="expense"?"− ":"";
  const icon=!realized?"clock":["income","expense","transfer","reserve"].includes(f.type)?f.type:"finance";
  const date=localDate(f.date);
  const short=date?date.toLocaleDateString("pt-BR",{day:"2-digit",month:"short",...(date.getFullYear()!==new Date().getFullYear()?{year:"numeric"}:{})}).replace(" de "," ").replace(".",""):"Sem data";
  const status=planned||realized?financeStatusLabel(f):"Data futura";
  const recurring=f.recurring==="weekly"?"Semanal":f.recurring==="yearly"?"Anual":f.recurring?"Mensal":"Avulsa";
  const source=financeSourceLabel(f);
  const reserve=f.reserveTarget&&source!=="Reserva: "+f.reserveTarget;
  return `<li data-entry-id="${esc(f.id)}">
    <details>
      <summary>
        <span class="finance-mark">${overviewIcon(icon)}</span>
        <span class="finance-label"><b>${esc(f.description||financeTypeLabel(f.type))}</b><small>${esc(short)} · ${esc(status)}</small></span>
        <strong class="${realized&&f.type==="income"?"finance-credit":""}">${sign}${money(f.amount)}</strong>
        ${overviewIcon("next")}
      </summary>
      <div class="finance-details">
        <dl>
          <div><dt>Data</dt><dd>${esc(dateBR(f.date))}</dd></div>
          <div><dt>Tipo</dt><dd>${financeTypeLabel(f.type)} · ${recurring}</dd></div>
          <div><dt>Conta</dt><dd>${esc(financeAccountLabel(f))}</dd></div>
          <div><dt>Categoria</dt><dd>${esc(f.category||"—")}</dd></div>
          <div><dt>Origem</dt><dd>${esc(source)}</dd></div>
          ${reserve?`<div><dt>Reserva</dt><dd>${esc(f.reserveTarget)}</dd></div>`:""}
          ${f.note?`<div><dt>Observação</dt><dd>${esc(f.note)}</dd></div>`:""}
        </dl>
        <div class="entry-actions">
          ${planned?'<button class="btn primary" data-entry-action="confirm">Confirmar</button>':""}
          <button class="btn ghost" data-entry-action="edit" aria-haspopup="dialog">Editar</button>
          <button class="btn ghost" data-entry-action="delete">Excluir</button>
        </div>
      </div>
    </details>
  </li>`
}
async function realizeFinance(id){
  const f=state.finance.find(x=>x.id===id);if(!f||f.status!=="planned")return;
  if(!validateDebtPayment(f)||!validateReserveUse({...f,status:"completed"}))return;
  const updated={...f,date:f.date>today()?today():f.date,status:"completed",updatedAt:new Date().toISOString()};
  if(await saveFinancialChange("finance",[updated],{previous:f,message:`${financeTypeLabel(f.type)} confirmada.`}))renderAll()
}
async function deleteFinance(id,question="Excluir esta movimentação?"){
  const old=state.finance.find(f=>f.id===id);
  if(!old||!validateReserveChange(old)||!confirm(question))return false;
  if(!await saveFinancialChange("finance",[],{previous:old,message:"Movimentação excluída."}))return false;
  renderAll();
  return true
}

/* DEBTS */
function debtPayments(id,includePlanned=false,finance=state.finance){
  return finance.filter(f=>f.type==="expense"&&f.sourceType==="debt"&&f.sourceId===id&&(includePlanned||isFinanceRealized(f)))
}
function debtPaymentAmount(id,finance){return debtPayments(id,false,finance).reduce((a,f)=>a+Number(f.amount||0),0)}
function debtEquivalentInstallments(d,amount){
  const installment=Number(d.installmentAmount||0);
  if(installment<=0)return 0;
  const count=Number(d.totalInstallments||0)-Number(d.paidInstallmentsBase||0);
  const totalCents=Math.round(Number(d.registeredBalance)*100);
  // Só aplique a divisão quando a parcela cadastrada corresponder à primeira do plano.
  if(Number.isInteger(count)&&count>1&&count<=600&&totalCents>=count&&totalCents%count!==0
      &&Math.ceil(totalCents/count)===Math.round(installment*100)){
    let paidCents=Math.round(Number(amount||0)*100),completed=0;
    for(const part of splitInstallmentCents(totalCents,count)){
      if(paidCents<part)break;
      paidCents-=part;
      completed++
    }
    return completed
  }
  return Math.max(0,Math.floor((Number(amount||0)+0.009)/installment))
}
function ensureDebtBaseline(d){
  if(d.registeredBalance!==undefined&&d.registeredBalance!==null)return;
  const paid=debtPaymentAmount(d.id),equiv=debtEquivalentInstallments(d,paid);
  d.registeredBalance=Number((Number(d.balance||0)+paid).toFixed(2));
  d.paidInstallmentsBase=Math.max(0,Number(d.paidInstallments||0)-equiv);
  d.baseNextDueDate=d.nextDueDate?addMonths(d.nextDueDate,-equiv):""
}
function recomputeDebtFromFinance(d,finance){
  ensureDebtBaseline(d);
  const paid=debtPaymentAmount(d.id,finance),equiv=debtEquivalentInstallments(d,paid),total=Number(d.totalInstallments||0),wasRenegotiated=d.status==="Renegociada";
  d.balance=Number(Math.max(0,Number(d.registeredBalance||0)-paid).toFixed(2));
  d.paidInstallments=total?Math.min(total,Math.max(0,Number(d.paidInstallmentsBase||0)+equiv)):Math.max(0,Number(d.paidInstallmentsBase||0)+equiv);
  if(d.balance<=0){d.balance=0;d.status="Quitada";d.nextDueDate="";if(!d.estimatedEndDate)d.estimatedEndDate=today()}
  else{if(d.baseNextDueDate)d.nextDueDate=addMonths(d.baseNextDueDate,equiv);d.status=wasRenegotiated?"Renegociada":(d.nextDueDate&&d.nextDueDate<today()?"Atrasada":"Em dia")}
  d.updatedAt=new Date().toISOString()
}
function openFinanceSection(section="movements"){
  const tabs=$$("#financeSectionTabs [data-finance-section]");
  if(!tabs.some(b=>b.dataset.financeSection===section))return;
  for(const button of tabs){
    const active=button.dataset.financeSection===section;
    setActive(button,active);
    document.getElementById(button.getAttribute("aria-controls")).classList.toggle("hidden",!active)
  }
  $("#newDebt").classList.toggle("hidden",section!=="debts");
  $("#newMovement").classList.toggle("hidden",section==="debts");
  if(section==="debts")renderDebts()
}
function debtEffectiveStatus(d){if(Number(d.balance||0)<=0||d.status==="Quitada")return "Quitada";if(d.status==="Renegociada")return "Renegociada";if(d.nextDueDate&&d.nextDueDate<today())return "Atrasada";return d.status||"Em dia"}
function debtProgress(d){const original=Math.max(0,Number(d.originalAmount||0)),balance=Math.max(0,Number(d.balance||0));if(!original)return balance<=0?100:0;return Math.max(0,Math.min(100,Math.round((original-balance)/original*100)))}
function priorityLabel(p){return p==="high"?"Alta":p==="low"?"Baixa":"Média"}
function openDebtModal(id=""){
  const form=$("#debtForm"),modal=$("#debtModal");
  if(!form||!modal){console.error("Frontier: modal de dívida não encontrado na página.");toast("Não foi possível abrir o cadastro de dívida. Atualize a página.","error");return}
  editingDebtId=id||null;form.reset();fillDebtAccountSelects();$("#debtModalTitle").textContent=id?"Editar dívida":"Nova dívida";$("#debtSubmitBtn").textContent=id?"Salvar alterações":"Salvar dívida";$("#debtPriority").value="medium";$("#debtStatus").value="Em dia";$("#debtOriginal").value=money(0);$("#debtBalance").value=money(0);$("#debtInstallmentAmount").value=money(0);
  if(id){const d=state.debts.find(x=>x.id===id);if(!d)return;$("#debtCreditor").value=d.creditor||"";$("#debtName").value=d.name||"";$("#debtOriginal").value=money(d.originalAmount);$("#debtBalance").value=money(d.balance);$("#debtInstallments").value=Number(d.totalInstallments||0);$("#debtPaidInstallments").value=Number(d.paidInstallments||0);$("#debtInstallmentAmount").value=money(d.installmentAmount);$("#debtNextDate").value=d.nextDueDate||"";$("#debtInterest").value=d.interestRate||"";$("#debtAccount").value=d.accountId||"";$("#debtStatus").value=d.status||"Em dia";$("#debtPriority").value=d.priority||"medium";$("#debtEndDate").value=d.estimatedEndDate||"";$("#debtNote").value=d.note||""}
  openModal("debtModal")
}
function editDebt(id){openDebtModal(id)}
async function saveDebt(e){
  e.preventDefault();const creditor=$("#debtCreditor").value.trim(),name=$("#debtName").value.trim(),originalAmount=parseMoney($("#debtOriginal").value),balance=parseMoney($("#debtBalance").value);if(!creditor||!name||originalAmount<0||balance<0){toast("Preencha credor, descrição e valores válidos.","error");return}
  const totalInstallments=Math.max(0,Number($("#debtInstallments").value||0)),paidInstallments=Math.max(0,Number($("#debtPaidInstallments").value||0)),installmentAmount=Number(parseMoney($("#debtInstallmentAmount").value).toFixed(2)),nextDueDate=$("#debtNextDate").value;
  const base={creditor,name,originalAmount:Number(originalAmount.toFixed(2)),totalInstallments,installmentAmount,nextDueDate,interestRate:Math.max(0,Number($("#debtInterest").value||0)),accountId:$("#debtAccount").value,status:balance<=0?"Quitada":$("#debtStatus").value,priority:$("#debtPriority").value,estimatedEndDate:$("#debtEndDate").value,note:$("#debtNote").value.trim(),updatedAt:new Date().toISOString()};
  const previous=editingDebtId?state.debts.find(x=>x.id===editingDebtId):null;
  if(editingDebtId&&!previous)return;
  let d;
  if(previous){
    const paid=debtPaymentAmount(previous.id),equiv=debtEquivalentInstallments({...previous,installmentAmount},paid);
    d={...previous,...base,registeredBalance:Number((balance+paid).toFixed(2)),paidInstallmentsBase:Math.max(0,paidInstallments-equiv),baseNextDueDate:nextDueDate?addMonths(nextDueDate,-equiv):"",balance:Number(balance.toFixed(2)),paidInstallments};
    recomputeDebtFromFinance(d)
  }else{
    d={id:uid("debt"),...base,balance:Number(balance.toFixed(2)),paidInstallments,registeredBalance:Number(balance.toFixed(2)),paidInstallmentsBase:paidInstallments,baseNextDueDate:nextDueDate,createdAt:new Date().toISOString()}
  }
  const message=previous?"Dívida atualizada.":"Dívida cadastrada.";
  if(!await saveFinancialChange("debts",[d],{previous,modal:"debtModal",message}))return;
  editingDebtId=null;closeModal("debtModal");renderAll();openFinanceSection("debts")
}
function filteredDebts(){const q=($("#debtSearch")?.value||"").toLowerCase(),status=$("#debtStatusFilter")?.value||"",priority=$("#debtPriorityFilter")?.value||"";return state.debts.filter(d=>(!q||`${d.creditor||""} ${d.name||""} ${d.note||""}`.toLowerCase().includes(q))&&(!status||debtEffectiveStatus(d)===status)&&(!priority||d.priority===priority))}
function debtDueAmount(d){
  return Math.min(Number(d.installmentAmount||d.balance||0),Number(d.balance||0))
}
function debtDueLabel(d){
  const days=daysUntil(d.nextDueDate);
  if(days===null)return "Sem vencimento";
  if(days<0)return "Em atraso";
  return days===0?"Vence hoje":days===1?"Vence amanhã":"Vencimento"
}
function debtByDate(a,b){
  return (a.nextDueDate||"9999-12-31").localeCompare(b.nextDueDate||"9999-12-31")
}

function renderDebts(){
  // O resumo considera todas as dívidas ativas, mesmo com a lista filtrada.
  const active=state.debts.filter(d=>debtEffectiveStatus(d)!=="Quitada").sort(debtByDate);
  const outstanding=active.reduce((a,d)=>a+Number(d.balance||0),0);
  const monthly=active.reduce((a,d)=>a+Number(d.installmentAmount||0),0);
  const overdue=active.filter(d=>debtEffectiveStatus(d)==="Atrasada").length;
  const next=active.find(d=>d.nextDueDate);
  renderBalanceAmount("#debtOutstanding",outstanding);
  $("#debtMonthly").textContent=money(monthly);
  $("#debtActive").textContent=active.length;
  $("#debtActiveUnit").textContent=active.length===1?"dívida ativa":"dívidas ativas";
  $("#debtActiveSub").textContent=overdue===1?"1 dívida em atraso":`${overdue} dívidas em atraso`;
  $("#debtActiveSub").classList.toggle("hidden",!overdue);
  $("#debtTabBadge").textContent=active.length;
  $("#debtTabBadge").classList.toggle("hidden",!active.length);
  $("#debtNextTitle").textContent=next&&daysUntil(next.nextDueDate)<0?"Vencimento em atraso":"Próximo vencimento";
  $("#debtNext").classList.toggle("hidden",!next);
  $("#debtNoDate").classList.toggle("hidden",!!next);
  $("#debtNextDue").textContent=next?dateBR(next.nextDueDate):"—";
  $("#debtNextDueSub").textContent=next?[next.name,next.creditor].filter(Boolean).join(" · "):"";
  $("#debtNextAmount").textContent=next?money(debtDueAmount(next)):"";
  $("#debtNext").onclick=next?()=>goDebt(next.id):null;
  renderDebtList()
}

function renderDebtList(){
  const matches=filteredDebts();
  const active=[],paid=[];
  for(const d of matches)(debtEffectiveStatus(d)==="Quitada"?paid:active).push(d);
  active.sort(debtByDate);
  const count=matches.length+(matches.length===1?" dívida":" dívidas");
  const filters=filterLabels($("#debtFilters"));
  $("#debtsTitle").textContent=active.length?"Em aberto":paid.length?"Quitadas":"Dívidas";
  $("#debtCount").textContent=count;
  $("#closeDebtFilters").textContent="Ver "+count;
  $("#debtApplied").classList.toggle("hidden",!filters.length);
  $("#debtFilterSummary").textContent=filters.join(" · ");
  const empty=filters.length?"Nenhuma dívida com estes filtros.":"Nenhuma dívida cadastrada. Use + Nova dívida para começar.";
  $("#debtsGrid").innerHTML=active.map(debtCard).join("")+
    (active.length&&paid.length?"<h2>Quitadas</h2>":"")+paid.map(debtCard).join("")||overviewEmpty(empty)
}

function debtCard(d){
  const status=debtEffectiveStatus(d),quit=status==="Quitada",progress=debtProgress(d);
  const name=esc(d.name||d.creditor),total=Number(d.totalInstallments||0);
  const paid=Math.min(total||Infinity,Number(d.paidInstallments||0)),remaining=total-paid;
  const last=debtPayments(d.id).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
  const interest=d.interestRate?Number(d.interestRate).toLocaleString("pt-BR")+"% a.m.":"";
  const due=debtDueLabel(d),amount=debtDueAmount(d);
  const showStatus=status==="Renegociada"||(status==="Atrasada"&&due!=="Em atraso");
  return `<article class="overview-panel debt-entry" id="debt-card-${esc(d.id)}" data-debt-id="${esc(d.id)}" tabindex="-1">
    <header>
      <h3>${name}</h3>
      <button class="finance-link" data-debt-action="details" title="Detalhes e ações" aria-controls="debt-extra-${esc(d.id)}" aria-expanded="false" aria-label="Detalhes e ações de ${name}">${overviewIcon("more")}</button>
    </header>
    <small>${esc(d.creditor)} · Prioridade ${priorityLabel(d.priority).toLowerCase()}${showStatus?" · "+esc(status):""}</small>
    <div class="debt-extra hidden" id="debt-extra-${esc(d.id)}">
      <p>${esc(status)} · Valor original ${money(d.originalAmount)}${interest?" · Juros de "+interest:""}</p>
      ${d.installmentAmount?`<p>Parcela de ${money(d.installmentAmount)}${remaining>0&&!quit?" · "+remaining+(remaining===1?" restante":" restantes"):""}</p>`:""}
      ${last?`<p>Último pagamento de ${money(last.amount)} em ${dateBR(last.date)}</p>`:""}
      ${d.estimatedEndDate?`<p>Previsão de quitação em ${dateBR(d.estimatedEndDate)}</p>`:""}
      ${d.note?`<p>${esc(d.note)}</p>`:""}
      <div class="debt-buttons">
        <button class="finance-link" data-debt-action="edit" aria-haspopup="dialog">Editar dívida</button>
        <button class="finance-link" data-debt-action="delete">Excluir dívida</button>
      </div>
    </div>
    ${overviewBar(progress)}
    <div class="overview-pair debt-progress-label">
      <span>${total?`${paid} de ${total} parcelas pagas`:"Pagamento por saldo"}</span><b>${progress}% pago</b>
    </div>
    <div class="debt-due">
      ${quit?`<b>Quitada</b>`:`<div><b class="${status==="Atrasada"||daysUntil(d.nextDueDate)<0?"late":""}">${due}</b>
      ${d.nextDueDate?`<small>${dateBR(d.nextDueDate)}</small>`:""}</div>
      <div><strong>${money(amount)}</strong><small>${amount===Number(d.balance)?"Saldo restante":"Saldo de "+money(d.balance)}</small></div>`}
    </div>
    <div class="debt-buttons">
      ${quit?"":'<button class="btn primary" data-debt-action="pay" aria-haspopup="dialog">Registrar pagamento</button>'}
      <button class="finance-link" data-debt-action="history" aria-haspopup="dialog">Histórico</button>
    </div>
  </article>`
}

function handleDebtAction(event){
  const button=event.target.closest("[data-debt-action]");
  if(!button)return;
  const id=button.closest("[data-debt-id]").dataset.debtId;
  switch(button.dataset.debtAction){
    case "pay":return openDebtPayment(id);
    case "history":return openDebtHistory(id);
    case "edit":return editDebt(id);
    case "delete":return deleteDebt(id);
    case "details":{
      const extra=document.getElementById(button.getAttribute("aria-controls"));
      button.setAttribute("aria-expanded",String(!extra.classList.toggle("hidden")));
      break
    }
  }
}
function openDebtPayment(id){
  const d=state.debts.find(x=>x.id===id);
  if(!d||debtEffectiveStatus(d)==="Quitada")return;
  payingDebtId=id;
  fillAccountSelects();
  $("#debtPaymentTitle").textContent=`Pagar — ${d.name||d.creditor}`;
  $("#debtPaymentSub").textContent=`Você pode pagar até ${money(d.balance)}, inclusive em partes.`;
  $("#debtPaymentAmount").value=money(debtDueAmount(d));
  $("#debtPaymentDate").value=today();
  $("#debtPaymentAccount").value=d.accountId||"";
  $("#debtPaymentNote").value="";
  openModal("debtPaymentModal")
}
async function saveDebtPayment(e){
  e.preventDefault();const d=state.debts.find(x=>x.id===payingDebtId);if(!d)return;const amount=parseMoney($("#debtPaymentAmount").value),date=$("#debtPaymentDate").value||today();if(amount<=0){toast("Informe o valor pago.","error");return}if(date>today()){toast("Para um pagamento futuro, crie uma saída prevista no Financeiro.","error");return}if(amount>Number(d.balance||0)+0.009){toast("O pagamento não pode ser maior que o saldo devedor.","error");return}
  const f={id:uid("fin"),type:"expense",amount:Number(amount.toFixed(2)),description:`Dívida — ${d.name||d.creditor}`,category:"Dívidas",date,status:"completed",accountId:$("#debtPaymentAccount").value||d.accountId||"",toAccountId:"",sourceType:"debt",sourceId:d.id,linkKind:"",note:$("#debtPaymentNote").value.trim(),nature:"single",createdAt:new Date().toISOString()};
  const message=f.amount>=d.balance?"Dívida quitada! 🎉":"Pagamento registrado e saldo devedor atualizado.";
  if(!await saveFinancialChange("finance",[f],{modal:"debtPaymentModal",message}))return;
  payingDebtId=null;closeModal("debtPaymentModal");renderAll();openFinanceSection("debts")
}
function openDebtHistory(id){
  const d=state.debts.find(x=>x.id===id);
  if(!d)return;
  const all=debtPayments(id,true).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const realized=all.filter(f=>isFinanceRealized(f)),total=realized.reduce((a,f)=>a+Number(f.amount||0),0);
  const planned=all.filter(f=>f.status==="planned").reduce((a,f)=>a+Number(f.amount||0),0);
  $("#debtHistoryTitle").textContent=d.name||d.creditor;
  $("#debtHistorySub").textContent=`${d.creditor} · Histórico da dívida`;
  const body=$("#debtHistoryBody");
  body.dataset.debtId=id;
  body.innerHTML=`<dl>
    <div><dt>Saldo devedor</dt><dd>${money(d.balance)}</dd></div>
    <div><dt>Progresso</dt><dd>${debtProgress(d)}%${d.totalInstallments?` <small>· ${d.paidInstallments||0}/${d.totalInstallments} parcelas</small>`:""}</dd></div>
    <div><dt>Pago no Frontier</dt><dd>${money(total)}</dd></div>
    <div><dt>Previsto</dt><dd>${money(planned)}</dd></div>
  </dl>
  <h3>Pagamentos</h3>
  <p>${realized.length===1?"1 pagamento registrado":realized.length+" pagamentos registrados"}. Previsões não reduzem o saldo.</p>
  <ul>${all.map(f=>`<li data-payment-id="${esc(f.id)}">
    <div class="overview-pair"><b>${dateBR(f.date)} · ${esc(financeStatusLabel(f))}</b><strong>${money(f.amount)}</strong></div>
    <p>${esc(f.description)} · ${esc(financeAccountLabel(f))}</p>
    ${f.note?`<p>${esc(f.note)}</p>`:""}
    <div class="debt-buttons">
      <button type="button" data-edit-payment="${esc(f.id)}" aria-haspopup="dialog" aria-label="Editar ${f.status==="planned"?"previsão":"pagamento"} de ${money(f.amount)} (${dateBR(f.date)})">Editar</button>
      <button type="button" data-delete-payment="${esc(f.id)}" aria-label="Excluir ${f.status==="planned"?"previsão":"pagamento"} de ${money(f.amount)} (${dateBR(f.date)})">Excluir</button>
    </div>
  </li>`).join("")||"<li>Nenhuma movimentação vinculada.</li>"}</ul>`;
  openModal("debtHistoryModal")
}
function editDebtPaymentFinance(id){closeModal("debtHistoryModal");editFinance(id)}
async function handleDebtHistoryAction(event){
  const edit=event.target.closest("[data-edit-payment]");
  if(edit)return editDebtPaymentFinance(edit.dataset.editPayment);
  const button=event.target.closest("[data-delete-payment]");
  if(!button)return;
  const body=event.currentTarget,debtId=body.dataset.debtId;
  const payment=debtPayments(debtId,true).find(f=>f.id===button.dataset.deletePayment);
  if(!payment)return;
  const kind=payment.status==="planned"?"a saída prevista":"o pagamento";
  const question=`Excluir ${kind} de ${money(payment.amount)} (${dateBR(payment.date)})?\nA saída também será excluída de Finanças. A dívida será mantida.`;
  const actions=body.querySelectorAll(".debt-buttons button");
  actions.forEach(action=>action.disabled=true);
  try{
    const removed=await deleteFinance(payment.id,question);
    const sameHistory=body.dataset.debtId===debtId&&!$("#debtHistoryModal").classList.contains("hidden");
    if(sameHistory&&(removed||!button.isConnected)){
      openDebtHistory(debtId);
      $("#debtHistoryModal .close-btn").focus()
    }
  }finally{
    actions.forEach(action=>action.disabled=false)
  }
}
async function deleteDebt(id){
  const previous=state.debts.find(d=>d.id===id);
  if(!previous||!confirm("Excluir esta dívida? Os pagamentos já registrados continuarão no Financeiro."))return;
  if(!await saveFinancialChange("debts",[],{previous,message:"Dívida excluída."}))return;
  renderAll();openFinanceSection("debts")
}
function goDebt(id=""){
  if(id&&!filteredDebts().some(d=>d.id===id)){
    for(const field of $$("#debtFilters input,#debtFilters select"))field.value=""
  }
  $("#debtFilters").classList.add("hidden");
  $("#showDebtFilters").setAttribute("aria-expanded","false");
  openPage("finance");
  openFinanceSection("debts");
  const card=id&&document.getElementById(`debt-card-${id}`);
  if(card){
    card.tabIndex=-1;
    card.focus({preventScroll:true});
    card.scrollIntoView({block:"center"})
  }
}

/* CALENDAR */
function getCalendarEvents(){
  const list=[...state.calendar.map(x=>({...x,source:"manual"}))];
  state.projects.forEach(p=>{if(p.deadline)list.push({id:"pd_"+p.id,title:"Prazo: "+p.name,date:p.deadline,type:"Projeto",source:"project",deadlineProject:p});if(p.type==="travel"&&p.travel?.startDate)list.push({id:"ts_"+p.id,title:"Início: "+p.name,date:p.travel.startDate,type:"Viagem",source:"project"});if(p.type==="travel"&&p.travel?.endDate)list.push({id:"te_"+p.id,title:"Retorno: "+p.name,date:p.travel.endDate,type:"Viagem",source:"project"})});
  state.pets.forEach(p=>{(p.vaccines||[]).forEach((v,i)=>{if(v.nextDate)list.push({id:`vac_${p.id}_${i}`,title:`Vacina ${v.name} — ${p.name}`,date:v.nextDate,type:"Saúde",source:"pet"})});(p.visits||[]).forEach((v,i)=>{if(v.date)list.push({id:`visit_${p.id}_${i}`,title:`Veterinário — ${p.name}`,date:v.date,type:"Saúde",source:"pet"})})});
  state.vehicles.forEach(v=>{(v.maintenances||[]).forEach((m,i)=>{if(m.nextDate)list.push({id:`veh_${v.id}_${i}`,title:`Manutenção — ${v.name}: ${m.service}`,date:m.nextDate,type:"Veículo",source:"vehicle"})})});
  state.finance.filter(f=>f.status==="planned"&&f.date&&daysUntil(f.date)>=0&&f.sourceType!=="debt").forEach(f=>{const verb=f.type==="income"?"Receber":f.type==="expense"?"Pagar":f.type==="reserve"?"Reservar":"Transferir";list.push({id:"fin_"+f.id,title:`${verb}: ${f.description}`,date:f.date,type:"Financeiro",source:"finance",plannedAmount:f.amount})});
  state.debts.filter(d=>debtEffectiveStatus(d)!=="Quitada"&&d.nextDueDate).forEach(d=>list.push({id:"debt_"+d.id,title:`Parcela — ${d.name||d.creditor}`,date:d.nextDueDate,type:"Financeiro",source:"debt",debt:d}));
  return list.sort((a,b)=>String(a.date).localeCompare(String(b.date)))
}
function openCalendarModal(date=selectedCalendarDate||today()){editingCalendarId=null;$("#calendarModalTitle").textContent="Novo compromisso";$("#calendarSubmitBtn").textContent="Salvar";$("#calendarForm").reset();$("#calTitle").value="";$("#calDate").value=date||today();$("#calNote").value="";openModal("calendarModal")}
function editCalendarEvent(id){const ev=state.calendar.find(x=>x.id===id);if(!ev)return;editingCalendarId=id;$("#calendarModalTitle").textContent="Editar compromisso";$("#calendarSubmitBtn").textContent="Salvar alterações";$("#calTitle").value=ev.title||"";$("#calDate").value=ev.date||today();$("#calType").value=ev.type||"Compromisso";$("#calNote").value=ev.note||"";openModal("calendarModal")}
async function saveCalendarEvent(e){e.preventDefault();const title=$("#calTitle").value.trim(),date=$("#calDate").value;if(!title||!date)return;if(editingCalendarId){const ev=state.calendar.find(x=>x.id===editingCalendarId);if(!ev)return;Object.assign(ev,{title,date,type:$("#calType").value,note:$("#calNote").value.trim(),updatedAt:new Date().toISOString()});selectedCalendarDate=date;calendarCursor=new Date(localDate(date).getFullYear(),localDate(date).getMonth(),1);await persist("calendar",ev);editingCalendarId=null;closeModal("calendarModal");renderAll();toast("Compromisso atualizado.");return}const ev={id:uid("cal"),title,date,type:$("#calType").value,note:$("#calNote").value.trim(),createdAt:new Date().toISOString()};state.calendar.push(ev);selectedCalendarDate=ev.date;calendarCursor=new Date(localDate(ev.date).getFullYear(),localDate(ev.date).getMonth(),1);await persist("calendar",ev);closeModal("calendarModal");renderAll();toast("Compromisso salvo.")}
function selectCalendarDay(date){
  selectedCalendarDate=date;
  const d=localDate(date);if(d)calendarCursor=new Date(d.getFullYear(),d.getMonth(),1);
  const fromGrid=$("#calendarGrid").contains(document.activeElement);
  renderCalendar();
  if(fromGrid)$("#calendarGrid .selected")?.focus({preventScroll:true})
}
function openSelectedCalendarModal(){openCalendarModal(selectedCalendarDate||today())}
async function deleteCalendarEvent(id){
  const ev=state.calendar.find(x=>x.id===id);if(!ev||!confirm("Excluir este compromisso?"))return;
  state.calendar=state.calendar.filter(x=>x.id!==id);await removePersist("calendar",id);renderAll()
}
function renderSelectedCalendarDay(events){
  const date=selectedCalendarDate||today(),d=localDate(date),dayEvents=events.filter(e=>e.date===date);
  $("#calendarSelectedTitle").textContent=d?d.toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"long"}):"Dia selecionado";
  $("#calendarSelectedSubtitle").textContent=dayEvents.length?`${dayEvents.length} evento${dayEvents.length===1?"":"s"} nesta data.`:"Nenhum evento nesta data.";
  $("#calendarSelectedEvents").innerHTML=dayEvents.length?dayEvents.map(e=>`<div class="stack-item calendar-event-detail"><div><b>${esc(e.title)}</b><small>${esc(e.type||"Compromisso")}${e.note?" • "+esc(e.note):""}</small></div>${e.source==="manual"?`<div class="row-actions"><button class="icon-btn" aria-label="Editar compromisso: ${esc(e.title)}" title="Editar compromisso" onclick="Frontier.editCalendarEvent('${e.id}')">✎</button><button class="icon-btn danger-icon" aria-label="Excluir compromisso: ${esc(e.title)}" title="Excluir compromisso" onclick="Frontier.deleteCalendarEvent('${e.id}')">🗑</button></div>`:""}</div>`).join(""):'<div class="stack-item"><small>Dia livre. Use “+ Neste dia” para adicionar um compromisso.</small></div>'
}
function renderCalendar(){
  if(!selectedCalendarDate)selectedCalendarDate=today();
  const y=calendarCursor.getFullYear(),m=calendarCursor.getMonth(),first=new Date(y,m,1),weekMonday=appPrefs.week_start==="monday",offset=weekMonday?(first.getDay()+6)%7:first.getDay(),start=new Date(y,m,1-offset),events=getCalendarEvents();$("#calendarWeekHeader").innerHTML=(weekMonday?["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"]:["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"]).map(x=>`<span>${x}</span>`).join("");$("#calendarMonthTitle").textContent=new Date(y,m,1).toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
  let html="";
  for(let i=0;i<42;i++){
    const d=new Date(start);d.setDate(start.getDate()+i);
    const key=dateKeyLocal(d),dayEvents=events.filter(e=>e.date===key);
    const count=dayEvents.length,selected=key===selectedCalendarDate;
    const description=count===1?"1 evento":count+" eventos";
    const labels=dayEvents.slice(0,3).map(e=>`<span class="cal-dot">${esc(e.title)}</span>`).join("");
    const more=count>3?`<small class="cal-more">+${count-3}</small>`:"";
    html+=`<button type="button" class="cal-day ${d.getMonth()!==m?"muted-day":""} ${key===today()?"today":""} ${selected?"selected":""}" onclick="Frontier.selectCalendarDay('${key}')" aria-label="${d.toLocaleDateString('pt-BR')}" aria-description="${description}" aria-pressed="${selected}"><b>${d.getDate()}</b><span class="cal-events">${labels}${more}</span></button>`
  }
  $("#calendarGrid").innerHTML=html;
  renderSelectedCalendarDay(events);
  const upcoming=events.filter(e=>daysUntil(e.date)>=0).slice(0,12);$("#calendarUpcoming").innerHTML=upcoming.length?upcoming.map(e=>`<button class="stack-item calendar-upcoming-item" onclick="Frontier.selectCalendarDay('${e.date}')"><div><b>${esc(e.title)}</b><small>${dateBR(e.date)} • ${esc(e.type)}</small></div></button>`).join(""):'<div class="stack-item"><small>Nenhum evento futuro.</small></div>'
}

/* NOTES */
function openFolderModal(){$("#folderName").value="";openModal("folderModal")}
async function saveNoteFolder(e){e.preventDefault();const f={id:uid("folder"),name:$("#folderName").value.trim(),createdAt:new Date().toISOString()};state.noteFolders.push(f);await persist("noteFolders",f);closeModal("folderModal");renderNotes()}
async function newNote(){
  const n={id:uid("note"),title:"Nova nota",content:"",folderId:"",tags:[],color:"#c7895b",pinned:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};state.notes.unshift(n);activeNoteId=n.id;await persist("notes",n);renderNotes();openNote(n.id);openPage("notes")
}
function renderNotes(){
  $("#noteFolderFilter").innerHTML='<option value="">Todas as pastas</option>'+state.noteFolders.map(f=>`<option value="${f.id}">${esc(f.name)}</option>`).join("");
  $("#noteFolder").innerHTML='<option value="">Sem pasta</option>'+state.noteFolders.map(f=>`<option value="${f.id}">${esc(f.name)}</option>`).join("");
  const active=state.notes.find(x=>x.id===activeNoteId);if(active)$("#noteFolder").value=active.folderId||"";
  const q=$("#noteSearch").value.toLowerCase(),folder=$("#noteFolderFilter").value;const arr=[...state.notes].sort((a,b)=>(b.pinned-a.pinned)||new Date(b.updatedAt)-new Date(a.updatedAt)).filter(n=>(!folder||n.folderId===folder)&&(!q||`${n.title} ${stripHtml(n.content)} ${(n.tags||[]).join(" ")}`.toLowerCase().includes(q)));
  $("#notesList").innerHTML=arr.length?arr.map(n=>`<button type="button" class="note-list-item ${n.id===activeNoteId?"active":""}" style="border-left:3px solid ${n.color||"#c7895b"}" onclick="Frontier.openNote('${n.id}')"><b>${n.pinned?"📌 ":""}${esc(n.title||"Sem título")}</b><small>${esc(stripHtml(n.content).slice(0,58)||"Nota vazia")}</small></button>`).join(""):'<div class="muted">Nenhuma nota.</div>'
}
function openNote(id){
  const n=state.notes.find(x=>x.id===id);if(!n)return;
  const fromList=$("#notesList").contains(document.activeElement);
  activeNoteId=id;renderNotes();$("#noteEmpty").classList.add("hidden");$("#noteEditor").classList.remove("hidden");$("#noteTitle").value=n.title||"";
  if(fromList)$("#noteTitle").focus();
  $("#noteContent").innerHTML=n.content||"";$("#noteFolder").value=n.folderId||"";$("#noteTags").value=(n.tags||[]).join(", ");$("#noteColor").value=n.color||"#c7895b";$("#notePinBtn").setAttribute("aria-pressed",String(!!n.pinned));$("#notePinBtn").textContent=n.pinned?"📍":"📌";$("#noteUpdated").textContent="Atualizada "+new Date(n.updatedAt).toLocaleString("pt-BR")
}
function queueNoteSave(){clearTimeout(noteSaveTimer);$("#noteSaveStatus").textContent="Salvando...";noteSaveTimer=setTimeout(saveActiveNote,450)}
async function saveActiveNote(){const n=state.notes.find(x=>x.id===activeNoteId);if(!n)return;n.title=$("#noteTitle").value||"Sem título";n.content=$("#noteContent").innerHTML;n.folderId=$("#noteFolder").value;n.tags=$("#noteTags").value.split(",").map(x=>x.trim()).filter(Boolean);n.color=$("#noteColor").value;n.updatedAt=new Date().toISOString();await persist("notes",n);$("#noteSaveStatus").textContent="Salvo automaticamente";$("#noteUpdated").textContent="Atualizada "+new Date(n.updatedAt).toLocaleString("pt-BR");renderNotes();renderDashboard()}
async function toggleNotePin(){const n=state.notes.find(x=>x.id===activeNoteId);if(!n)return;n.pinned=!n.pinned;n.updatedAt=new Date().toISOString();await persist("notes",n);openNote(n.id)}
async function deleteActiveNote(){if(!activeNoteId||!confirm("Excluir esta nota?"))return;const id=activeNoteId;state.notes=state.notes.filter(x=>x.id!==id);activeNoteId=null;await removePersist("notes",id);$("#noteEditor").classList.add("hidden");$("#noteEmpty").classList.remove("hidden");renderAll()}
function openNoteFromSearch(id){openPage("notes");openNote(id);$("#globalSearch").value="";$("#globalSearchResults").classList.add("hidden")}
function goFinanceSearch(text){openPage("finance");openFinanceSection("movements");$("#finSearch").value=text;renderFinance();$("#globalSearch").value="";$("#globalSearchResults").classList.add("hidden")}
function goFinanceEntry(id){const f=state.finance.find(x=>x.id===id);goFinanceSearch(f?.description||"")}
function goCalendar(){openPage("calendar");$("#globalSearch").value="";$("#globalSearchResults").classList.add("hidden")}

/* PETS */
function petIcon(species){return species==="Cachorro"?"🐶":species==="Gato"?"🐱":species==="Ave"?"🐦":species==="Coelho"?"🐰":"🐾"}
function openPetModal(){$("#petForm").reset();openModal("petModal")}
async function savePet(e){e.preventDefault();const p={id:uid("pet"),name:$("#petName").value.trim(),species:$("#petSpecies").value,breed:$("#petBreed").value.trim(),sex:$("#petSex").value,birth:$("#petBirth").value,weight:Number($("#petWeight").value||0),vet:$("#petVet").value.trim(),notes:$("#petNotes").value.trim(),vaccines:[],medications:[],weights:$("#petWeight").value?[{date:today(),value:Number($("#petWeight").value)}]:[],visits:[],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};state.pets.unshift(p);await persist("pets",p);closeModal("petModal");renderAll();toast("Animal cadastrado.")}
function renderPets(){
  const alerts=getAlerts().filter(a=>a.domain==="pet"),monthExpenses=financeTotals(state.finance.filter(f=>f.sourceType==="pet"&&f.type==="expense"&&isCurrentMonth(f.date))).expense,visits=state.pets.reduce((s,p)=>s+(p.visits||[]).filter(v=>{const d=daysUntil(v.date);return d!==null&&d>=0&&d<=30}).length,0);
  $("#petStatCount").textContent=state.pets.length;$("#petStatVaccines").textContent=alerts.filter(a=>a.kind==="vaccine").length;$("#petStatExpenses").textContent=money(monthExpenses);$("#petStatVisits").textContent=visits;
  $("#petsGrid").innerHTML=state.pets.length?state.pets.map(p=>{const pa=alerts.filter(a=>a.petId===p.id);return `<article class="pet-card"><div class="pet-top"><div class="pet-avatar">${petIcon(p.species)}</div><div><h3><button type="button" class="card-open" aria-haspopup="dialog" onclick="Frontier.openPetDetail('${p.id}')">${esc(p.name)}</button></h3><span class="muted">${esc(p.species)}${p.breed?" • "+esc(p.breed):""}</span></div></div><p>${p.weight?p.weight+" kg • ":""}${esc(p.sex)}</p>${pa.length?`<div class="pet-alert">⚠ ${esc(pa[0].title)}</div>`:""}</article>`}).join(""):'<div class="empty-grid">Nenhum animal cadastrado. <button class="link-btn" onclick="Frontier.openPetModal()">Cadastrar agora</button></div>'
}
function openPetDetail(id){
  const p=state.pets.find(x=>x.id===id);if(!p)return;const fin=state.finance.filter(f=>f.sourceType==="pet"&&f.sourceId===p.id),ft=financeTotals(fin),lastWeight=(p.weights||[]).slice(-1)[0]?.value||p.weight||0;
  $("#petDetailTitle").textContent=p.name;$("#petDetailSub").textContent=`${p.species}${p.breed?" • "+p.breed:""}`;
  $("#petDetailBody").innerHTML=`<div class="detail-grid"><div class="detail-stack">
  <article class="card"><h3>Ficha</h3><div class="metric-grid"><div class="metric-box"><small>Sexo</small><b>${esc(p.sex)}</b></div><div class="metric-box"><small>Peso atual</small><b>${lastWeight?lastWeight+" kg":"—"}</b></div><div class="metric-box"><small>Nascimento</small><b>${dateBR(p.birth)}</b></div><div class="metric-box"><small>Veterinário</small><b>${esc(p.vet||"—")}</b></div></div><p class="muted">${esc(p.notes||"Sem observações.")}</p></article>
  <article class="card"><h3>Vacinas</h3><div class="mini-form"><input id="vacName" aria-label="Nome da vacina" placeholder="Vacina"><input id="vacDate" aria-label="Data da vacina" type="date"><input id="vacNext" aria-label="Próxima dose" type="date"><button class="btn secondary" onclick="Frontier.addPetRecord('${p.id}','vaccine')">Adicionar</button></div><div class="stack-list" style="margin-top:9px">${(p.vaccines||[]).map((v,i)=>`<div class="stack-item"><div><b>${esc(v.name)}</b><small>${dateBR(v.date)}${v.nextDate?" • próxima "+dateBR(v.nextDate):""}</small></div><button class="link-btn" onclick="event.stopPropagation();Frontier.removePetRecord('${p.id}','vaccines',${i})">Excluir</button></div>`).join("")||"<small class='muted'>Nenhuma vacina.</small>"}</div></article>
  <article class="card"><h3>Medicamentos</h3><div class="mini-form"><input id="medName" aria-label="Medicamento" placeholder="Medicamento"><input id="medDose" aria-label="Dose ou frequência" placeholder="Dose / frequência"><input id="medUntil" aria-label="Fim do tratamento" type="date"><button class="btn secondary" onclick="Frontier.addPetRecord('${p.id}','medication')">Adicionar</button></div><div class="stack-list" style="margin-top:9px">${(p.medications||[]).map((v,i)=>`<div class="stack-item"><div><b>${esc(v.name)}</b><small>${esc(v.dose||"")}${v.until?" • até "+dateBR(v.until):""}</small></div><button class="link-btn" onclick="event.stopPropagation();Frontier.removePetRecord('${p.id}','medications',${i})">Excluir</button></div>`).join("")||"<small class='muted'>Nenhum medicamento.</small>"}</div></article>
  <article class="card"><h3>Peso</h3><div class="mini-form"><input id="weightValue" aria-label="Peso em quilos" type="number" step="0.01" placeholder="kg"><input id="weightDate" aria-label="Data da pesagem" type="date" value="${today()}"><button class="btn secondary" onclick="Frontier.addPetRecord('${p.id}','weight')">Registrar</button></div><div class="stack-list" style="margin-top:9px">${(p.weights||[]).slice(-5).reverse().map(w=>`<div class="stack-item"><span>${dateBR(w.date)}</span><b>${w.value} kg</b></div>`).join("")||"<small class='muted'>Sem histórico.</small>"}</div></article>
  </div><div class="detail-stack">
  <article class="card"><h3>Consultas</h3><div class="mini-form"><input id="visitDate" aria-label="Data da consulta" type="date"><input id="visitReason" aria-label="Motivo da consulta" placeholder="Motivo"><button class="btn secondary" onclick="Frontier.addPetRecord('${p.id}','visit')">Agendar</button></div><div class="stack-list" style="margin-top:9px">${(p.visits||[]).map((v,i)=>`<div class="stack-item"><div><b>${dateBR(v.date)}</b><small>${esc(v.reason||"Consulta")}</small></div><button class="link-btn" onclick="event.stopPropagation();Frontier.removePetRecord('${p.id}','visits',${i})">Excluir</button></div>`).join("")||"<small class='muted'>Nenhuma consulta.</small>"}</div></article>
  <article class="card"><h3>Financeiro do animal</h3><div class="metric-grid"><div class="metric-box"><small>Gastos</small><b>${money(ft.expense)}</b></div><div class="metric-box"><small>Entradas</small><b>${money(ft.income)}</b></div></div><button class="btn secondary wide" style="margin-top:9px" onclick="Frontier.openFinanceModal('pet','${p.id}')">Registrar ração, consulta, vacina...</button><div class="stack-list" style="margin-top:9px">${fin.slice(0,6).map(f=>`<div class="stack-item"><span>${esc(f.description)}</span><b>${money(f.amount)}</b></div>`).join("")||"<small class='muted'>Nenhum gasto.</small>"}</div></article>
  <article class="card"><h3>Integração</h3><p class="muted">Tudo registrado como gasto aqui aparece automaticamente no Livro-caixa geral e nos gráficos da Visão Geral.</p></article>
  <button class="btn danger" onclick="Frontier.deletePet('${p.id}')">Excluir animal</button>
  </div></div>`;openModal("petDetailModal")
}
async function addPetRecord(id,type){
  const p=state.pets.find(x=>x.id===id);
  if(type==="vaccine"){const name=$("#vacName").value.trim();if(!name)return;p.vaccines.push({name,date:$("#vacDate").value,nextDate:$("#vacNext").value})}
  if(type==="medication"){const name=$("#medName").value.trim();if(!name)return;p.medications.push({name,dose:$("#medDose").value.trim(),until:$("#medUntil").value})}
  if(type==="weight"){const value=Number($("#weightValue").value||0);if(!value)return;p.weights.push({value,date:$("#weightDate").value||today()});p.weight=value}
  if(type==="visit"){const date=$("#visitDate").value;if(!date)return;p.visits.push({date,reason:$("#visitReason").value.trim()})}
  p.updatedAt=new Date().toISOString();await persist("pets",p);renderAll();openPetDetail(id)
}
async function removePetRecord(id,key,i){const p=state.pets.find(x=>x.id===id);p[key].splice(i,1);await persist("pets",p);renderAll();openPetDetail(id)}
async function deletePet(id){if(!confirm("Excluir este animal? Os gastos vinculados continuarão no financeiro como histórico."))return;state.pets=state.pets.filter(x=>x.id!==id);await removePersist("pets",id);closeModal("petDetailModal");renderAll()}


/* BOOKS */
function bookProgress(b){
  const total=Number(b.totalPages||0),current=Number(b.currentPage||0);
  if(b.status==="Concluído")return 100;
  return total>0?Math.max(0,Math.min(100,Math.round(current/total*100))):0
}
function bookCover(b){
  if(b.coverUrl)return `<img src="${esc(b.coverUrl)}" alt="Capa de ${esc(b.title)}" loading="lazy" onerror="this.parentElement.classList.add('cover-fallback');this.remove()">`;
  return `<div class="book-cover-fallback"><span>★</span><b>${esc((b.title||"Livro").slice(0,28))}</b><small>${esc(b.author||"Frontier Library")}</small></div>`
}
function renderBooks(){
  const q=$("#bookSearch")?.value.trim().toLowerCase()||"",status=$("#bookStatusFilter")?.value||"",year=String(new Date().getFullYear()),month=new Date().toISOString().slice(0,7);
  const arr=state.books.filter(b=>(!status||b.status===status)&&(!q||`${b.title} ${b.author||""} ${b.category||""}`.toLowerCase().includes(q)));
  if(!$("#booksGrid"))return;
  $("#bookStatTotal").textContent=state.books.length;
  $("#bookStatReading").textContent=state.books.filter(b=>b.status==="Lendo").length;
  $("#bookStatYear").textContent=state.books.filter(b=>b.status==="Concluído"&&String(b.endDate||"").startsWith(year)).length;
  $("#bookStatPages").textContent=state.books.reduce((sum,b)=>sum+(b.sessions||[]).filter(x=>String(x.date||"").startsWith(month)).reduce((a,x)=>a+Number(x.pages||0),0),0);
  $("#booksGrid").innerHTML=arr.length?arr.map(b=>`<article class="book-card"><div class="book-cover">${bookCover(b)}</div><div class="book-info"><span class="book-status">${esc(b.status)}</span><h3><button type="button" class="card-open" aria-haspopup="dialog" onclick="Frontier.openBookDetail('${b.id}')">${esc(b.title)}</button></h3><p>${esc(b.author||"Autor não informado")}</p><small>${esc(b.category||"Sem categoria")}</small><div class="progress"><span style="width:${bookProgress(b)}%"></span></div><div class="book-progress-row"><b>${bookProgress(b)}%</b><span>${Number(b.currentPage||0)} / ${b.totalPages||"?"} pág.</span></div></div></article>`).join(""):'<div class="empty-grid">Nenhum livro encontrado. <button class="link-btn" onclick="Frontier.openBookModal()">Adicionar o primeiro</button></div>'
}
function openBookModal(id=""){
  editingBookId=id||null;$("#bookForm").reset();$("#bookProject").innerHTML='<option value="">Nenhum</option>'+state.projects.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join("");$("#bookModalTitle").textContent=id?"Editar livro":"Adicionar livro";$("#bookSubmitBtn").textContent=id?"Salvar alterações":"Salvar livro";
  if(id){const b=state.books.find(x=>x.id===id);if(!b)return;$("#bookTitle").value=b.title||"";$("#bookAuthor").value=b.author||"";$("#bookCategory").value=b.category||"";$("#bookStatus").value=b.status||"Quero ler";$("#bookTotalPages").value=b.totalPages||"";$("#bookCurrentPage").value=b.currentPage||0;$("#bookStartDate").value=b.startDate||"";$("#bookEndDate").value=b.endDate||"";$("#bookPrice").value=b.price?money(b.price):"";$("#bookProject").value=b.projectId||"";$("#bookCoverUrl").value=b.coverUrl||"";$("#bookNotes").value=b.notes||""}else $("#bookStatus").value="Quero ler";openModal("bookModal")
}
function editBook(id){closeModal("bookDetailModal");openBookModal(id)}
async function saveBook(e){
  e.preventDefault();const price=parseMoney($("#bookPrice").value),status=$("#bookStatus").value,total=Number($("#bookTotalPages").value||0),current=Number($("#bookCurrentPage").value||0),base={title:$("#bookTitle").value.trim(),author:$("#bookAuthor").value.trim(),category:$("#bookCategory").value.trim(),status,totalPages:total,currentPage:status==="Concluído"&&total?total:Math.min(current,total||current),startDate:$("#bookStartDate").value,endDate:$("#bookEndDate").value||(status==="Concluído"?today():""),price,projectId:$("#bookProject").value,coverUrl:$("#bookCoverUrl").value.trim(),notes:$("#bookNotes").value.trim(),updatedAt:new Date().toISOString()};if(!base.title)return;
  if(editingBookId){const b=state.books.find(x=>x.id===editingBookId);if(!b)return;Object.assign(b,base);await persist("books",b);editingBookId=null;closeModal("bookModal");renderAll();openPage("books");toast("Livro atualizado.");return}
  const b={id:uid("book"),...base,rating:0,quotes:[],sessions:[],favorite:false,createdAt:new Date().toISOString()};state.books.unshift(b);await persist("books",b);if(price>0){await createLinkedFinance({type:"expense",amount:price,description:`Livro — ${b.title}`,category:"Educação",date:today(),sourceType:"book",sourceId:b.id})}closeModal("bookModal");renderAll();openPage("books");toast("Livro adicionado à biblioteca.")
}
function openBookDetail(id){
  const b=state.books.find(x=>x.id===id);if(!b)return;const project=state.projects.find(p=>p.id===b.projectId),fin=state.finance.filter(f=>f.sourceType==="book"&&f.sourceId===b.id),pages=(b.sessions||[]).reduce((a,x)=>a+Number(x.pages||0),0);
  $("#bookDetailTitle").textContent=b.title;$("#bookDetailSub").textContent=`${b.author||"Autor não informado"}${b.category?" • "+b.category:""}`;
  $("#bookDetailBody").innerHTML=`<div class="detail-grid"><div class="detail-stack">
  <article class="card book-detail-hero"><div class="book-detail-cover book-cover">${bookCover(b)}</div><div><span class="book-status">${esc(b.status)}</span><h3>${esc(b.title)}</h3><p class="muted">${esc(b.author||"Autor não informado")}</p><div class="progress large"><span style="width:${bookProgress(b)}%"></span></div><p><b>${bookProgress(b)}%</b> • ${Number(b.currentPage||0)} de ${b.totalPages||"?"} páginas</p><div class="rating-row">${[1,2,3,4,5].map(n=>`<button aria-label="Avaliar com ${n} ${n===1?"estrela":"estrelas"}" aria-pressed="${Number(b.rating)===n}" class="star-btn ${Number(b.rating)>=n?"active":""}" onclick="Frontier.rateBook('${b.id}',${n})">★</button>`).join("")}</div></div></article>
  <article class="card"><h3>Atualizar leitura</h3><div class="mini-form"><input id="bookPageUpdate" aria-label="Página atual" type="number" min="0" max="${b.totalPages||999999}" value="${Number(b.currentPage||0)}"><select id="bookStatusUpdate" aria-label="Status da leitura"><option${b.status==="Quero ler"?" selected":""}>Quero ler</option><option${b.status==="Lendo"?" selected":""}>Lendo</option><option${b.status==="Pausado"?" selected":""}>Pausado</option><option${b.status==="Concluído"?" selected":""}>Concluído</option><option${b.status==="Abandonado"?" selected":""}>Abandonado</option></select><button class="btn secondary" onclick="Frontier.updateBookProgress('${b.id}')">Atualizar</button></div><small class="muted">Ao marcar como concluído, a data de término é registrada automaticamente se estiver vazia.</small></article>
  <article class="card"><h3>Sessões de leitura</h3><div class="mini-form"><input id="bookSessionDate" aria-label="Data da leitura" type="date" value="${today()}"><input id="bookSessionPages" aria-label="Páginas lidas" type="number" min="1" placeholder="Páginas lidas"><input id="bookSessionMinutes" aria-label="Minutos de leitura" type="number" min="0" placeholder="Minutos"><button class="btn secondary" onclick="Frontier.addBookSession('${b.id}')">Registrar</button></div><div class="stack-list" style="margin-top:9px">${(b.sessions||[]).slice().reverse().slice(0,8).map((x,i)=>`<div class="stack-item"><div><b>${dateBR(x.date)}</b><small>${x.pages||0} pág. • ${x.minutes||0} min</small></div></div>`).join("")||"<small class='muted'>Nenhuma sessão registrada.</small>"}</div></article>
  </div><div class="detail-stack">
  <article class="card"><h3>Informações</h3><div class="metric-grid"><div class="metric-box"><small>Páginas registradas</small><b>${pages}</b></div><div class="metric-box"><small>Nota</small><b>${b.rating?b.rating+"/5":"—"}</b></div><div class="metric-box"><small>Início</small><b>${dateBR(b.startDate)}</b></div><div class="metric-box"><small>Término</small><b>${dateBR(b.endDate)}</b></div></div><p class="muted">${esc(b.notes||"Sem observações.")}</p>${project?`<p><b>Projeto:</b> ${esc(project.name)}</p>`:""}</article>
  <article class="card"><h3>Citações e aprendizados</h3><div class="mini-form"><textarea id="bookQuoteText" aria-label="Trecho, ideia ou aprendizado" placeholder="Trecho, ideia ou aprendizado..."></textarea><button class="btn secondary" onclick="Frontier.addBookQuote('${b.id}')">Adicionar</button></div><div class="quote-list">${(b.quotes||[]).slice().reverse().map((q,i)=>`<blockquote>${esc(q.text)}<footer>${dateBR(q.date)}</footer></blockquote>`).join("")||"<small class='muted'>Nenhuma anotação de leitura.</small>"}</div></article>
  <article class="card"><h3>Financeiro</h3><p class="muted">Compras e gastos vinculados ao livro aparecem no financeiro geral.</p><button class="btn secondary wide" onclick="Frontier.openFinanceModal('book','${b.id}')">Registrar gasto deste livro</button><div class="stack-list" style="margin-top:9px">${fin.slice(0,5).map(f=>`<div class="stack-item"><span>${esc(f.description)}</span><b>${money(f.amount)}</b></div>`).join("")||"<small class='muted'>Nenhum gasto vinculado.</small>"}</div></article>
  <button class="btn secondary" onclick="Frontier.editBook('${b.id}')">Editar livro</button><button class="btn danger" onclick="Frontier.deleteBook('${b.id}')">Excluir livro</button>
  </div></div>`;openModal("bookDetailModal")
}
async function updateBookProgress(id){const b=state.books.find(x=>x.id===id);if(!b)return;b.currentPage=Math.max(0,Number($("#bookPageUpdate").value||0));b.status=$("#bookStatusUpdate").value;if(b.status==="Lendo"&&!b.startDate)b.startDate=today();if(b.status==="Concluído"){if(b.totalPages)b.currentPage=b.totalPages;if(!b.endDate)b.endDate=today()}b.updatedAt=new Date().toISOString();await persist("books",b);renderAll();openBookDetail(id)}
async function addBookSession(id){const b=state.books.find(x=>x.id===id);if(!b)return;const pages=Number($("#bookSessionPages").value||0),minutes=Number($("#bookSessionMinutes").value||0),date=$("#bookSessionDate").value||today();if(pages<=0&&minutes<=0)return;b.sessions=b.sessions||[];b.sessions.push({date,pages,minutes});if(pages>0)b.currentPage=Math.min(Number(b.totalPages||Infinity),Number(b.currentPage||0)+pages);if(b.status==="Quero ler")b.status="Lendo";if(!b.startDate)b.startDate=date;if(b.totalPages&&b.currentPage>=b.totalPages){b.status="Concluído";b.endDate=b.endDate||date}b.updatedAt=new Date().toISOString();await persist("books",b);renderAll();openBookDetail(id)}
async function addBookQuote(id){const b=state.books.find(x=>x.id===id),text=$("#bookQuoteText").value.trim();if(!b||!text)return;b.quotes=b.quotes||[];b.quotes.push({text,date:today()});b.updatedAt=new Date().toISOString();await persist("books",b);openBookDetail(id)}
async function rateBook(id,rating){const b=state.books.find(x=>x.id===id);if(!b)return;b.rating=rating;b.updatedAt=new Date().toISOString();await persist("books",b);openBookDetail(id)}
async function deleteBook(id){if(!confirm("Excluir este livro? Os gastos vinculados continuarão preservados no financeiro."))return;state.books=state.books.filter(x=>x.id!==id);await removePersist("books",id);closeModal("bookDetailModal");renderAll();toast("Livro excluído.")}

/* SETTINGS + PWA */
function renderSettings(){
  if(!user)return;appPrefs=currentPreferences();$("#settingsName").value=appPrefs.display_name;$("#settingsWeekStart").value=appPrefs.week_start;$("#settingsTheme").value=appPrefs.theme;$("#settingsDefaultPage").value=appPrefs.default_page;$("#settingsBackendLabel").textContent=Backend.mode==="supabase"?"Supabase conectado":"Armazenamento local";updatePwaUi()
}
async function saveSettings(e){
  e.preventDefault();const prefs={display_name:$("#settingsName").value.trim()||"Usuário",week_start:$("#settingsWeekStart").value,theme:$("#settingsTheme").value,default_page:$("#settingsDefaultPage").value};
  try{user=await Backend.updatePreferences(prefs);applyPreferences();renderCalendar();renderSettings();toast("Preferências salvas.")}catch(err){toast(err.message||"Não foi possível salvar as preferências.","error")}
}

/* NOTIFICATION CENTER */
function previousMonthKey(){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`}
function monthHasActivity(month){return state.finance.some(x=>monthKey(x.date)===month)||state.studySessions.some(x=>monthKey(x.date)===month)||state.books.some(b=>monthKey(b.endDate)===month)||(state.habitLogs||[]).some(x=>monthKey(x.date)===month)}
function getAlerts(){
  const arr=[],now=new Date(new Date().toDateString());
  state.projects.forEach(p=>{if(p.deadline&&p.status!=="Concluído"){const d=daysUntil(p.deadline);if(d!==null&&d<=14)arr.push({id:`project:${p.id}:${p.deadline}`,domain:"project",kind:"deadline",icon:"🧭",title:d<0?`Projeto atrasado: ${p.name}`:`Prazo de ${p.name} em ${d} dia(s)`,subtitle:p.category,date:p.deadline})}});
  state.pets.forEach(p=>{(p.vaccines||[]).forEach((v,i)=>{const d=daysUntil(v.nextDate);if(v.nextDate&&d!==null&&d<=30)arr.push({id:`pet:vaccine:${p.id}:${i}:${v.nextDate}`,domain:"pet",petId:p.id,kind:"vaccine",icon:"💉",title:d<0?`${v.name} de ${p.name} está atrasada`:`${v.name} de ${p.name} em ${d} dia(s)`,subtitle:"Vacina",date:v.nextDate})});(p.visits||[]).forEach((v,i)=>{const d=daysUntil(v.date);if(v.date&&d!==null&&d>=0&&d<=14)arr.push({id:`pet:visit:${p.id}:${i}:${v.date}`,domain:"pet",petId:p.id,kind:"visit",icon:"🐾",title:`Consulta de ${p.name} em ${d} dia(s)`,subtitle:v.reason||"Veterinário",date:v.date})})});
  state.vehicles.forEach(v=>(v.maintenances||[]).forEach((m,i)=>{const d=daysUntil(m.nextDate);if(m.nextDate&&d!==null&&d>=0&&d<=30)arr.push({id:`vehicle:${v.id}:${i}:${m.nextDate}`,domain:"vehicle",vehicleId:v.id,kind:"maintenance",icon:"🔧",title:`${v.name}: ${m.service} em ${d} dia(s)`,subtitle:"Manutenção",date:m.nextDate})}));
  state.finance.filter(f=>f.status==="planned"&&f.sourceType!=="debt"&&daysUntil(f.date)!==null&&daysUntil(f.date)>=0&&daysUntil(f.date)<=7).forEach(f=>{const d=daysUntil(f.date),verb=f.type==="income"?"Receber":f.type==="expense"?"Pagar":f.type==="reserve"?"Reservar":"Transferir";arr.push({id:`finance:${f.id}:${f.date}`,domain:"finance",kind:"bill",icon:f.type==="income"?"💰":f.type==="reserve"?"🏦":f.type==="transfer"?"↔️":"💵",title:d===0?`${verb} hoje: ${f.description}`:`${verb} em ${d} dia(s): ${f.description}`,subtitle:money(f.amount),date:f.date})});
  state.debts.filter(d=>debtEffectiveStatus(d)!=="Quitada"&&d.nextDueDate).forEach(d=>{const days=daysUntil(d.nextDueDate);if(days!==null&&days>=-30&&days<=7)arr.push({id:`debt:${d.id}:${d.nextDueDate}`,domain:"debt",kind:"debt_due",icon:"💳",title:days<0?`Dívida atrasada: ${d.name||d.creditor}`:days===0?`Dívida vence hoje: ${d.name||d.creditor}`:`${d.name||d.creditor} vence em ${days} dia(s)`,subtitle:`${d.creditor} • ${money(Math.min(Number(d.installmentAmount||d.balance||0),Number(d.balance||0)))}`,date:d.nextDueDate})});
  state.calendar.forEach(e=>{const d=daysUntil(e.date);if(e.date&&d!==null&&d>=0&&d<=2)arr.push({id:`calendar:${e.id}:${e.date}`,domain:"calendar",kind:"calendar",icon:"📅",title:d===0?`Hoje: ${e.title}`:d===1?`Amanhã: ${e.title}`:`${e.title} em ${d} dias`,subtitle:e.type||"Agenda",date:e.date})});
  const prev=previousMonthKey(),day=new Date().getDate();if(day<=7&&monthHasActivity(prev))arr.push({id:`review:${prev}`,domain:"review",kind:"monthly_review",icon:"📊",title:`Sua revisão de ${monthLabel(prev)} está pronta`,subtitle:"Veja finanças, estudos, leitura, hábitos e projetos.",date:today(),reviewMonth:prev});
  return arr.sort((a,b)=>String(a.date).localeCompare(String(b.date)))
}
function getNotificationView(){
  const current=getAlerts(),persisted=new Map((state.notifications||[]).map(n=>[n.id,n]));
  const merged=current.map(a=>{const old=persisted.get(a.id);return {...(old||{}),...a,read:old?.read===true,active:true}});
  const currentIds=new Set(current.map(x=>x.id));
  (state.notifications||[]).filter(n=>!currentIds.has(n.id)).forEach(n=>merged.push({...n,active:false}));
  return merged.sort((a,b)=>Number(a.read)-Number(b.read)||Number(b.active)-Number(a.active)||String(a.date||"").localeCompare(String(b.date||"")))
}
async function markNotificationRead(id){
  const all=getNotificationView(),view=all.find(x=>x.id===id);if(!view)return;let n=state.notifications.find(x=>x.id===id);
  if(!n){n={...view,read:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};delete n.active;state.notifications.unshift(n)}else{n.read=true;n.updatedAt=new Date().toISOString()}
  await persist("notifications",n);renderAlerts();if(view.kind==="monthly_review"&&view.reviewMonth)openMonthlyReview(view.reviewMonth)
}
async function markAllNotificationsRead(){
  const unread=getNotificationView().filter(n=>!n.read);for(const view of unread){let n=state.notifications.find(x=>x.id===view.id);if(!n){n={...view,read:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};delete n.active;state.notifications.unshift(n)}else{n.read=true;n.updatedAt=new Date().toISOString()}await persist("notifications",n)}renderAlerts();toast("Notificações marcadas como lidas.")
}
function renderAlerts(){
  const all=getNotificationView(),filter=$("#notificationFilter")?.value||"all",arr=all.filter(n=>filter==="all"||(filter==="unread"?!n.read:n.read)),unread=all.filter(n=>!n.read).length;
  $("#alertCountBadge").textContent=unread;$("#alertCountBadge").classList.toggle("hidden",!unread);if($("#notificationSummary"))$("#notificationSummary").textContent=`${unread} não lida${unread===1?"":"s"} • ${all.length} no histórico`;
  $("#alertsList").innerHTML=arr.length?arr.map(a=>`<article class="alert-card notification-card ${a.read?"read":"unread"}"><div class="alert-icon">${a.icon||"🔔"}</div><div><h4>${esc(a.title)}</h4><p>${esc(a.subtitle||"")}</p><time>${a.date?dateBR(a.date):""}${a.active===false?" • histórico":""}</time></div><div class="notification-actions">${a.read?'<span class="badge">Lida</span>':`<button class="btn secondary compact" onclick="Frontier.markNotificationRead('${esc(a.id)}')">Marcar como lida</button>`}</div></article>`).join(""):'<div class="empty-hero"><div class="empty-icon">✓</div><h2>Nada por aqui.</h2><p>Quando houver prazos, contas, agenda, cuidados ou revisões, aparecerão aqui.</p></div>'
}

/* OPTIONAL WEB PUSH */
function urlBase64ToUint8Array(base64String){const padding="=".repeat((4-base64String.length%4)%4),base64=(base64String+padding).replace(/-/g,"+").replace(/_/g,"/");const raw=atob(base64);return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)))}
async function currentPushSubscription(){if(!("serviceWorker" in navigator))return null;try{const reg=await navigator.serviceWorker.ready;return await reg.pushManager.getSubscription()}catch{return null}}
async function updatePushUi(){
  const title=$("#pushStatusTitle"),text=$("#pushStatusText"),btn=$("#enablePushBtn");if(!title||!text||!btn)return;
  const configured=!!(window.FRONTIER_CONFIG?.VAPID_PUBLIC_KEY),supported="Notification" in window&&"serviceWorker" in navigator&&"PushManager" in window;
  if(!supported){title.textContent="Push indisponível neste navegador";text.textContent="A Central de Notificações interna continua funcionando.";btn.disabled=true;return}
  if(!configured){title.textContent="Push opcional não configurado";text.textContent="Configure a chave VAPID pública quando quiser receber avisos com o app fechado.";btn.textContent="Configurar depois";btn.disabled=true;return}
  const sub=await currentPushSubscription();btn.disabled=false;if(sub){title.textContent="Notificações no celular ativas";text.textContent="Este dispositivo está inscrito para receber avisos importantes.";btn.textContent="Desativar neste dispositivo"}else{title.textContent="Notificações no celular disponíveis";text.textContent=Notification.permission==="denied"?"Permissão bloqueada no navegador. Altere nas configurações do site.":"Ative para receber avisos importantes mesmo com o Frontier fechado.";btn.textContent="Ativar notificações no celular"}
}
async function togglePushNotifications(){
  try{
    const existing=await currentPushSubscription();if(existing){await Backend.removePushSubscription(user,existing.endpoint);await existing.unsubscribe();toast("Notificações push desativadas neste dispositivo.","info");updatePushUi();return}
    const key=window.FRONTIER_CONFIG?.VAPID_PUBLIC_KEY;if(!key){toast("Web Push ainda não foi configurado no Frontier.","info");return}
    const permission=await Notification.requestPermission();if(permission!=="granted"){toast("Permissão de notificações não concedida.","error");updatePushUi();return}
    const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(key)});await Backend.savePushSubscription(user,sub);toast("Notificações no celular ativadas.");updatePushUi()
  }catch(err){console.error(err);toast(err.message||"Não foi possível ativar as notificações.","error")}
}

/* PUBLIC API */
window.Frontier={
  openPagePublic:openPage,
  openProjectWizard,selectProjectType,addProjectSuggestions,addWizardItem,removeWizardItem,openProjectDetail,openProjectEdit,toggleProjectItem,openProjectReserve,addProjectProgress,changeProjectStatus,deleteProject,addTravelItem,removeTravelItem,
  openFinanceModal,openAccountModal,editFinance,deleteFinance,realizeFinance,openFinanceSection,openDebtModal,editDebt,deleteDebt,openDebtPayment,openDebtHistory,editDebtPaymentFinance,goDebt,
  openCalendarModal,editCalendarEvent,selectCalendarDay,openSelectedCalendarModal,deleteCalendarEvent,
  newNote,openNote,openNoteFromSearch,openFolderModal,
  openPetModal,openPetDetail,addPetRecord,removePetRecord,deletePet,
  openStudyModal,deleteStudySession,goStudies,
  openVehicleModal,openVehicleDetail,editVehicle,addVehicleFuel,addVehicleMaintenance,updateVehicleOdometer,deleteVehicle,
  openBookModal,openBookDetail,editBook,updateBookProgress,addBookSession,addBookQuote,rateBook,deleteBook,
  openHabitModal,toggleHabitToday,toggleHabitActive,deleteHabit,
  openMonthlyReview,markNotificationRead,
  closeQuickMenu,goFinanceSearch,goFinanceEntry,goCalendar
};
boot().catch(err=>{console.error(err);alert("Erro ao iniciar o Frontier: "+(err.message||err))});
})();

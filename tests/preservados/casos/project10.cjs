module.exports = async function ({ assert, p, log, click, txt, val, run, state, get, finance, reopen, tally, input, edit, save, open, add, a, reserve }) {
  const delBtn=id=>'#financeRows button[onclick*="deleteFinance(\''+id+'\')"]';
  const del=async id=>{await click(delBtn(id));await p.waitForTimeout(90)};
  const closeForm=()=>click('#financeForm [data-close]');
  const change=async(id,changes)=>{await edit(id);await input(changes);await save()};
  const newReserve=async(opts={})=>add({fType:"reserve",fAccount:a,fCategory:"Outro",fReserveTarget:"Curso",fDescription:"Aporte extra",fAmount:"100",...opts});
  const snapshot=async()=>({finance:await get('finance'),projects:await get('projects'),debt:await get('debts'),totals:await tally()});

  const dialogs=[];let accept=true;
  p.removeAllListeners('dialog');p.on('dialog',async d=>{dialogs.push(d.message());if(accept)await d.accept();else await d.dismiss()});
  const watch=async()=>p.evaluate(()=>{const backend=window.FrontierBackend;window.writes=[];if(!backend.observed){for(const name of ['saveState','upsertEntity','deleteEntity']){const fn=backend[name];backend[name]=async function(...xs){window.writes.push(name);return fn.apply(this,xs)}}backend.observed=true}});
  const errorMsg=async()=>(await p.locator('#toastStack .toast.error div').last().innerText()).replace(/\s+/g,' ');

  const setSeries=async(opts={})=>{
   await open();
   await input({fDescription:'Curso recorrente',fAmount:'500,00',fAccount:a,fUseReserveTarget:1,fNature:'recurring',fRecurring:'monthly',fRepeatCount:'2',fDate:'2026-04-20',...opts});
  };
  const series=async(name='Curso recorrente')=>(await get("finance")).filter(e=>e.description===name).sort((x,y)=>x.occurrence-y.occurrence);
  const confirmBtn=id=>'#financeRows button[onclick*="realizeFinance(\''+id+'\')"]';
  const confirmEntry=async id=>{await click(confirmBtn(id));await p.waitForTimeout(90)};


  const fail=async (opts={})=>p.evaluate(opts=>{window.calls.length=0;document.querySelector("#toastStack").replaceChildren();window.fault=opts}, {table:'finance_entries',error:{code:"",message:"TypeError: Failed to fetch"},...opts});
  const writes=()=>p.evaluate(()=>window.calls);
  const submit=async(selector="#financeSubmitBtn")=>{await click(selector);await p.waitForTimeout(100)};
  const history=async id=>{await run("openFinanceSection","debts");await run('openDebtHistory',id)};
  const payBtn='#debtPaymentForm .primary';

  const db=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem("db")));
  const assertUnchanged=async(before,expected)=>{assert.deepEqual(await db(),before);assert.deepEqual(await tally(),expected)};
  const noSuccess=async()=>assert.equal(await p.locator("#toastStack .toast.success").count(),0);
  const ep=async re=>{assert.match(await errorMsg(),re);await noSuccess()};
  const description="Pagamento de teste";
  const openExpense=async (fields={})=>{await open();await input({fDescription:description,fAmount:"100",fAccount:a,fUseReserveTarget:1,...fields})};
  const startPay=async id=>{await run('openFinanceSection','debts');await run('openDebtPayment',id);await p.waitForSelector('#debtPaymentModal')};
  const expectPay=async (id,val,count)=>{assert.equal(await txt("#debtOutstanding"),'R$ '+val+',00');assert.equal((await get("finance")).filter(f=>f.sourceId===id).length,count)};
  const connection=/Não foi possível salvar/;
  const rejected={code:"42501",message:"rejected"};
  await run("openProjectWizard","purchase");await click("#projectNextBtn");await input({wpName:"Meta notebook",wpDeadline:"2026-12-01"});await click("#projectNextBtn");await input({wpTarget:"2000",wpCurrent:"0"});await click("#projectNextBtn");await click("#projectNextBtn");await p.waitForSelector("#projectModal",{state:"hidden"});await finance();
  const proj=(await get('projects'))[0],progress=async()=> (await get("projects"))[0].progressHistory.at(-1).progress;

  await open();await input({fType:"reserve",fAmount:"500",fDescription:"Fundo do projeto",fAccount:a,fCategory:"Projeto",fSourceId:proj.id});const base=await db(),before=await tally();
  await fail();await submit();await ep(connection);await assertUnchanged(base,before);await save();assert.equal(await progress(),25);
  await open();const key=await p.locator("#fUseReserveTarget option").filter({hasText:"Meta notebook"}).getAttribute("value");
  await input({fDescription:"Saída para projeto",fAccount:a,fUseReserveTarget:key,fAmount:"200"});await fail({table:"projects"});await submit();await ep(/salva.*sem repetir/);assert.ok(!await p.isVisible("#financeModal"));assert.equal(await progress(),25);assert.equal((await tally())[1],"R$ 1.100,00");
  await reopen();await run('openPagePublic','projects');assert.match(await txt("#projectsGrid"),/15%/);await finance();
  const original=(await get("finance"))[0];await change(original.id,{fNote:"Revisado"});assert.equal(await progress(),15);assert.equal((await get("finance")).filter(f=>f.id===original.id).length,1);log('Falha no projeto separada do lançamento. Saldo da reserva, progresso e histórico verificados');
};

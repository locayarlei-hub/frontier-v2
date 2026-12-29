module.exports = async function ({ assert, p, log, click, val, run, state, get, finance, reopen, tally, input, edit, save, open, add, a, reserve, useReserve, unlink }) {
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

  const guard=async (id,editFields,expected=/apenas R\$ 0,00/)=>{
    const before=await snapshot();await watch();
    if(editFields){await edit(id);await input(editFields);await click('#financeSubmitBtn');await p.waitForTimeout(70);assert.ok(await p.isVisible("#financeModal"))}
    else await confirmEntry(id);
    assert.match(await errorMsg(),expected);
    assert.deepEqual(await p.evaluate(()=>window.writes),[]);assert.deepEqual(await snapshot(),before);
    if(editFields)await closeForm();
    await reopen();assert.deepEqual(await snapshot(),before)
  };
  const options=()=>p.locator('#fUseReserveTarget option').evaluateAll(opts=>opts.map(o=>o.value));
  const advance=async()=>{await p.clock.setFixedTime(new Date("2026-05-26T12:00:00Z"));await reopen()};
  const tamper=async (id,fields,remove=[])=>{await p.evaluate(({id,fields,remove})=>{const k=Object.keys(localStorage).find(k=>k.startsWith("frontier_data_")),s=JSON.parse(localStorage.getItem(k));const f=s.finance.find(x=>x.id===id);for(const key of remove)delete f[key];Object.assign(f,fields);localStorage.setItem(k,JSON.stringify(s))},{id,fields,remove});await reopen()};
  await run("openProjectWizard","purchase");await click("#projectNextBtn");await input({wpName:"Meta notebook",wpDeadline:"2026-12-01"});await click("#projectNextBtn");await input({wpTarget:"2000",wpCurrent:"0"});await click("#projectNextBtn");await click("#projectNextBtn");await p.waitForSelector("#projectModal",{state:"hidden"});await finance();
  const proj=(await get('projects'))[0],progress=async()=> (await get("projects"))[0].progressHistory.at(-1).progress;
  const funding=await add({fType:'reserve',fAmount:"500",fDescription:"Reserva do projeto",fAccount:a,fCategory:"Projeto",fSourceId:proj.id});
  assert.equal(funding.sourceId,proj.id);assert.equal(await progress(),25);
  await open();await input({fDescription:"Despesa do notebook",fAccount:a,fAmount:"200"});const key=await p.locator("#fUseReserveTarget option").filter({hasText:'Meta notebook'}).getAttribute("value");await p.selectOption('#fUseReserveTarget',key);await save();

  const expense=(await get('finance'))[0];assert.equal(await progress(),15);
  const plan=await useReserve({fUseReserveTarget:key,fStatus:'planned',fAmount:'300',fDate:'2026-05-22',fDescription:'Antiga'});
  await tamper(plan.id,{},['reserveUse','reserveKey']);
  await confirmEntry(plan.id);await reopen();assert.equal(await progress(),0);assert.equal((await tally())[1],'R$ 800,00');
  const other=await newReserve({fReserveTarget:'Meta notebook',fAmount:'900'});
  await open();assert.ok(!(await options()).includes(key));await closeForm();
  await edit(plan.id);assert.equal(await val("fUseReserveTarget"),key);await closeForm();
  await guard(plan.id,{fAmount:'300,01'},/300,00/);
  assert.equal(await progress(),0);await edit(plan.id);await unlink();await save();await reopen();assert.equal(await progress(),15);
  log('Projeto com lançamento antigo, reserva homônima isolada, gasto e progresso conferidos');
};

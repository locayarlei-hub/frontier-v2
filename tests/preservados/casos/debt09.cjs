module.exports = async function ({ assert, p, log, click, run, state, get, finance, reopen, tally, input, edit, save, open, add, a, reserve, useReserve }) {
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
  await run("openFinanceSection","debts");await click("[data-open-debt]:visible");await input({debtCreditor:"Teste",debtName:"Acordo",debtOriginal:"500",debtBalance:"500",debtInstallmentAmount:"100",debtInstallments:"5",debtNextDate:"2026-05-20"});await click("#debtSubmitBtn");await p.waitForSelector('#debtModal',{state:"hidden"});let id=(await get('debts'))[0].id;
  await run("openFinanceSection","movements");

  const plan=await useReserve({fStatus:'planned',fCategory:"Dívidas",fSourceId:id,fAmount:'500',fDescription:'Pagamento futuro'});
  await useReserve({fAmount:'800'});await tamper(plan.id,{},['reserveKey','reserveUse']);
  await guard(plan.id);assert.notEqual((await get("debts"))[0].status,'Quitada');
  await newReserve({fAmount:"500"});await confirmEntry(plan.id);await reopen();assert.equal((await get('debts'))[0].status,'Quitada');assert.equal((await tally())[1],"R$ 0,00");assert.equal((await get("finance")).filter(f=>f.sourceId===id).length,1);
  log("Confirmação recusada preserva dívida e reserva, quitação após depósito");
};

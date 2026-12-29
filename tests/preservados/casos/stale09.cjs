module.exports = async function ({ assert, p, log, click, get, entry, finance, reopen, tally, input, edit, save, open, add, a, b, reserve, useReserve, unlink }) {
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

  const planned=await useReserve({fAmount:'0,01',fStatus:'planned',fDate:'2026-05-25',fDescription:'Futuro'});
  const spent=await useReserve({fAmount:'800'});
  const tamper=async (id,fields,remove=[])=>{await p.evaluate(({id,fields,remove})=>{const k=Object.keys(localStorage).find(k=>k.startsWith("frontier_data_")),s=JSON.parse(localStorage.getItem(k));const f=s.finance.find(x=>x.id===id);for(const key of remove)delete f[key];Object.assign(f,fields);localStorage.setItem(k,JSON.stringify(s))},{id,fields,remove});await reopen()};

  const different=await newReserve({fAccount:b,fAmount:"100"});await open();const bKey=await p.locator("#fUseReserveTarget option").filter({hasText:'(B)'}).getAttribute('value');await closeForm();
  await tamper(planned.id,{reserveKey:bKey});await guard(planned.id);await guard(planned.id,{fDate:'2026-05-20',fStatus:'completed'});
  await tamper(planned.id,{reserveKey:spent.reserveKey},['reserveTarget']);await guard(planned.id,null,/incompleta/);
  await edit(planned.id);await unlink();await save();await confirmEntry(planned.id);await reopen();
  assert.equal((await entry(planned.id)).status,'completed');assert.equal((await tally())[1],'R$ 100,00');
  log("Chave divergente, vínculo incompleto e desvinculação explícita");
};

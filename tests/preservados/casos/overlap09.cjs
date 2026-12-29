module.exports = async function ({ assert, p, log, click, val, get, finance, reopen, tally, input, edit, save, open, add, a, reserve, useReserve }) {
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

  const same=await newReserve({fAccount:"",fReserveTarget:"Curso",fAmount:"100",fDescription:"Livre"});
  await open();const key=await p.locator("#fUseReserveTarget option").filter({hasText:'(Sem conta)'}).getAttribute('value');const aKey=await p.locator("#fUseReserveTarget option").filter({hasText:'(A)'}).getAttribute('value');
  await input({fDescription:'Compra',fAccount:a,fUseReserveTarget:key,fAmount:'100'});await save();await reopen();
  assert.equal((await tally())[1],"R$ 800,00");await open();assert.deepEqual(await options(),["",aKey]);await closeForm();
  const other=await useReserve({fUseReserveTarget:aKey,fAmount:'800'});assert.equal((await tally())[1],"R$ 0,00");
  await open();assert.deepEqual(await options(),[""]);
  assert.equal(await p.isVisible("#fUseReserveTarget"),false);
  await input({fDescription:'Formulário antigo',fAccount:a,fAmount:'0,01'});
  await p.evaluate((key)=>{document.querySelector("#fUseReserveTarget").add(new Option("Anterior",key,false,true))},key);assert.equal(await val("fUseReserveTarget"),key);
  const before=await snapshot();await watch();await click('#financeSubmitBtn');await p.waitForTimeout(80);
  assert.equal(await p.isVisible('#financeModal'),true);assert.match(await errorMsg(),/apenas R\$ 0,00/);assert.deepEqual(await p.evaluate(()=>window.writes),[]);await reopen();assert.deepEqual(await snapshot(),before);
  log("Reservas homônimas em A e sem conta não misturadas. Rejeitou escolha desatualizada na criação");
};

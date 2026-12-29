module.exports = async function ({ assert, p, log, click, get, entry, finance, reopen, tally, input, edit, save, open, add, a, b, reserve, unlink }) {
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

  const fund=await newReserve({fAccount:"",fDescription:"Fundo sem conta",fReserveTarget:"Viagem livre",fAmount:"100"});
  await open();const key=await p.locator("#fUseReserveTarget option").filter({hasText:"Viagem livre"}).getAttribute("value");
  await input({fDescription:'Gasto',fAccount:a,fAmount:'100',fUseReserveTarget:key});await save();

  const expense=(await get("finance"))[0];assert.equal(expense.reserveAccountId,"");assert.equal(expense.accountId,a);
  assert.deepEqual(await tally(),['R$ 2.900,00','R$ 800,00','R$ 2.100,00','R$ 100,00']);
  await reopen();await open();assert.ok(!(await options()).includes(key));await closeForm();
  await guard(expense.id,{fAmount:'100,01'},/100,00/);
  await del(fund.id);assert.equal((await entry(fund.id)).amount,100);
  await change(expense.id,{fNote:"Teste"});assert.equal((await entry(expense.id)).reserveKey,key);
  log("Sem conta, débito com conta, reserva zerada e proteção do aporte");
  await change(expense.id,{fAmount:"99,99"});await reopen();assert.equal((await tally())[1],"R$ 800,01");
  await open();await input({fDescription:"Centavos",fAccount:b,fUseReserveTarget:key,fAmount:'0,02'});await click("#financeSubmitBtn");assert.match(await errorMsg(),/0,01/);await input({fAmount:"0,01"});await save();await reopen();
  assert.deepEqual(await tally(),['R$ 2.900,00','R$ 800,00','R$ 2.100,00','R$ 100,00']);await edit(expense.id);await unlink();await save();await reopen();assert.equal((await tally())[1],"R$ 899,99");log("Redução de um centavo, uso em B, desvinculação");
};

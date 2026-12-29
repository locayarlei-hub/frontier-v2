module.exports = async function ({ assert, p, log, click, txt, run, state, get, finance, reopen, tally, input, edit, save, open, add, a, reserve }) {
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

  await run("openFinanceSection","debts");await click("[data-open-debt]:visible");await input({debtCreditor:"Teste",debtName:"Acordo",debtOriginal:"500",debtBalance:"500",debtInstallmentAmount:"100",debtInstallments:"5",debtNextDate:"2026-05-20"});await click("#debtSubmitBtn");await p.waitForSelector('#debtModal',{state:"hidden"});let id=(await get('debts'))[0].id;
  await run("openFinanceSection","movements");


  const failLocal=async()=>p.evaluate(()=>{window.calls=[];document.querySelector('#toastStack').replaceChildren();const backend=window.FrontierBackend;const save=backend.saveState;backend.saveState=async(...args)=>{window.calls.push(1);backend.saveState=save;throw new DOMException("quota","QuotaExceededError")}});
  const base=await snapshot();
  await open();await input({fDescription:'Pagamento',fCategory:"Dívidas",fSourceId:id,fUseReserveTarget:1,fAmount:'100'});await failLocal();await click('#financeSubmitBtn');assert.match(await errorMsg(),/espaço/);assert.deepEqual(await snapshot(),base);await closeForm();await finance();assert.deepEqual(await snapshot(),base);assert.equal(await txt('#debtOutstanding'),'R$ 500,00');
  await p.evaluate(()=>{const backend=window.FrontierBackend,save=backend.saveState;window.calls=[];backend.saveState=async(...args)=>{window.calls.push(1);return save(...args)}});
  await setSeries({fAmount:'100',fCategory:"Dívidas",fSourceId:id});await save();assert.equal(await p.evaluate(()=>window.calls.length),1);
  assert.equal((await get("debts"))[0].balance,300);const after=await snapshot();await failLocal();await del((await series())[0].id);assert.match(await errorMsg(),/espaço/);await finance();assert.deepEqual(await snapshot(),after);await reopen();assert.deepEqual(await snapshot(),after);log("Falha no armazenamento local não alterou a reserva, a dívida nem a série. Uma única gravação conjunta");
};

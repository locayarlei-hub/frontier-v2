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
  await run("openFinanceSection","debts");await click("[data-open-debt]:visible");await input({debtCreditor:"Teste",debtName:"Acordo",debtOriginal:"500",debtBalance:"500",debtInstallmentAmount:"100",debtInstallments:"5",debtNextDate:"2026-05-20"});await click("#debtSubmitBtn");await p.waitForSelector('#debtModal',{state:"hidden"});let id=(await get('debts'))[0].id;
  await run("openFinanceSection","movements");


  const base=await db(),before=await tally();await startPay(id);await fail();await submit(payBtn);await ep(connection);assert.ok(await p.isVisible("#debtPaymentModal"));await assertUnchanged(base,before);await expectPay(id,500,0);
  await fail({table:"debts"});await submit(payBtn);await ep(/salva.*sem repetir/);assert.ok(!await p.isVisible("#debtPaymentModal"));assert.equal((await get('debts'))[0].balance,500);await expectPay(id,400,1);await reopen();await expectPay(id,400,1);
  await startPay(id);await input({debtPaymentAmount:"400,01"});await fail({table:"other"});await submit(payBtn);await ep(/maior que o saldo/);assert.equal((await writes()).length,0);
  await input({debtPaymentAmount:"400"});await submit(payBtn);await expectPay(id,0,2);assert.equal((await get('debts'))[0].status,'Quitada');
  await history(id);const btn='#debtHistoryBody [data-delete-payment]';await fail({error:rejected});await submit(btn);await ep(/excluir/);await expectPay(id,0,2);assert.equal(await p.locator(btn).first().isEnabled(),true);
  await fail({table:'debts'});await submit(btn);await ep(/excluída.*sem repetir/);await expectPay(id,400,1);await reopen();await expectPay(id,400,1);log('Pagamento direto e exclusão pelo histórico, falhas na saída e na dívida, recálculo e quitação');
};

module.exports = async function ({ assert, p, log, click, txt, val, run, get, finance, reopen, tally, input, edit, save, open, add, a, reserve }) {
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

  await run("openAccountModal");await input({aName:"Banco C",aInitial:'100'});await fail({table:"accounts",throw:true});await submit('#accountForm .primary');await ep(connection);assert.equal((await get('accounts')).length,2);await submit('#accountForm .primary');assert.equal((await get('accounts')).length,3);
  await run("openFinanceSection","debts");await click("[data-open-debt]:visible");await input({debtCreditor:"Teste",debtName:"Conta",debtOriginal:"500",debtBalance:"500",debtInstallmentAmount:"100",debtInstallments:"5",debtNextDate:"2026-05-20"});
  await fail({table:'debts'});await submit('#debtSubmitBtn');await ep(connection);assert.ok(await p.isVisible('#debtModal'));assert.equal(await txt('#debtOutstanding'),'R$ 0,00');await submit('#debtSubmitBtn');const debt=(await get('debts'))[0];assert.equal((await get('debts')).length,1);
  await run("editDebt",debt.id);await input({debtBalance:"250"});await fail({table:'debts'});await submit('#debtSubmitBtn');await ep(connection);assert.deepEqual((await get("debts"))[0],debt);await submit('#debtSubmitBtn');await expectPay(debt.id,250,0);
  await fail({table:"debts",error:rejected});await run('deleteDebt',debt.id);await ep(/excluir/);await expectPay(debt.id,250,0);await run('deleteDebt',debt.id);await reopen();assert.equal((await get('debts')).length,0);log("Cadastro de conta, criação, edição e exclusão de dívida recusados e repetidos sem duplicar");
};

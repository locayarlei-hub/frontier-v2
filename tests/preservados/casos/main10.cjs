module.exports = async function ({ assert, p, log, click, txt, val, run, get, entry, finance, reopen, tally, input, edit, save, open, add, a, reserve, unlink }) {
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

  const base=await db(),totals=await tally();await openExpense();await fail({throw:true});await submit();
  await ep(connection);await assertUnchanged(base,totals);assert.equal(await val("fDescription"),description);assert.ok(await p.isVisible('#financeModal'));assert.equal(await p.locator('#financeModal').evaluate(x=>x.inert),false);
  await closeForm();await finance();await assertUnchanged(base,totals);assert.equal(await p.locator('#financeRows tr').count(),2);
  await openExpense();await fail({error:rejected});await submit();await ep(connection);await assertUnchanged(base,totals);await save();
  const expense=(await get("finance"))[0];assert.equal(expense.amount,100);const saved=await db(),after=await tally();
  await edit(expense.id);await unlink();await input({fAmount:"250"});await fail();await submit();await ep(connection);await closeForm();await finance();await assertUnchanged(saved,after);
  await edit(expense.id);assert.equal(await val("fUseReserveTarget"),expense.reserveKey);await input({fAmount:"250"});await save();await reopen();
  assert.equal((await entry(expense.id)).amount,250);assert.equal((await tally())[1],"R$ 550,00");
  log("Criação e edição recusadas sem efeitos em tela ou armazenamento. Nova tentativa preserva vínculo");
};

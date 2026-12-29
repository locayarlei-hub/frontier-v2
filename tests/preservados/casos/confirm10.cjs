module.exports = async function ({ assert, p, log, click, txt, val, run, get, entry, finance, reopen, tally, input, edit, save, open, add, a, reserve, useReserve }) {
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

  const original=await db();const future=await useReserve({fAmount:'200',fDate:"2026-05-30",fStatus:"planned"}),base=await db(),before=await tally();
  await fail({error:{code:"PGRST301",message:"JWT expired"}});await confirmEntry(future.id);await ep(/Sessão expirada/);await finance();await assertUnchanged(base,before);assert.equal((await entry(future.id)).date,"2026-05-30");
  await fail({after:true});await confirmEntry(future.id);assert.equal((await entry(future.id)).status,"completed");assert.equal((await entry(future.id)).date,"2026-05-20");assert.equal(await p.locator('#toastStack .toast.error').count(),0);
  const paid=await db(),after=await tally();await fail();await del(future.id);await ep(/Não foi possível excluir/);await finance();await assertUnchanged(paid,after);
  await del(future.id);await reopen();await assertUnchanged(original,before);log('Confirmação com sessão expirada, perda de resposta e exclusão com falha e nova tentativa');
};

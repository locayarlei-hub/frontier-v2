module.exports = async function ({ assert, p, log, click, val, get, finance, reopen, tally, input, edit, save, open, add, a, reserve }) {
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

  const refused=async (sum,balance,caption='Curso')=>{
   const before=await snapshot();await watch();
   await click('#financeSubmitBtn');await p.waitForTimeout(80);
   assert.ok(await p.isVisible('#financeModal'));const msg=await errorMsg();
   assert.ok(msg.includes('R$ '+sum)&&msg.includes('R$ '+balance)&&msg.includes(caption),msg);
   assert.deepEqual(await p.evaluate(()=>window.writes),[]);assert.deepEqual(await snapshot(),before);
   log("Série recusada sem gravar",msg);
  };
  const ensureUnchanged=async before=>{await reopen();assert.deepEqual(await snapshot(),before)};
  const seriesStatuses=async statuses=>{let rows=await series();assert.deepEqual(rows.map(x=>x.status),statuses);assert.equal(new Set(rows.map(x=>x.id)).size,rows.length);assert.equal(new Set(rows.map(x=>x.groupId)).size,1);assert.ok(rows.every(f=>f.type==="expense"&&f.reserveUse&&f.reserveKey===rows[0].reserveKey));return rows};

  const before=await snapshot();
  await setSeries();await refused('1.000,00','800,00');assert.equal(await val('fRepeatCount'),'2');await ensureUnchanged(before);
  await setSeries({fAmount:'400,01',fRepeatCount:'4'});await refused('800,02','800,00');
  await input({fAmount:'400,00'});await save();await reopen();const rows=await seriesStatuses(['completed','completed','planned','planned']);
  assert.deepEqual(rows.map(x=>x.date),['2026-04-20','2026-05-20','2026-06-20','2026-07-20']);
  assert.deepEqual(await tally(),['R$ 2.200,00','R$ 0,00','R$ 2.200,00','R$ 800,00']);log('Limite exato e duas previsões sem consumo. Total de registros',rows.length);
  const after=await snapshot();await watch();await confirmEntry(rows[2].id);assert.match(await errorMsg(),/apenas R\$ 0,00/);assert.deepEqual(await p.evaluate(()=>window.writes),[]);await ensureUnchanged(after);log("Sem saldo, confirmação recusada e data preservada");
  await newReserve({fAmount:'400,00'});await confirmEntry(rows[2].id);await reopen();await seriesStatuses(['completed','completed','completed','planned']);assert.deepEqual(await tally(),['R$ 1.800,00','R$ 0,00','R$ 1.800,00','R$ 1.200,00']);log('Confirmação após novo aporte descontada uma vez');
};

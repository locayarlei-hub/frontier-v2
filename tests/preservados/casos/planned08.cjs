module.exports = async function ({ assert, p, log, click, get, finance, reopen, tally, input, edit, save, open, add, a, reserve }) {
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

  const before=await tally();
  await setSeries({fDate:'2025-05-20',fRecurring:'yearly',fRepeatCount:'3'});await refused("1.000,00","800,00");
  await input({fStatus:"planned"});await save();await reopen();let plans=await seriesStatuses(['planned','planned','planned']);assert.deepEqual(await tally(),before);
  await confirmEntry(plans[0].id);await reopen();assert.equal((await tally())[1],"R$ 300,00");const paid=await snapshot();await confirmEntry(plans[1].id);assert.match(await errorMsg(),/300,00/);await ensureUnchanged(paid);log("Recorrência anual e lançamentos marcados como previstos OK");
  await setSeries({fDescription:'Somente futuras',fAmount:'500',fDate:'2026-06-01',fRepeatCount:'3'});await save();assert.deepEqual(await tally(),paid.totals);let future=await series('Somente futuras');assert.equal(future.length,3);assert.ok(future.every(x=>x.status==='planned'));log("Série com início futuro não consome a reserva");
};

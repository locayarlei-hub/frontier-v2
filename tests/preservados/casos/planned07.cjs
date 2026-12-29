module.exports = async function ({ assert, p, log, click, get, entry, finance, tally, input, edit, save, add, a, reserve, useReserve }) {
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
  const guard=async(id,fields,min,used='400,00')=>{
   const before=await snapshot(),n=dialogs.length;await watch();
   if(fields){await edit(id);await input(fields);await click('#financeSubmitBtn');await p.waitForTimeout(60);assert.equal(await p.isVisible('#financeModal'),true)}
   else await del(id);
   assert.equal(dialogs.length,n);assert.deepEqual(await p.evaluate(()=>window.writes),[]);assert.deepEqual(await snapshot(),before);
   const msg=await errorMsg();assert.ok(msg.includes('pelo menos R$ '+min+' neste aporte'),msg);assert.ok(msg.includes('R$ '+used+' em despesas'),msg);
   if(fields)await closeForm();
   log('Bloqueado',fields||'exclusão','mínimo',min,'sem gravações');
  };

  const paid=await useReserve();const intended=await useReserve({fDescription:"Prevista",fStatus:'planned',fAmount:"200,00",fDate:"2026-06-20"});
  const deposit=await newReserve({fDescription:"Futuro",fAmount:"500",fDate:"2026-06-20"});assert.equal(deposit.status,"planned");
  await guard(reserve.id,null,"400,00");await change(reserve.id,{fAmount:"400,00"});assert.equal((await tally())[1],"R$ 0,00");await del(deposit.id);assert.equal(await entry(deposit.id),undefined);assert.deepEqual(await entry(intended.id),intended);assert.deepEqual(await entry(paid.id),paid);log("Previsões de entrada na reserva e saídas futuras não alteram o limite");
  await del(paid.id);await del(reserve.id);assert.equal(await entry(reserve.id),undefined);assert.equal((await entry(intended.id)).status,'planned');log("Reserva sem uso efetivo pode ser excluída");
};

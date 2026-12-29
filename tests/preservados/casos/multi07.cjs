module.exports = async function ({ assert, p, log, click, get, entry, finance, reopen, tally, input, edit, save, add, a, b, reserve, useReserve }) {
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

  const expense=await useReserve({fAmount:"400,01"});const additional=await newReserve({fReserveTarget:" CURSO ",fAmount:"150,01"});
  const otherAccount=await newReserve({fDescription:"Curso B",fAccount:b,fAmount:"900"});const otherTarget=await newReserve({fDescription:"Seguro",fReserveTarget:"Seguro",fAmount:"800"});
  await guard(reserve.id,{fAmount:"249,99"},"250,00","400,01");await guard(reserve.id,null,"250,00","400,01");
  await change(reserve.id,{fAmount:"250,00"});assert.equal((await tally())[1],"R$ 1.700,00");await guard(additional.id,null,"150,01","400,01");
  const backup=await newReserve({fDescription:"Outros aportes",fAmount:"250,00"});await del(reserve.id);assert.equal(dialogs.length,1);
  await reopen();assert.equal(await entry(reserve.id),undefined);assert.deepEqual(await entry(expense.id),expense);assert.equal((await tally())[1],"R$ 1.700,00");assert.deepEqual(await entry(otherAccount.id),otherAccount);assert.deepEqual(await entry(otherTarget.id),otherTarget);log("Aportes na mesma reserva somados até o centavo. Excluiu um deles com cobertura exata e preservou as demais reservas");
};

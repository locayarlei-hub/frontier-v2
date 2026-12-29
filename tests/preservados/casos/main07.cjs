module.exports = async function ({ assert, p, log, click, get, entry, finance, reopen, tally, input, edit, save, add, a, reserve, useReserve, unlink }) {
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

  const expense=await useReserve(),before=await snapshot();
  assert.deepEqual(before.totals,["R$ 2.600,00","R$ 400,00","R$ 2.200,00","R$ 400,00"]);
  await guard(reserve.id,{fAmount:"300,00"},"400,00");
  await guard(reserve.id,{fAmount:"399,99"},"400,00");
  await guard(reserve.id,null,"400,00");
  await reopen();assert.deepEqual(await snapshot(),before);log("Saldos intactos após recarregar",await tally());
  await change(reserve.id,{fAmount:"400,00"});await reopen();assert.equal((await entry(reserve.id)).amount,400);assert.deepEqual(await tally(),["R$ 2.600,00","R$ 0,00","R$ 2.600,00","R$ 400,00"]);log('Redução até o limite aceita');
  await guard(reserve.id,null,"400,00");await change(reserve.id,{fAmount:"600"});assert.equal((await tally())[1],"R$ 200,00");
  await edit(expense.id);await unlink();await save();assert.equal((await tally())[1],"R$ 600,00");
  accept=false;await del(reserve.id);assert.equal(dialogs.length,1);assert.equal((await entry(reserve.id)).amount,600);accept=true;
  await del(reserve.id);await reopen();assert.equal(dialogs.length,2);assert.equal(await entry(reserve.id),undefined);assert.equal((await entry(expense.id)).amount,400);assert.equal((await get('finance')).length,2);assert.equal((await tally())[3],"R$ 400,00");log("Desvincular, cancelar e excluir posteriormente OK");
};

module.exports = async function ({ assert, p, log, click, run, state, get, entry, finance, reopen, tally, input, edit, save, open, add, a, reserve, unlink }) {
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
  await run("openProjectWizard","purchase");await click("#projectNextBtn");await input({wpName:"Meta notebook",wpDeadline:"2026-12-01"});await click("#projectNextBtn");await input({wpTarget:"2000",wpCurrent:"0"});await click("#projectNextBtn");await click("#projectNextBtn");await p.waitForSelector("#projectModal",{state:"hidden"});await finance();
  const proj=(await get('projects'))[0],progress=async()=> (await get("projects"))[0].progressHistory.at(-1).progress;
  const funding=await add({fType:'reserve',fAmount:"500",fDescription:"Reserva do projeto",fAccount:a,fCategory:"Projeto",fSourceId:proj.id});
  assert.equal(funding.sourceId,proj.id);assert.equal(await progress(),25);
  await open();await input({fDescription:"Despesa do notebook",fAccount:a,fAmount:"200"});const key=await p.locator("#fUseReserveTarget option").filter({hasText:'Meta notebook'}).getAttribute("value");await p.selectOption('#fUseReserveTarget',key);await save();
  const expense=(await get('finance'))[0];assert.equal(expense.reserveSourceId,proj.id);assert.equal(await progress(),15);
  const separate=await newReserve({fReserveTarget:'Meta notebook',fAmount:'600'});const before=await snapshot();
  await guard(funding.id,{fAmount:"199,99"},"200,00","200,00");await guard(funding.id,null,"200,00","200,00");await guard(funding.id,{fCategory:"Outro",fReserveTarget:"Meta notebook"},"200,00","200,00");
  await reopen();assert.deepEqual(await snapshot(),before);assert.equal(await progress(),15);await change(funding.id,{fAmount:"200,00"});assert.equal(await progress(),0);
  await edit(expense.id);await unlink();await save();assert.equal(await progress(),10);await del(funding.id);await reopen();assert.equal(await progress(),0);assert.equal(await entry(funding.id),undefined);assert.deepEqual(await entry(separate.id),separate);log("Projeto isolado da reserva de mesmo nome. Progresso e desvinculação OK");
};

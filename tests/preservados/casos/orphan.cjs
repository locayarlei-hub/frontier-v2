module.exports = async function ({ assert, p, log, click, txt, val, get, entry, finance, reopen, tally, edit, save, reserve, useReserve, unlink }) {
  const verifyUnlinked=async old=>{
   const f=await entry(old.id);
   for(let key of ['reserveUse','reserveKey','reserveTarget','reserveAccountId','reserveSourceType','reserveSourceId','reserveGoal'])assert.equal(Object.hasOwn(f,key),false,key+' persisted');
   for(let key of ['amount','accountId','type','sourceType','sourceId','date','category','status','description','note','createdAt','nature','groupId','installment','installments'])assert.deepEqual(f[key],old[key],key+' changed');
   assert.equal((await get('finance')).filter(x=>x.id===old.id).length,1);
  };
  const closeForm=()=>click('#financeForm [data-close]');
  const checkSelected=async f=>{assert.ok(await p.isVisible('#fUseReserveTarget'));assert.equal(await val('fUseReserveTarget'),f.reserveKey)};
  const assertTotals=async expected=>assert.deepEqual(await tally(),expected);

  const expense=await useReserve({fDate:"2026-05-23",fStatus:"planned"});
  await p.evaluate(id=>{const k=Object.keys(localStorage).find(k=>k.startsWith("frontier_data_")),s=JSON.parse(localStorage.getItem(k));s.finance=s.finance.filter(x=>x.id!==id);localStorage.setItem(k,JSON.stringify(s))},reserve.id);await reopen();await edit(expense.id);await checkSelected(expense);
  assert.match(await txt("#fUseReserveTarget"),/indisponível/);await click('#financeSubmitBtn');assert.equal(await p.isVisible('#financeModal'),true);assert.deepEqual(await entry(expense.id),expense);await unlink();await save();await reopen();await verifyUnlinked(expense);
  log('Reserva ausente em previsão antiga, vínculo só removido com opção explícita');
};

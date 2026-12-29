module.exports = async function ({ assert, p, log, click, val, get, entry, finance, reopen, tally, edit, save, useReserve, unlink }) {
  const verifyUnlinked=async old=>{
   const f=await entry(old.id);
   for(let key of ['reserveUse','reserveKey','reserveTarget','reserveAccountId','reserveSourceType','reserveSourceId','reserveGoal'])assert.equal(Object.hasOwn(f,key),false,key+' persisted');
   for(let key of ['amount','accountId','type','sourceType','sourceId','date','category','status','description','note','createdAt','nature','groupId','installment','installments'])assert.deepEqual(f[key],old[key],key+' changed');
   assert.equal((await get('finance')).filter(x=>x.id===old.id).length,1);
  };
  const closeForm=()=>click('#financeForm [data-close]');
  const checkSelected=async f=>{assert.ok(await p.isVisible('#fUseReserveTarget'));assert.equal(await val('fUseReserveTarget'),f.reserveKey)};
  const assertTotals=async expected=>assert.deepEqual(await tally(),expected);

  const expense=await useReserve();
  await p.evaluate(id=>{const k=Object.keys(localStorage).find(k=>k.startsWith("frontier_data_")),s=JSON.parse(localStorage.getItem(k));const e=s.finance.find(x=>x.id===id);delete e.reserveKey;delete e.reserveUse;localStorage.setItem(k,JSON.stringify(s))},expense.id);await reopen();await edit(expense.id);await checkSelected(expense);await unlink();await save();await reopen();await verifyUnlinked(expense);await assertTotals(['R$ 2.600,00','R$ 800,00','R$ 1.800,00','R$ 400,00']);log('Vínculo antigo sem reserveUse e reserveKey OK');
};

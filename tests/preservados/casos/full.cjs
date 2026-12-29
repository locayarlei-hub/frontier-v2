module.exports = async function ({ assert, p, log, click, val, get, entry, finance, reopen, tally, input, edit, save, open, useReserve, unlink }) {
  const verifyUnlinked=async old=>{
   const f=await entry(old.id);
   for(let key of ['reserveUse','reserveKey','reserveTarget','reserveAccountId','reserveSourceType','reserveSourceId','reserveGoal'])assert.equal(Object.hasOwn(f,key),false,key+' persisted');
   for(let key of ['amount','accountId','type','sourceType','sourceId','date','category','status','description','note','createdAt','nature','groupId','installment','installments'])assert.deepEqual(f[key],old[key],key+' changed');
   assert.equal((await get('finance')).filter(x=>x.id===old.id).length,1);
  };
  const closeForm=()=>click('#financeForm [data-close]');
  const checkSelected=async f=>{assert.ok(await p.isVisible('#fUseReserveTarget'));assert.equal(await val('fUseReserveTarget'),f.reserveKey)};
  const assertTotals=async expected=>assert.deepEqual(await tally(),expected);

  const expense=await useReserve({fAmount:"800"});await assertTotals(['R$ 2.200,00','R$ 0,00','R$ 2.200,00','R$ 800,00']);await open();assert.equal(await p.isVisible('#fUseReserveTarget'),false);await closeForm();
  await edit(expense.id);await checkSelected(expense);await input({fNote:'Somente descrição'});await save();await reopen();const saved=await entry(expense.id);assert.equal(saved.reserveKey,expense.reserveKey);assert.equal((await tally())[1],'R$ 0,00');log('Manter vínculo com zero OK');
  await edit(expense.id);await checkSelected(saved);await unlink();await save();await reopen();await verifyUnlinked(saved);log('Reserva esgotada',await tally());await assertTotals(['R$ 2.200,00','R$ 800,00','R$ 1.400,00','R$ 800,00']);
};

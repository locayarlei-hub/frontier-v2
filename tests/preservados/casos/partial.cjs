module.exports = async function ({ assert, p, log, click, txt, val, get, entry, finance, reopen, tally, edit, save, a, reserve, useReserve, unlink }) {
  const verifyUnlinked=async old=>{
   const f=await entry(old.id);
   for(let key of ['reserveUse','reserveKey','reserveTarget','reserveAccountId','reserveSourceType','reserveSourceId','reserveGoal'])assert.equal(Object.hasOwn(f,key),false,key+' persisted');
   for(let key of ['amount','accountId','type','sourceType','sourceId','date','category','status','description','note','createdAt','nature','groupId','installment','installments'])assert.deepEqual(f[key],old[key],key+' changed');
   assert.equal((await get('finance')).filter(x=>x.id===old.id).length,1);
  };
  const closeForm=()=>click('#financeForm [data-close]');
  const checkSelected=async f=>{assert.ok(await p.isVisible('#fUseReserveTarget'));assert.equal(await val('fUseReserveTarget'),f.reserveKey)};
  const assertTotals=async expected=>assert.deepEqual(await tally(),expected);

  const expense=await useReserve({fNote:'Recibo'});assert.equal(expense.reserveUse,true);const before=await tally();log('Antes',before);await assertTotals(['R$ 2.600,00','R$ 400,00','R$ 2.200,00','R$ 400,00']);
  await edit(expense.id);await checkSelected(expense);await unlink();await closeForm();assert.deepEqual(await entry(expense.id),expense);assert.deepEqual(await tally(),before);log("Cancelamento OK");
  await edit(expense.id);await checkSelected(expense);await unlink();assert.doesNotMatch(await txt('#financeDynamicHint'),/usando a reserva/);
  await save();
  const validate=async()=>{await verifyUnlinked(expense);await assertTotals(['R$ 2.600,00','R$ 800,00','R$ 1.800,00','R$ 400,00']);assert.equal((await get("finance")).length,3);assert.deepEqual(await entry(reserve.id),reserve);assert.doesNotMatch(await txt('#financeRows tr:has-text("Saída do curso")'),/Reserva:|• Curso/);};
  await validate();await reopen();await validate();log('Após desvincular e reabrir',await tally(),await txt('#accountsStrip'));
  await edit(expense.id);assert.equal(await val("fUseReserveTarget"),"");await p.selectOption("#fUseReserveTarget",expense.reserveKey);await save();assert.deepEqual(await tally(),before);assert.equal((await entry(expense.id)).reserveKey,expense.reserveKey);log('Vínculo refeito uma vez');
};

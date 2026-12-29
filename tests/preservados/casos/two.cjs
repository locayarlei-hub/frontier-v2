module.exports = async function ({ assert, p, log, click, val, get, entry, finance, reopen, tally, edit, save, a, reserve, useReserve, unlink }) {
  const verifyUnlinked=async old=>{
   const f=await entry(old.id);
   for(let key of ['reserveUse','reserveKey','reserveTarget','reserveAccountId','reserveSourceType','reserveSourceId','reserveGoal'])assert.equal(Object.hasOwn(f,key),false,key+' persisted');
   for(let key of ['amount','accountId','type','sourceType','sourceId','date','category','status','description','note','createdAt','nature','groupId','installment','installments'])assert.deepEqual(f[key],old[key],key+' changed');
   assert.equal((await get('finance')).filter(x=>x.id===old.id).length,1);
  };
  const closeForm=()=>click('#financeForm [data-close]');
  const checkSelected=async f=>{assert.ok(await p.isVisible('#fUseReserveTarget'));assert.equal(await val('fUseReserveTarget'),f.reserveKey)};
  const assertTotals=async expected=>assert.deepEqual(await tally(),expected);

  const one=await useReserve(),two=await useReserve({fDescription:'Outro curso'});assert.equal((await tally())[1],'R$ 0,00');
  await edit(two.id);await checkSelected(two);await unlink();await save();await reopen();await verifyUnlinked(two);assert.deepEqual(await entry(one.id),one);assert.deepEqual(await entry(reserve.id),reserve);assert.equal((await tally())[1],"R$ 400,00");log('Duas saídas da mesma reserva, só a escolhida removida do uso',await tally());
  await edit(one.id);await checkSelected(one);await p.fill("#fAmount","800,01");await click("#financeSubmitBtn");assert.equal(await p.isVisible('#financeModal'),true);assert.deepEqual(await entry(one.id),one);await closeForm();
  log('Validação antiga preservada para despesa ainda vinculada');
};

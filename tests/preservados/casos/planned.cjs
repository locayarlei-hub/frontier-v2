module.exports = async function ({ assert, p, log, click, val, get, entry, finance, reopen, tally, edit, save, a, useReserve, unlink }) {
  const verifyUnlinked=async old=>{
   const f=await entry(old.id);
   for(let key of ['reserveUse','reserveKey','reserveTarget','reserveAccountId','reserveSourceType','reserveSourceId','reserveGoal'])assert.equal(Object.hasOwn(f,key),false,key+' persisted');
   for(let key of ['amount','accountId','type','sourceType','sourceId','date','category','status','description','note','createdAt','nature','groupId','installment','installments'])assert.deepEqual(f[key],old[key],key+' changed');
   assert.equal((await get('finance')).filter(x=>x.id===old.id).length,1);
  };
  const closeForm=()=>click('#financeForm [data-close]');
  const checkSelected=async f=>{assert.ok(await p.isVisible('#fUseReserveTarget'));assert.equal(await val('fUseReserveTarget'),f.reserveKey)};
  const assertTotals=async expected=>assert.deepEqual(await tally(),expected);

  const expense=await useReserve({fDate:"2026-05-23",fStatus:"planned"});assert.equal(expense.reserveUse,true);await edit(expense.id);await checkSelected(expense);await unlink();await save();await reopen();await verifyUnlinked(expense);await assertTotals(['R$ 3.000,00','R$ 800,00','R$ 2.200,00','R$ 0,00']);await click('#financeRows button[onclick*="realizeFinance"]');await reopen();await assertTotals(['R$ 2.600,00','R$ 800,00','R$ 1.800,00','R$ 400,00']);log('Previsão desvinculada e confirmada sem consumir a reserva');
  const inst=await useReserve({fDescription:"Caderno",fAmount:"100,01",fDate:"2026-03-20",fInstallments:"3"});let group=async()=>(await get('finance')).filter(x=>x.groupId===inst.groupId);let original=await group();assert.deepEqual(original.map(f=>f.amount),[33.34,33.34,33.33]);await edit(original[1].id);await unlink();await save();await reopen();await verifyUnlinked(original[1]);const updated=await group();assert.equal(updated.length,3);assert.deepEqual(updated[0],original[0]);assert.deepEqual(updated[2],original[2]);assert.equal((await tally())[1],"R$ 733,33");log("Só a parcela escolhida foi desvinculada. Outras parcelas e centavos preservados");
};

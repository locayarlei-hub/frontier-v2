module.exports = async function ({ assert, p, log, click, val, get, entry, finance, reopen, tally, input, edit, save, add, b, reserve, useReserve, unlink }) {
  const verifyUnlinked=async old=>{
   const f=await entry(old.id);
   for(let key of ['reserveUse','reserveKey','reserveTarget','reserveAccountId','reserveSourceType','reserveSourceId','reserveGoal'])assert.equal(Object.hasOwn(f,key),false,key+' persisted');
   for(let key of ['amount','accountId','type','sourceType','sourceId','date','category','status','description','note','createdAt','nature','groupId','installment','installments'])assert.deepEqual(f[key],old[key],key+' changed');
   assert.equal((await get('finance')).filter(x=>x.id===old.id).length,1);
  };
  const closeForm=()=>click('#financeForm [data-close]');
  const checkSelected=async f=>{assert.ok(await p.isVisible('#fUseReserveTarget'));assert.equal(await val('fUseReserveTarget'),f.reserveKey)};
  const assertTotals=async expected=>assert.deepEqual(await tally(),expected);

  const expense=await useReserve();const second=await add({fType:'reserve',fCategory:'Outro',fReserveTarget:"Curso",fAccount:b,fDescription:"Curso B",fAmount:"500"});await edit(expense.id);await checkSelected(expense);
  const target=await p.locator("#fUseReserveTarget option").filter({hasText:"(B)"}).getAttribute("value");await p.selectOption('#fUseReserveTarget',target);assert.equal(await val("fAccount"),b);await save();await reopen();const moved=await entry(expense.id);assert.equal(moved.reserveAccountId,b);assert.equal(moved.reserveKey,target);assert.equal(moved.accountId,b);assert.equal((await tally())[1],"R$ 900,00");
  await edit(moved.id);await unlink();await input({fCategory:"Alimentação"});assert.equal(await val("fUseReserveTarget"),"");await save();await reopen();await verifyUnlinked({...moved,category:"Alimentação"});await assertTotals(["R$ 2.600,00","R$ 1.300,00","R$ 1.300,00","R$ 400,00"]);assert.deepEqual(await entry(second.id),second);assert.deepEqual(await entry(reserve.id),reserve);log('Troca de reservas homônimas com contas diferentes e nova categoria sem reativar vínculo OK');
};

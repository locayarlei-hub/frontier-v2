module.exports = async function ({ assert, p, log, click, val, run, state, get, entry, finance, reopen, tally, input, save, open, add, unlink }) {
  const verifyUnlinked=async old=>{
   const f=await entry(old.id);
   for(let key of ['reserveUse','reserveKey','reserveTarget','reserveAccountId','reserveSourceType','reserveSourceId','reserveGoal'])assert.equal(Object.hasOwn(f,key),false,key+' persisted');
   for(let key of ['amount','accountId','type','sourceType','sourceId','date','category','status','description','note','createdAt','nature','groupId','installment','installments'])assert.deepEqual(f[key],old[key],key+' changed');
   assert.equal((await get('finance')).filter(x=>x.id===old.id).length,1);
  };
  const closeForm=()=>click('#financeForm [data-close]');
  const checkSelected=async f=>{assert.ok(await p.isVisible('#fUseReserveTarget'));assert.equal(await val('fUseReserveTarget'),f.reserveKey)};
  const assertTotals=async expected=>assert.deepEqual(await tally(),expected);

  await run("openFinanceSection","debts");await click("[data-open-debt]:visible");await input({debtCreditor:"Teste",debtName:"Acordo",debtOriginal:"500",debtBalance:"500",debtInstallmentAmount:"100",debtInstallments:"5",debtNextDate:"2026-05-20"});await click("#debtSubmitBtn");await p.waitForSelector('#debtModal',{state:"hidden"});let id=(await get('debts'))[0].id;
  await run("openFinanceSection","movements");const expense=await add({fDescription:"Pagamento",fCategory:"Dívidas",fSourceId:id,fUseReserveTarget:1,fAmount:"500"});assert.equal(expense.sourceId,id);assert.equal(expense.reserveUse,true);assert.equal((await get("debts"))[0].status,"Quitada");
  await run("openFinanceSection","debts");await click('#debt-card-'+id+' button:has-text("Histórico")');await click('#debtHistoryBody button:has-text("Editar")');await checkSelected(expense);await unlink();assert.equal(await val('fSourceId'),id);await save();await reopen();await verifyUnlinked(expense);const d=(await get('debts'))[0];assert.deepEqual([d.status,d.paidInstallments,d.balance],['Quitada',5,0]);await assertTotals(['R$ 2.500,00','R$ 800,00','R$ 1.700,00','R$ 500,00']);await run('openDebtHistory',id);assert.equal(await p.locator('#debtHistoryBody tbody tr').count(),1);log('Histórico da dívida preservado (5/5), R$ 500 contabilizados uma vez, R$ 800 reservados');
};

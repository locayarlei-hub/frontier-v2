module.exports = async function ({
  newReserve,
  open,
  p,
  input,
  a,
  save,
  reopen,
  assert,
  tally,
  options,
  closeForm,
  useReserve,
  val,
  snapshot,
  watch,
  click,
  errorMsg,
  log,
}) {
  await newReserve({
    fAccount: '',
    fReserveTarget: 'Curso',
    fAmount: '100',
    fDescription: 'Livre',
  });
  await open();
  const key = await p
    .locator('#fUseReserveTarget option')
    .filter({ hasText: '(Sem conta)' })
    .getAttribute('value');
  const aKey = await p
    .locator('#fUseReserveTarget option')
    .filter({ hasText: '(A)' })
    .getAttribute('value');
  await input({ fDescription: 'Compra', fAccount: a, fUseReserveTarget: key, fAmount: '100' });
  await save();
  await reopen();
  assert.equal((await tally())[1], 'R$ 800,00');
  await open();
  assert.deepEqual(await options(), ['', aKey]);
  await closeForm();
  await useReserve({ fUseReserveTarget: aKey, fAmount: '800' });
  assert.equal((await tally())[1], 'R$ 0,00');
  await open();
  assert.deepEqual(await options(), ['']);
  assert.equal(await p.isVisible('#fUseReserveTarget'), false);
  await input({ fDescription: 'Formulário antigo', fAccount: a, fAmount: '0,01' });
  await p.evaluate((key) => {
    document.querySelector('#fUseReserveTarget').add(new Option('Anterior', key, false, true));
  }, key);
  assert.equal(await val('fUseReserveTarget'), key);
  const before = await snapshot();
  await watch();
  await click('#financeSubmitBtn');
  assert.equal(await p.isVisible('#financeModal'), true);
  assert.match(await errorMsg(), /apenas R\$ 0,00/);
  assert.deepEqual(await p.evaluate(() => window.writes), []);
  await reopen();
  assert.deepEqual(await snapshot(), before);
  log(
    'Reservas homônimas em A e sem conta não misturadas. Rejeitou escolha desatualizada na criação',
  );
};

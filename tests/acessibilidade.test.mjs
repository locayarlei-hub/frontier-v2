import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { aba, abrir, dados, iniciar, recarregar } from './apoio/navegador.mjs';

let ambiente;
before(async (t) => {
  ambiente = await iniciar(t);
});

async function conferirFoco(p, seletor) {
  assert.equal(await p.locator(seletor + ':focus').count(), 1, 'Foco esperado em ' + seletor);
}

const adicionar = '#finance .page-head [onclick*="openFinanceModal"]';
for (const celular of [false, true]) {
  test(
    'Teclado · movimentação, Tab, Shift+Tab e Esc em ' + (celular ? 'celular' : 'computador'),
    async (t) => {
      const p = await abrir(t, ambiente, { celular });
      await aba(p, 'finance');
      await p.press(adicionar, 'Enter');
      const janela = p.getByRole('dialog', { name: 'Nova movimentação' });
      assert.ok(await janela.isVisible());
      assert.equal(await p.locator('#financeModal').evaluate((el) => el.matches(':modal')), true);
      await conferirFoco(p, '#fType');
      await p.keyboard.press('Tab');
      await conferirFoco(p, '#fAmount');
      await p.keyboard.press('Shift+Tab');
      await p.keyboard.press('Shift+Tab');
      await conferirFoco(p, '#financeModal .close-btn');
      await p.keyboard.press('Shift+Tab');
      await conferirFoco(p, '#financeSubmitBtn');
      await p.keyboard.press('Tab');
      await conferirFoco(p, '#financeModal .close-btn');
      await p.keyboard.press('Escape');
      await janela.waitFor({ state: 'hidden' });
      await conferirFoco(p, adicionar);
    },
  );
}

test('Descartar uma edição exige confirmação e preserva o conteúdo se a pessoa desistir', async (t) => {
  const p = await abrir(t, ambiente);
  await aba(p, 'finance');
  await p.press(adicionar, 'Enter');
  await p.fill('#fDescription', 'Manter este rascunho');
  const perguntas = [];
  p.on('dialog', async (d) => {
    perguntas.push(d.message());
    if (perguntas.length === 1) await d.dismiss();
    else await d.accept();
  });
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => globalThis.document.querySelector('#financeModal').open);
  assert.equal(await p.inputValue('#fDescription'), 'Manter este rascunho');
  await p.click('#financeModal .close-btn');
  await p.waitForSelector('#financeModal', { state: 'hidden' });
  assert.deepEqual(perguntas, Array(2).fill('Descartar as alterações não salvas?'));
  assert.deepEqual((await dados(p)).finance, []);
  await conferirFoco(p, adicionar);
});

test('Nomes acessíveis · diálogos, campos, páginas e seções financeiras', async (t) => {
  const p = await abrir(t, ambiente);
  const modais = p.locator('dialog.modal');
  assert.equal(await modais.count(), 19);
  assert.ok(
    await modais.evaluateAll((lista) =>
      lista.every((el) => {
        const id = el.getAttribute('aria-labelledby');
        return (
          id &&
          el.querySelector('h2')?.id === id &&
          el.querySelector('.close-btn')?.ariaLabel === 'Fechar'
        );
      }),
    ),
  );
  assert.deepEqual(
    await p
      .locator('input:not([type=hidden]),select,textarea,[contenteditable]')
      .evaluateAll((lista) =>
        lista
          .filter(
            (el) => !el.labels?.length && !el.ariaLabel && !el.hasAttribute('aria-labelledby'),
          )
          .map((el) => el.id),
      ),
    [],
  );
  await p.press('.skip-link[href="#main"]', 'Enter');
  await conferirFoco(p, '#main');
  await p.press('[data-page="finance"]', 'Enter');
  await conferirFoco(p, '#finance h1');
  assert.equal(
    await p.getByRole('button', { name: 'Finanças', exact: true }).getAttribute('aria-current'),
    'page',
  );
  assert.ok(await p.getByRole('searchbox', { name: 'Buscar em todo o Frontier' }).isVisible());
  assert.equal(await p.locator('.finance-toolbar [aria-label]').count(), 7);
  await p.press('[data-finance-section="debts"]', 'Space');
  assert.equal(await p.getByRole('button', { name: /Dívidas/, pressed: true }).count(), 1);
  assert.equal(
    await p.locator('[data-finance-section="movements"]').getAttribute('aria-pressed'),
    'false',
  );
});

test('Adicionar e buscar por teclado · atalhos, resultados e janelas sobrepostas', async (t) => {
  const p = await abrir(t, ambiente);
  await p.evaluate(async () => {
    const api = globalThis.FrontierBackend,
      u = await api.getCurrentUser();
    await api.saveState(u, {
      ...(await api.loadState(u)),
      projects: [
        {
          id: 'p1',
          name: 'Aprender teclado',
          type: 'personal',
          status: 'Planejando',
          category: 'Pessoal',
        },
      ],
    });
  });
  await recarregar(p);
  await p.press('#quickAddBtn', 'Enter');
  assert.equal(await p.getAttribute('#quickAddBtn', 'aria-expanded'), 'true');
  await conferirFoco(p, '#quickAddMenu button:first-child');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  await conferirFoco(p, '#fType');
  await p.keyboard.press('Escape');
  await conferirFoco(p, '#quickAddBtn');
  assert.equal(await p.getAttribute('#quickAddBtn', 'aria-expanded'), 'false');
  await p.fill('#globalSearch', 'teclado');
  await p.keyboard.press('ArrowDown');
  await conferirFoco(p, '#globalSearchResults button');
  await p.keyboard.press('Escape');
  await conferirFoco(p, '#globalSearch');
  assert.ok(await p.isHidden('#globalSearchResults'));
  await aba(p, 'projects');
  const card = p.getByRole('button', { name: 'Aprender teclado', exact: true });
  await card.press('Enter');
  const editar = '#projectDetailModal button[onclick*="openProjectEdit"]';
  await p.press(editar, 'Enter');
  await conferirFoco(p, '#peName');
  await p.keyboard.press('Escape');
  await conferirFoco(p, editar);
  await p.keyboard.press('Escape');
  await conferirFoco(p, '#projectsGrid .card-open');
});

function luminancia(rgb) {
  const [r, g, b] = rgb
    .match(/\d+/g)
    .map((n) => Number(n) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test('Contraste · ações principais e filtros ativos nas quatro aparências', async (t) => {
  const p = await abrir(t, ambiente);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  for (const tema of ['dark', 'light', 'barbie', 'kuromi']) {
    await aba(p, 'settings');
    await p.selectOption('#settingsTheme', tema);
    await p.click('#settingsForm button[type=submit]');
    await p.getByText('Preferências salvas.', { exact: true }).last().waitFor();
    await aba(p, 'finance');
    assert.equal(await p.evaluate(() => globalThis.localStorage.getItem('frontier_theme')), tema);
    for (const seletor of ['#quickAddBtn', adicionar, '.finance-section-tabs button.active']) {
      const [texto, fundo, imagem] = await p.locator(seletor).evaluate((el) => {
        const css = globalThis.getComputedStyle(el);
        return [css.color, css.backgroundColor, css.backgroundImage];
      });
      assert.equal(imagem, 'none');
      assert.match(fundo, /^rgb\(/);
      const a = luminancia(texto),
        b = luminancia(fundo);
      const contraste = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(contraste >= 4.5, tema + ' ' + seletor + ' ' + contraste);
    }
  }
});

test('Texto ampliado e movimento reduzido · controles visíveis em 320 px', async (t) => {
  const p = await abrir(t, ambiente, { celular: true });
  await p.setViewportSize({ width: 320, height: 640 });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.locator('html').evaluate((el) => {
    el.style.fontSize = '200%';
  });
  for (const id of ['dashboard', 'settings', 'finance']) {
    await aba(p, id);
    assert.equal(await p.locator('html').evaluate((el) => el.scrollWidth), 320, id);
  }
  assert.equal(
    await p.locator('html').evaluate((el) => globalThis.getComputedStyle(el).scrollBehavior),
    'auto',
  );
  assert.ok((await p.locator('#globalSearch').boundingBox()).width >= 120);
  await p.press(adicionar, 'Enter');
  await conferirFoco(p, '#fType');
  // A largura intrínseca do controle de data varia com a fonte instalada.
  for (const fonte of ['', 'DejaVu Sans', 'monospace']) {
    const medidas = await p.locator('#financeModal .modal-card').evaluate((el, familia) => {
      const data = el.querySelector('#fDate');
      data.style.fontFamily = familia;
      return {
        largura: el.clientWidth,
        conteudo: el.scrollWidth,
        direita: el.getBoundingClientRect().right,
        campo: data.getBoundingClientRect().width,
        rotulo: data.closest('label').getBoundingClientRect().width,
      };
    }, fonte);
    assert.equal(medidas.conteudo, medidas.largura, fonte || 'fonte do sistema');
    assert.ok(medidas.direita <= 320 && medidas.campo <= medidas.rotulo, JSON.stringify(medidas));
  }
  await p.locator('#fDate').evaluate((el) => el.style.removeProperty('font-family'));
  for (let i = 0; i < 20; i++) {
    const resultado = await p.evaluate(() => {
      const el = globalThis.document.activeElement;
      const r = el.getBoundingClientRect(),
        css = globalThis.getComputedStyle(el);
      const centro = el.ownerDocument.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return {
        id: el.id || el.className,
        visivel:
          el.contains(centro) && css.outlineStyle !== 'none' && css.transitionDuration === '0s',
      };
    });
    assert.ok(resultado.visivel, resultado.id);
    if (resultado.id === 'financeSubmitBtn') return;
    await p.keyboard.press('Tab');
  }
  assert.fail('O foco não chegou ao botão Salvar');
});

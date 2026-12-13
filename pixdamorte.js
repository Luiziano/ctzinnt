/*
  PIX DA MORTE — lista AO VIVO de quem está no mundo do Minecraft.
  Quem manda a lista é o app "CTzinNT Live Helper" (no PC da live), pelo canal abaixo.
  A seção só aparece no site quando o Pix da Morte está ligado no app.
*/
(() => {
  const CANAL = new URLSearchParams(location.search).get('canal') || 'ctzinnt-pixdamorte-q7x2k9m4';  // o mesmo do app
  const PIX = 'https://livepix.gg/ctzinnt';
  const VELHO = 5 * 60 * 1000;                   // sem notícia do app há 5 min = fora do ar

  const sec = document.getElementById('morte');
  if (!sec) return;
  const $ = (s) => sec.querySelector(s);
  let atual = null;

  function mostra(d) {
    atual = d;
    const ligado = d && d.on && Date.now() - (d.t || 0) < VELHO;
    sec.hidden = !ligado;
    if (!ligado) return;
    $('.mt-valor').textContent = d.v || 'R$ 1,00';
    const l = Array.isArray(d.l) ? d.l : [];
    $('.mt-qtd').textContent = l.length === 1 ? '1 pessoa no jogo' : `${l.length} pessoas no jogo`;
    const ul = $('.mt-lista');
    const antes = new Map([...ul.children].map((li) => [li.dataset.k, li]));
    const novos = [];
    l.forEach(([n, nome]) => {
      const k = n + '|' + nome;
      let li = antes.get(k);
      if (li) { antes.delete(k); } else {
        li = document.createElement('li');
        li.dataset.k = k;
        li.className = 'entra';
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = '<span class="mt-n"></span><span class="mt-nome"></span><span class="mt-copia">copiar</span>';
        b.querySelector('.mt-n').textContent = n;
        b.querySelector('.mt-nome').textContent = nome;
        b.title = `Copiar o número ${n}`;
        b.addEventListener('click', () => copia(String(n), nome));
        li.appendChild(b);
      }
      novos.push(li);
    });
    for (const li of antes.values()) { li.classList.add('sai'); setTimeout(() => li.remove(), 400); }
    novos.forEach((li) => ul.appendChild(li));
    $('.mt-vazio').hidden = l.length > 0;
  }

  let toastT;
  function copia(n, nome) {
    const ok = () => {
      const t = $('.mt-toast');
      t.textContent = `Número ${n} copiado! Cole na mensagem do pix para eliminar ${nome}`;
      t.classList.add('on');
      clearTimeout(toastT);
      toastT = setTimeout(() => t.classList.remove('on'), 3200);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(n).then(ok, ok); else ok();
  }

  function recebe(txt) {
    try { const d = JSON.parse(txt); if (d && typeof d === 'object' && 'on' in d) mostra(d); } catch {}
  }

  // 1) última lista enviada pelo app
  fetch(`https://ntfy.sh/${CANAL}/json?poll=1&since=12h`)
    .then((r) => r.text())
    .then((t) => {
      const linhas = t.trim().split('\n').filter(Boolean);
      for (let i = linhas.length - 1; i >= 0; i--) {
        const m = JSON.parse(linhas[i]);
        if (m.event === 'message') { recebe(m.message); break; }
      }
    })
    .catch(() => {});

  // 2) ao vivo: cada mudança chega na hora
  function conecta() {
    const es = new EventSource(`https://ntfy.sh/${CANAL}/sse`);
    es.onmessage = (e) => { try { const m = JSON.parse(e.data); if (m.event === 'message') recebe(m.message); } catch {} };
    es.onerror = () => { es.close(); setTimeout(conecta, 5000); };
  }
  conecta();

  // se o app parar de avisar, a seção some sozinha
  setInterval(() => { if (atual) mostra(atual); }, 30000);
  $('.mt-pix').href = PIX;
})();

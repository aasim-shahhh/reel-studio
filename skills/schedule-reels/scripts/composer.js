window.RS = (() => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const btn = t => [...document.querySelectorAll('[role=button],a,button')].filter(e => e.innerText && e.innerText.trim() === t);
  // Meta puts zero-width characters around the account name.
  const clean = s => s.replace(/[\u200b-\u200d\ufeff]/g, '').trim();
  const text = () => document.body.innerText;
  const until = async (test, seconds, error) => {
    for (let i = 0; i < seconds * 2; i++) { const v = test(); if (v) return v; await wait(500); }
    throw new Error(error);
  };
  const clearInputs = () => document.querySelectorAll('input[type=file]').forEach(e => e.remove());
  // A click on "Add video" opens the system file window, which the browser tools cannot use.
  // Keep the file input on the page instead, with a name that `find` can see.
  const holdInputs = () => {
    if (window.__rsClick) return;
    window.__rsClick = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
      if (this.type !== 'file') return window.__rsClick.call(this);
      this.setAttribute('aria-label', 'reel file input');
      if (!this.isConnected) document.body.appendChild(this);
    };
  };
  const onlyTarget = (label, account) => label.includes(account) && !/ and |\n.*\S|\+\s*\d/.test(clean(label));
  return {
    async open(account) {
      const box = () => document.querySelector('[role=combobox]');
      await until(() => box() && btn('Add video').length, 25, 'form did not load');
      await wait(2000);
      box().click();
      await until(() => document.querySelector('[role=option]'), 5, 'account list did not open');
      const names = [...document.querySelectorAll('[role=option]')].map(e => clean(e.innerText));
      if (!names.some(n => n.includes(account))) throw new Error('account not in list: ' + names.join(' | '));
      // Add the wanted account first, because the form may not allow an empty selection.
      for (const n of names.sort((a, b) => b.includes(account) - a.includes(account))) {
        const o = [...document.querySelectorAll('[role=option]')].find(e => clean(e.innerText) === n);
        if (o && (o.getAttribute('aria-selected') === 'true') !== n.includes(account)) { o.click(); await wait(900); }
      }
      box().click();
      await wait(1200);
      const label = box().innerText;
      if (!onlyTarget(label, account)) throw new Error('wrong target: ' + label);
      holdInputs();
      btn('Add video')[0].click();
      await until(() => document.querySelector('input[type=file]'), 5, 'no file input');
      return 'target: ' + clean(label);
    },
    async uploaded(name, last) {
      for (let i = 0; i < 28; i++) {
        const t = text(), k = t.indexOf(name);
        if (k >= 0 && /100%/.test(t.slice(k, k + name.length + 60))) return true;
        await wait(1000);
      }
      if (last) throw new Error('upload not finished');
      return false;
    },
    caption() {
      clearInputs();
      const box = document.querySelector('[role=textbox][contenteditable=true]');
      if (box.innerText.trim()) throw new Error('caption box is not empty');
      box.focus();
      return 'ready to type';
    },
    async pickCover() {
      await wait(500);
      btn('Upload image')[0].click();
      (await until(() => btn('Upload Image')[0], 5, 'no Upload Image button')).click();
      await until(() => document.querySelector('input[type=file]'), 5, 'no cover input');
      return 'cover input ready';
    },
    async toSchedule(line, order) {
      await until(() => btn('Change Image').length, 25, 'cover missing');
      clearInputs();
      if (!text().includes(line)) throw new Error('caption missing');
      await wait(2500);
      for (let i = 0; i < 8 && !btn('Schedule').length; i++) { btn('Next')[0]?.click(); await wait(2500); }
      if (!btn('Schedule').length) throw new Error('no Schedule option');
      btn('Schedule')[0].click();
      const d = await until(() => document.querySelector('input[placeholder*=yyyy]'), 8, 'no date field');
      if (!d.placeholder.startsWith(order)) throw new Error('date order is ' + d.placeholder);
      d.focus(); d.select();
      return d.value;
    },
    async field(name) {
      await wait(600);
      document.querySelector(`[role=spinbutton][aria-label=${name}]`).focus();
      return name;
    },
    async schedule(account, line, goal) {
      await wait(800);
      const d = new Date(document.querySelector('input[placeholder*=yyyy]').value);
      const spin = [...document.querySelectorAll('[role=spinbutton]')].map(e => Number(e.getAttribute('aria-valuenow')));
      const now = [d.getFullYear(), d.getMonth() + 1, d.getDate(), ...spin];
      if (JSON.stringify(now) !== JSON.stringify(goal)) throw new Error('date or time is ' + now + ', wanted ' + goal);
      const t = text();
      if (!t.includes(line)) throw new Error('caption missing');
      if (!t.includes(account) || t.includes(' and ' + account) || t.includes(account + ' and ')) throw new Error('wrong target');
      const b = btn('Schedule');
      if (b.length !== 2) throw new Error(b.length + ' Schedule buttons, wanted 2');
      b[1].click();
      return until(() => (text().match(/Your reel is scheduled[^\n]*/) || [])[0], 30, 'no confirmation: read the Scheduled list before any retry');
    },
    async list() {
      const seen = new Set();
      const grab = () => {
        let cap = '';
        for (const l of text().split('\n').map(s => s.trim()).filter(Boolean)) {
          const m = l.match(/^(\d{1,2} [A-Z][a-z]{2} 20\d\d)/);
          if (m && cap) { seen.add(m[1] + '|' + cap); cap = ''; } else if (!m && l.length > 25) cap = l.slice(0, 22);
        }
      };
      const boxes = [...document.querySelectorAll('div')].filter(e => e.clientHeight > 200 && e.scrollHeight > e.clientHeight + 80 && /auto|scroll/.test(getComputedStyle(e).overflowY));
      grab();
      for (let i = 0; i < 20; i++) { boxes.forEach(e => { e.scrollTop += 400; }); await wait(900); grab(); }
      return [...seen].join('\n');
    },
  };
})();

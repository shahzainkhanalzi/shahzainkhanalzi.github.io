{
  // Your contact details. Fill one in and it appears in the contact box; empty ones stay hidden.
  const CONTACT = {
    email: 'shahzainkhanalzi@gmail.com', // the main line, with a copy button
    whatsapp: '',  // country code and number, e.g. +92 300 0000000
    linkedin: '',  // full link
    instagram: '', // full link
  };

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };

  const addLink = (text, href) => {
    const a = el('a', '', text);
    a.href = href;
    const li = el('li');
    li.append(a);
    $('links').append(li);
  };
  if (CONTACT.email) addLink('GitHub', 'https://github.com/Shahzain-Khan-CEO');
  if (CONTACT.whatsapp) addLink('WhatsApp: ' + CONTACT.whatsapp, 'https://wa.me/' + CONTACT.whatsapp.replace(/\D/g, ''));
  if (CONTACT.linkedin) addLink('LinkedIn', CONTACT.linkedin);
  if (CONTACT.instagram) addLink('Instagram', CONTACT.instagram);

  const copyLabel = CONTACT.email ? 'Copy email address' : 'Copy profile link';
  const copyText = CONTACT.email || 'https://github.com/Shahzain-Khan-CEO';
  if (CONTACT.email) { $('address').textContent = CONTACT.email; $('address').href = 'mailto:' + CONTACT.email; }
  $('copy').textContent = copyLabel;
  $('copy').addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(copyText); } catch { ok = false; }
    $('copy').textContent = ok ? 'Copied' : 'Select the text to copy';
    setTimeout(() => { $('copy').textContent = copyLabel; }, 1800);
  });

  // the skill areas, in the order of the buttons
  const LAYERS = [
    ['Games', 'Game development is my speciality', 'I plan the idea, build the world and give the player a reason to explore it. Treasure Hunt in Mohenjo-daro is the one to look at first.', ['Game design', '3D worlds', 'Coding']],
    ['Software', 'Software developer and engineer', 'From the first plan to a tested app. AROLOP is a full Windows app with a Python backend, an Electron window and 97 automated tests.', ['Python', 'JavaScript', 'Electron']],
    ['Security', 'Ethical hacker', 'I look for weak points the way an attacker would, so they can be fixed first. I only test systems when the owner has given permission.', ['Ethical hacking', 'Security checks', 'With permission only']],
    ['AI', 'Assistants that do the work', 'AROLOP listens in Roman Urdu or English, chooses from 85 built-in tools and does the job on your computer. It can also run on a local model without internet.', ['Claude', 'OpenAI', 'Offline models']],
    ['Graphics', 'Graphic design and logos', 'Logos, crests and wordmarks for my companies, my football team and my missions. They are all in the Work Matrix above.', ['Logos', 'Crests', 'Wordmarks']],
    ['Video', 'Video editing', 'I cut, title and finish video for my own projects, from game trailers to short clips.', ['Editing', 'Titles', 'Trailers']],
    ['Rockets', 'Building rockets with Milkeyspace', 'Milkeyspace is my own space company, and its goal is to build rockets.', ['Milkeyspace', 'Rockets', 'Space']],
    ['People', 'Understanding how people think', 'I am good at reading how people think and what they expect. I use that when I decide how a game or an app should behave.', ['Logic', 'Human behaviour']],
    ['Fitness', 'Physically very fit', 'I am as active away from the screen as I am on it, and I have my own football team, Indus FC, here in Larkana.', ['Physical fitness', 'Football']],
  ];
  const tabs = [...$('tabs').children];
  const pick = (i, focus) => {
    const [name, title, text, chips] = LAYERS[i];
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; });
    if (focus) tabs[i].focus();
    const ul = el('ul', 'chips');
    chips.forEach((c) => ul.append(el('li', '', c)));
    $('layer').setAttribute('aria-labelledby', tabs[i].id);
    $('layer').replaceChildren(el('p', 'label', `Skill 0${i + 1} // ${name}`), el('h5', '', title), el('p', '', text), ul);
    $('tabs').dispatchEvent(new CustomEvent('pick', { detail: i })); // motion.js changes the picture
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(i));
    t.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); pick((i + step + tabs.length) % tabs.length, true); }
    });
  });

  // work filter
  const filters = [...$('filters').children];
  filters.forEach((b) => b.addEventListener('click', () => {
    filters.forEach((f) => f.setAttribute('aria-pressed', String(f === b)));
    const f = b.dataset.f;
    $('grid').classList.toggle('some', f !== 'all');
    for (const card of $('grid').children) card.hidden = f !== 'all' && !card.dataset.c.split(' ').includes(f);
  }));
}

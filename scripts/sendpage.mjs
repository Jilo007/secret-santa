// Builds send.html: a PRIVATE, local-only page listing each person's ready-to-send message
// with Copy / WhatsApp buttons and a "sent" tick. Generated from links.csv; never upload it.
//   npm run send
import { readFileSync, writeFileSync } from 'node:fs';

const rows = readFileSync('links.csv', 'utf8').replace(/^﻿/, '').trim().split(/\r?\n/).slice(1)
  .map(l => l.match(/^"((?:[^"]|"")*)","((?:[^"]|"")*)"$/).slice(1).map(s => s.replace(/""/g, '"')));
if (!rows.length) throw new Error('links.csv is empty. Run the draw first.');

const message = (name, link) => `🎅 Hi ${name.split(' ')[0]}! It's Secret Santa time. Here's your private link:

${link}

Open it on your own phone (not in incognito), type your full name exactly as: ${name}
Then tap the gift to see who you're buying for.

⚠️ The link locks to the first phone that opens it, so don't forward it. Keep your match a secret! 🤫`;

const data = rows.map(([name, link]) => ({ name, link, msg: message(name, link) }));
// Unique per draw, so "sent" ticks from an older draw don't carry over.
const drawId = rows[0][1].split('#k=')[1].slice(0, 8);

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Send Secret Santa links (PRIVATE)</title>
<style>
:root{--bg:#0f3b2e;--card:#fdf6ec;--ink:#2a1a14;--red:#c8202f;--gold:#f2c14e;--green:#1f8a5b;--muted:#7a6a5e}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,Segoe UI,sans-serif}
header{position:sticky;top:0;z-index:2;background:var(--bg);color:#fdf6ec;padding:1rem 1.25rem .75rem;box-shadow:0 6px 16px -8px #000}
h1{margin:0 0 .25rem;font-size:1.4rem}
.warn{background:#fff3cd;color:#5c4400;border-radius:.5rem;padding:.5rem .75rem;font-size:.9rem;margin:.5rem 0}
.bar{display:flex;gap:.75rem;align-items:center;flex-wrap:wrap}
.progress{flex:1;min-width:10rem;height:.6rem;background:#ffffff22;border-radius:1rem;overflow:hidden}
.progress i{display:block;height:100%;background:var(--gold);width:0;transition:width .3s}
input[type=search]{font:inherit;padding:.45rem .75rem;border-radius:.5rem;border:0;min-width:12rem}
label.hide{font-size:.9rem;display:flex;gap:.35rem;align-items:center;cursor:pointer}
main{max-width:46rem;margin:0 auto;padding:1rem 1.25rem 4rem;display:grid;gap:.75rem}
.card{background:var(--card);border-radius:.9rem;padding:1rem;display:grid;gap:.6rem;border-left:6px solid var(--red)}
.card.sent{border-left-color:var(--green);opacity:.6}
.top{display:flex;justify-content:space-between;align-items:center;gap:.5rem;flex-wrap:wrap}
.name{font-weight:700;font-size:1.1rem}
.tick{display:flex;gap:.4rem;align-items:center;font-size:.95rem;color:var(--muted);cursor:pointer}
.tick input{width:1.2rem;height:1.2rem;accent-color:var(--green)}
pre{margin:0;white-space:pre-wrap;word-break:break-all;font:inherit;font-size:.92rem;background:#fff;border:1px solid #e4d8c7;border-radius:.5rem;padding:.6rem .75rem;max-height:7.5rem;overflow:auto}
.btns{display:flex;gap:.5rem;flex-wrap:wrap}
button,a.btn{font:600 .95rem system-ui,sans-serif;padding:.55rem .9rem;border-radius:.5rem;border:0;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:.35rem}
.copy{background:var(--red);color:#fff}.copy.done{background:var(--green)}
.link{background:transparent;color:var(--ink);border:2px solid #d9cbb8}
.wa{background:#25d366;color:#08311a}
.empty{color:#fdf6ec;text-align:center;opacity:.8}
</style></head><body>
<header>
<h1>🎁 Send Secret Santa links</h1>
<div class="warn">🔒 Private: this page contains everyone's links. Don't share it or upload it. Send each person <b>only their own</b> message, in a private chat (not a group).</div>
<div class="bar">
<span id="count"></span><div class="progress"><i id="prog"></i></div>
<input type="search" id="q" placeholder="Find a name…" aria-label="Find a name">
<label class="hide"><input type="checkbox" id="hideSent"> Hide sent</label>
</div>
</header>
<main id="list"></main>
<script>
const DATA=${JSON.stringify(data).replace(/</g, '\\u003c')};
const KEY='santa-sent-${drawId}';
const sent=new Set(JSON.parse(localStorage.getItem(KEY)||'[]'));
const save=()=>localStorage.setItem(KEY,JSON.stringify([...sent]));
const $=id=>document.getElementById(id);
async function copy(text,btn,label){
  try{await navigator.clipboard.writeText(text)}
  catch{const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();document.execCommand('copy');t.remove()}
  btn.textContent='✓ Copied';btn.classList.add('done');setTimeout(()=>{btn.textContent=label;btn.classList.remove('done')},1600);
}
function render(){
  const q=$('q').value.trim().toLowerCase(),hide=$('hideSent').checked;
  $('list').replaceChildren();
  const shown=DATA.filter(d=>d.name.toLowerCase().includes(q)&&!(hide&&sent.has(d.name)));
  for(const d of shown){
    const c=document.createElement('section');c.className='card'+(sent.has(d.name)?' sent':'');
    c.innerHTML='<div class="top"><span class="name"></span><label class="tick"><input type="checkbox"> Sent</label></div><pre></pre><div class="btns"><button class="copy">📋 Copy message</button><button class="link">🔗 Copy link only</button><a class="btn wa" target="_blank" rel="noopener">💬 WhatsApp</a></div>';
    c.querySelector('.name').textContent=d.name;
    c.querySelector('pre').textContent=d.msg;
    const tick=c.querySelector('.tick input');tick.checked=sent.has(d.name);
    tick.onchange=()=>{tick.checked?sent.add(d.name):sent.delete(d.name);save();update();if(hide)render();else c.classList.toggle('sent',tick.checked)};
    const b1=c.querySelector('.copy');b1.onclick=()=>copy(d.msg,b1,'📋 Copy message');
    const b2=c.querySelector('.link');b2.onclick=()=>copy(d.link,b2,'🔗 Copy link only');
    // No phone number: WhatsApp opens with the message typed and lets you pick the contact.
    c.querySelector('.wa').href='https://wa.me/?text='+encodeURIComponent(d.msg);
    $('list').append(c);
  }
  if(!shown.length){const p=document.createElement('p');p.className='empty';p.textContent=hide&&!q?'🎉 All sent!':'No matching names.';$('list').append(p)}
  update();
}
function update(){$('count').textContent=sent.size+' / '+DATA.length+' sent';$('prog').style.width=(100*sent.size/DATA.length)+'%'}
$('q').oninput=render;$('hideSent').onchange=render;render();
</script></body></html>
`;

writeFileSync('send.html', html);
console.log(`send.html ready with ${data.length} people. Open it in your browser (it stays on this computer).`);

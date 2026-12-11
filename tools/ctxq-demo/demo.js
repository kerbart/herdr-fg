<script>
(() => {
/* Illustrative output: same shape as the real CLI (source:lines, score, breadcrumb),
   with sample data. */
const S = [
  { cmd: '', out: [], hold: 350 },
  { cmd: 'setup', index: true,
    out: [
      '<span class="g">✓</span> claude code  <span class="m">registered</span>',
      '<span class="g">✓</span> codex        <span class="m">registered</span>',
      '<span class="g">✓</span> copilot      <span class="m">registered</span>',
      '<span class="g">✓</span> gemini       <span class="m">registered</span>',
      '<span class="gap"></span>',
      '<span class="m">restart your CLIs once — that is all.</span>'
    ], hold: 1700 },
  { cmd: 'status',
    out: [
      '<span class="m">workspace</span>    ~/work/acme',
      '<span class="m">documents</span>    1 771 files · 12 898 chunks',
      '<span class="m">embedder</span>     qwen3-embedding:0.6b <span class="m">(ollama)</span>',
      '<span class="m">code graph</span>   7 languages · 4 212 symbols',
      '<span class="m">inventories</span>  docker · systemd · ports',
      '<span class="m">secrets</span>      2 files quarantined, never indexed',
      '<span class="m">freshness</span>    synced just now  <span class="g">✓</span>'
    ], hold: 1880 },
  { cmd: 'search "how do I deploy the api?"',
    out: [
      '<span class="a">0.84</span>  <span class="w">docs/deploy.md</span><span class="m">:12-31</span>   <span class="m">Deploy › API › Docker</span>',
      '      `docker compose up -d api`, then /healthz',
      '<span class="gap"></span>',
      '<span class="a">0.79</span>  <span class="w">infra/ports.md</span><span class="m">:44-47</span>   <span class="m">Ports › api</span>',
      '      api → 127.0.0.1:3042 (tunnel api.example.dev)',
      '<span class="gap"></span>',
      '<span class="a">0.71</span>  <span class="w">scripts/release.sh</span><span class="m">:1-18</span>   <span class="m">release script</span>',
      '<span class="gap"></span>',
      '<span class="m">3 sourced passages · 12 ms · offline</span>'
    ], hold: 2240 },
  { cmd: 'explore refund',
    out: [
      '<span class="a">fn</span> <span class="w">refund</span>(order_id, amount) → Result   <span class="m">src/billing/refund.rs:42</span>',
      '<span class="gap"></span>',
      '<span class="m">callers</span>   checkout::cancel   <span class="m">src/checkout.rs:118</span>',
      '          admin::reverse     <span class="m">src/admin.rs:77</span>',
      '<span class="m">callees</span>   ledger::post · notify::send',
      '<span class="gap"></span>',
      '<span class="m">linked docs</span>   docs/billing.md:60-88'
    ], hold: 2060 },
  { agent: 'claude', q: 'how do I deploy the api?',
    tool: [
      '<span class="dot-ok">●</span> <span class="w">ctxq - search</span> <span class="m">(MCP)</span>(query: "how do I deploy the api?")',
      '  <span class="m">⎿  3 passages · docs/deploy.md:12-31 · infra/ports.md:44-47</span>'
    ],
    answer: [
      '<span class="w">●</span> Run <span class="o">docker compose up -d api</span>, then check <span class="o">/healthz</span>.',
      '  <span class="m">source: docs/deploy.md:12-31</span>'
    ], hold: 2780 },
  { agent: 'codex', q: 'who calls refund()?',
    tool: [
      '<span class="m">•</span> <span class="bold">Called</span> <span class="c">ctxq.explore</span>({"symbol":"refund"})',
      '  <span class="m">└ callers: checkout::cancel, admin::reverse</span>'
    ],
    answer: [
      '<span class="w">•</span> Two callers: <span class="c">checkout::cancel</span> <span class="m">(src/checkout.rs:118)</span>',
      '  and <span class="c">admin::reverse</span> <span class="m">(src/admin.rs:77)</span>.'
    ], hold: 2780 }
];

const AGENT = {
  claude: {
    title: 'claude — ~/work/acme',
    html: '<div class="cc">' +
      '<div class="tbox welcome"><span class="o">✻</span> Welcome to <span class="w">Claude Code</span>!<br><span class="m">  cwd: ~/work/acme</span></div>' +
      '<div class="log"></div>' +
      '<div class="tbox input"><span class="m">&gt;</span> <span class="inp"></span><span class="bcur blink"></span></div>' +
      '<div class="m">  ? for shortcuts</div></div>',
    user: q => '<span class="user">&gt; <b>' + q + '</b></span>',
    spin: '<span class="o spin">✻</span> <span class="o">Pondering…</span> <span class="m">(esc to interrupt)</span>'
  },
  codex: {
    title: 'codex — ~/work/acme',
    html: '<div class="cx">' +
      '<div class="tbox head2"><b>&gt;_ OpenAI Codex</b><br><span class="m">directory: ~/work/acme</span></div>' +
      '<div class="log"></div>' +
      '<div class="input"><span class="bold">›</span> <span class="inp"></span><span class="bcur blink"></span></div>' +
      '<div class="m">  ⏎ send   ⌃J newline   ⌃C quit</div></div>',
    user: q => '<div class="user"><span class="bold">›</span> ' + q + '</div>',
    spin: '<span class="shimmer"><span class="m">•</span> <span class="bold">Working</span> <span class="m">(2s • esc to interrupt)</span></span>'
  }
};

const $ = id => document.getElementById(id);
const $args = $('d-args'), $out = $('d-out'), $prompt = $('d-prompt'), $term = $('d-term'),
      $screen = $('d-screen'), $sh = $('d-sh'), $agent = $('d-agent'), $title = $('d-title');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc = t => t.replace(/&/g,'&amp;').replace(/</g,'&lt;');

function styled(text){            // highlight quoted strings in the typed command
  return esc(text).replace(/("[^"]*"?)/g,'<span class="q">$1</span>');
}
function paint(text){ $args.innerHTML = styled(text); }
const keyDelay = () => 34 + Math.random() * 50;

async function type(text){
  $prompt.classList.add('typing');
  for (let i = 1; i <= text.length; i++){ paint(text.slice(0, i)); await sleep(keyDelay()); }
  $prompt.classList.remove('typing');
}
async function erase(text){
  $prompt.classList.add('typing');
  for (let i = text.length - 1; i >= 0; i--){ paint(text.slice(0, i)); await sleep(14); }
  $prompt.classList.remove('typing');
}
function line(host, html){
  const d = document.createElement('div');
  d.className = 'ln'; d.innerHTML = html; host.appendChild(d);
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('in')));
  return d;
}
async function show(lines, host){
  for (const html of lines){
    line(host, html);
    await sleep(html.includes('gap') ? 40 : 170);
  }
}

const FILES = ['README.md','docs/deploy.md','docs/billing.md','infra/ports.md','src/billing/refund.rs',
  'src/checkout.rs','src/admin.rs','specs/api.pdf','scripts/release.sh','docker-compose.yml'];
async function indexing(host){    // live progress: bar + file being read, then collapses into a ✓ line
  line(host, '<span class="m">scanning</span>     ~/work/acme <span class="m">· 1 771 files</span>');
  const d = line(host, '');
  const W = 18, N = 30;
  for (let i = 1; i <= N; i++){
    const f = Math.round(1771 * i / N), c = Math.round(12898 * i / N), k = Math.round(W * i / N);
    d.innerHTML = '<span class="a">' + '█'.repeat(k) + '</span><span class="m">' + '░'.repeat(W - k) + '</span> ' +
      String(Math.round(100 * i / N)).padStart(3) + '%  <span class="m">' + FILES[i % FILES.length] + '</span>';
    await sleep(55);
  }
  await sleep(180);
  d.innerHTML = '<span class="g">✓</span> index        1 771 files → 12 898 chunks';
  await sleep(250);
}

async function swap(fn){          // fade the screen, change its content, fade back
  $screen.classList.add('fade'); await sleep(234);
  fn();
  $screen.classList.remove('fade'); await sleep(234);
}
async function toShell(){
  if (!$sh.classList.contains('off')) return;
  await swap(() => { $agent.className = 'agent'; $agent.innerHTML = ''; $sh.classList.remove('off'); $title.textContent = 'zsh — ~/work/acme'; });
}

async function agentScene(s){
  const A = AGENT[s.agent];
  await swap(() => {
    $sh.classList.add('off'); $title.textContent = A.title;
    $agent.innerHTML = A.html; $agent.className = 'agent on';
  });
  const log = $agent.querySelector('.log'), inp = $agent.querySelector('.inp'),
        bc = $agent.querySelector('.bcur');
  await sleep(630);
  bc.classList.remove('blink');
  for (let i = 1; i <= s.q.length; i++){ inp.textContent = s.q.slice(0, i); await sleep(keyDelay()); }
  bc.classList.add('blink');
  await sleep(342);                 // "enter"
  inp.textContent = '';
  line(log, A.user(esc(s.q)));
  line(log, '<span class="gap"></span>');
  const sp = line(log, A.spin);
  const glyphs = '·✢✳✶✻✽', g = sp.querySelector('.spin');
  let k = 0; const t = setInterval(() => { if (g) g.textContent = glyphs[k++ % glyphs.length]; }, 108);
  await sleep(990);
  clearInterval(t); sp.remove();
  await show(s.tool, log);
  line(log, '<span class="gap"></span>');
  await sleep(675);
  await show(s.answer, log);
}

async function intro(){
  await sleep(2420);                // big wordmark + big cursor, before shrinking
  $term.classList.add('on');
  $prompt.classList.add('dsmall');
  await sleep(810);
  $prompt.classList.add('dip');     // swap to the terminal font while invisible
  await sleep(135);
  $prompt.classList.add('mono');
  $prompt.classList.remove('dip');
  await sleep(270);
}

async function run(){
  if (reduce){                      // no animation: show one finished scene
    $term.classList.add('on'); $prompt.classList.add('dsmall', 'mono');
    paint(S[1].cmd);
    S[1].out.forEach(h => { const d = line($out, h); d.classList.add('in'); });
    return;
  }
  await intro();
  for (;;){
    for (const s of S){
      if (s.agent){
        await agentScene(s);
      } else {
        await toShell();
        if (s.cmd){
          await sleep(405);
          await type(s.cmd);
          await sleep(342);         // "enter"
          $out.className = 'out'; $out.innerHTML = '';
          if (s.index) await indexing($out);
          await show(s.out, $out);
        }
      }
      await sleep(s.hold);
      if (!s.agent){
        $out.classList.add('gone');
        if (s.cmd) await erase(s.cmd);
        await sleep(234);
        $out.innerHTML = '';
      }
    }
  }
}
run();
})();
</script>

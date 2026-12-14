'use strict';
const $ = (s) => document.querySelector(s),
  main = $('main'),
  dialog = $('dialog');
const stats = { energy: '体力', funds: '经费', data: '数据', cred: '信誉' };
const pad = (n) => String(n).padStart(2, '0');
const fields = Object.keys(stats);
const key = 'mist-isle-v1';
let state,
  rewound = false,
  playing = false,
  timer,
  cat = 0;
const album = new Set();
function note(text) {
  $('#toast').textContent = text;
  clearTimeout(timer);
  timer = setTimeout(() => ($('#toast').textContent = ''), 3200);
}
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved) {
    for (const { id } of Lab.endings) if (saved.album?.includes(id)) album.add(id);
    if (Lab.valid(saved.state)) {
      state = saved.state;
      rewound = !!saved.rewound;
    } else note('存档版本有变化，请重新登岛。');
  }
} catch {
  note('读不到本机存档，仍可开始游戏。');
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ state, rewound, album: [...album] }));
  } catch {
    note('浏览器未能存档。关闭页面前可下载航行日志。');
  }
}
const button = (action, label, classes = '') =>
  `<button class="btn ${classes}" data-do="${action}">${label}</button>`;
function title() {
  playing = false;
  document.body.className = 'title';
  main.innerHTML = `<div class="intro">
    <div class="english">MIST ISLE LAB</div>
    <h1>雾岛研究所</h1>
    <p>离封航还有十二周。<br>追踪神秘信号，活过这轮审稿。</p>
    <div class="menu">
    ${button(state ? 'resume' : 'new', '<span class="triangle"></span>' + (state ? (state.ending ? '查看上次结局' : '继续研究 · ' + pad(state.week)) : '开始研究'), 'gold')}
    ${state ? button('new', '新航程') : ''}
    ${button('album', '结局图鉴 <small>' + album.size + ' / ' + Lab.endings.length + '</small>')}
    </div></div>
    <div class="titlefoot"><span>科研生存模拟器</span><i></i><a href="https://github.com/lanlan-blue/mist-isle-lab" target="_blank" rel="noopener noreferrer">开源代码 ↗</a></div>
    <button class="cat" data-do="cat" aria-label="跟饭团打招呼" title="摸摸饭团"></button>`;
  window.scrollTo(0, 0);
}
function show(heading, body) {
  $('dialog section').innerHTML =
    `<div class="dialoghead"><h2 id="heading">${heading}</h2><button data-do="close" aria-label="关闭">×</button></div>${body}`;
  dialog.showModal();
  dialog.scrollTop = 0;
}
function start(seed) {
  state = Lab.start(seed);
  rewound = false;
  save();
  NightSound.fx('start');
  render();
}
function choose(i) {
  const option = Lab.scene(state)?.choices[i];
  if (!option || option.disabled) return;
  const clues = state.clues.length;
  state = Lab.choose(state, option.id);
  if (state.ending) album.add(state.ending.id);
  save();
  NightSound.fx(
    state.ending
      ? 'end'
      : state.clues.length > clues
        ? 'signal'
        : option.delta.energy < 0
          ? 'week'
          : 'good',
  );
  render();
}
const photo = (n) => `<div class="scene s${n}" aria-hidden="true"></div>`;
const meter = () =>
  `<div class="stats">${fields.map((k) => `<div class="stat ${k} ${k === 'energy' && state.energy <= 18 ? 'low' : ''}"><div>${stats[k]}<b>${state[k]}${Lab.goals[k] ? '<small> / ' + Lab.goals[k] + '</small>' : ''}</b></div><div class="meter"><i style="width:${state[k]}%"></i>${Lab.goals[k] ? `<em style="left:${Lab.goals[k]}%"></em>` : ''}</div></div>`).join('')}</div>`;
const changes = (d) =>
  Object.entries(d)
    .map(
      ([k, n]) => `<span class="${n > 0 ? 'plus' : 'minus'}">${stats[k]} ${n > 0 ? '+' : ''}${n}</span>`,
    )
    .join('');
function render() {
  playing = true;
  document.body.className = 'inGame';
  const { week, ending: e, log, clues } = state,
    event = Lab.scene(state);
  const recent = log.at(-1);
  const top = `<div class="week"><strong>第 ${pad(week)} 周 <small>/ 12</small></strong><div class="progress">${Array.from({ length: 12 }, (_, n) => `<i class="${n < week ? 'filled' : ''}"></i>`).join('')}</div>
    <button data-do="log">观测簿 <b>${clues.length}</b></button></div>`;
  const bottom = `<div class="sub"><button data-do="home">‹ 返回标题</button>
    ${log.length && !rewound && !e ? '<button data-do="undo">回到上周（仅一次）</button>' : ''}
    <button data-do="report">下载日志 ↓</button></div>`;
  main.innerHTML = `<div class="console">${top}${meter()}
   <div class="board">
   ${
     e
       ? `<div class="story final">${photo(e.id === 'burnout' ? 0 : e.id === 'cat' ? 1 : 2)}
     <div class="caption"><div class="kicker">结局 ${pad(Lab.endings.findIndex((x) => x.id === e.id) + 1)} / 09　·　研究得分 ${e.score}</div><h1>${e.title}</h1>
      <p>${e.text}</p></div></div>
     <div class="ending"><div class="kicker">返航电报　·　FM 91.7</div><p>${e.epilogue}</p>
     ${button('album', '结局图鉴　' + album.size + ' / 9', 'gold')}${button('same', '重玩本次航程')}${button('new', '出发去另一座岛')}</div>`
       : `<div class="story">${photo([0, 0, 1, 2, 1, 0, 2, 0, 1, 0, 2, 1][week - 1])}
     <div class="caption"><div class="kicker">${event.kicker}</div>
     <h1>${event.title}</h1><p>${event.text}</p></div></div>
     <div class="options"><div class="prompt">本周行动 <small>三选一</small></div>${event.choices
       .map(
         (
           o,
           i,
         ) => `<button data-action="${i}" ${o.disabled ? 'disabled' : ''}><span class="num">${i + 1}</span><strong>${o.title}</strong><span class="detail">${o.text}</span>
      <span class="changes">${o.disabled ? '<span class="minus">' + o.disabled + '</span>' : changes(o.delta)}</span></button>`,
       )
       .join('')}</div>`
   }
   </div>
   ${e ? '' : `<div class="recent"><strong>${recent ? '上周回音' : '驻站目标'}</strong><span>${recent ? recent.text : '查明声源，积累 70 数据、60 信誉。体力耗尽会提前离岛。'}</span></div>`}
   ${bottom}</div>`;
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function logbook() {
  show(
    '观测簿',
    `<div class="kicker">线索与纪念品 · ${state.clues.length}</div>${state.clues.map((c) => `<article><b>${c.title}</b><p>${c.text}</p></article>`).join('') || '<p>等第一次发现。带有「取得证据」的行动值得一试。</p>'}
 <div class="kicker">值班记录 · 最近在前</div>${
   state.log
     .slice()
     .reverse()
     .map(
       (x) =>
         `<article><b>第 ${x.week} 周　${x.choice}</b><p>${x.text}</p><div class="changes">${changes(x.delta)}</div></article>`,
     )
     .join('') || '<p>你的第一页还是空白。</p>'
 }${button('report', '下载日志 ↓')}`,
  );
}
function report() {
  const { ending: e, seed, log } = state;
  const lines = [
    '雾岛研究所　｜　航程 ' + seed,
    fields.map((k) => stats[k] + ' ' + state[k]).join('　'),
    '',
    ...log.map((x) => `第 ${x.week} 周　${x.title} · ${x.choice}\n${x.text}\n`),
  ];
  if (e) lines.push(`结局　${e.title}　${e.score} 分\n${e.text}\n${e.epilogue}`);
  lines.push('', 'https://lanlan-blue.github.io/mist-isle-lab/');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob(['\uFEFF', lines.join('\n')], { type: 'text/plain;charset=utf-8' }),
  );
  a.download = '雾岛观测簿-' + seed + '.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const actions = {
  home: title,
  resume: render,
  new() {
    if (state && !state.ending && state.log.length)
      show(
        '开始新航程？',
        `<p>当前航程将被替换，已收集的结局会保留。</p><div class="pair">${button('close', '再想想')}${button('restart', '确认出发', 'gold')}</div>`,
      );
    else actions.restart();
  },
  restart() {
    dialog.close();
    let next = Lab.start().seed;
    if (state && next % 3 === state.seed % 3) next = (next + 1) >>> 0;
    start(next);
  },
  same() {
    start(state.seed);
  },
  close() {
    dialog.close();
  },
  log: logbook,
  report,
  undo() {
    if (rewound || state.ending || !state.log.length) return;
    state = state.log
      .slice(0, -1)
      .reduce((s, item) => Lab.choose(s, item.action), Lab.start(state.seed));
    rewound = true;
    save();
    render();
    note('时间倒流了一周。仅此一次。');
  },
  album() {
    show(
      '结局图鉴　' + album.size + ' / 9',
      Lab.endings
        .map(
          ({ id, title, hint }, i) =>
            `<details><summary>${pad(i + 1)}　${album.has(id) ? '★ ' + title : '？ 未解锁'} <small>提示</small></summary><p>${hint}</p></details>`,
        )
        .join(''),
    );
  },
  help() {
    show(
      '驻站须知',
      `<article><b>01　听见三短一长</b><p>每周做一次选择。收集证据，第 11 周判断声源，第 12 周决定如何公布发现。新航程会更换谜底。</p></article>
 <article><b>02　活着返航</b><p>争取至少 70 数据和 60 信誉。经费不足时无法购买，体力归零会提前离岛。饭团是只猫，有它自己的研究计划。</p></article>
 <article><b>03　留好观测簿</b><p>观测簿会记录线索。每局结束前可以回到上周一次。进度和图鉴自动保存在这个浏览器里，清除站点数据会丢失记录。</p></article>
 <p>点选行动或按 1 / 2 / 3，按 L 查看观测簿，按 M 开关声音。所有人物和事件均属虚构。</p>${button('close', '收到', 'gold')}`,
    );
  },
  cat() {
    NightSound.fx('signal');
    note(
      ['饭团：喵，喵，喵，喵——', '饭团：出海记得带上猫粮。', '饭团：通讯作者可以给你，第一作者归我。'][
        cat++ % 3
      ],
    );
  },
  async audio() {
    const wanted = !NightSound.enabled;
    const active = await NightSound.setEnabled(wanted);
    $('#audio').setAttribute('aria-pressed', active);
    $('#audio').title = active ? '关闭声音' : '开启音乐和音效';
    if (active) NightSound.fx('signal');
    else if (wanted) note('当前浏览器暂时无法播放声音。');
  },
  async full() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      note('当前窗口无法切换全屏。');
    }
  },
};
if (!document.fullscreenEnabled) $('[data-do=full]').hidden = true;
let lastChoice = -Infinity;
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.action !== undefined) {
    if (e.detail > 1 && e.timeStamp - lastChoice < 260) return;
    lastChoice = e.timeStamp;
    choose(Number(b.dataset.action));
  } else if (b.dataset.do) actions[b.dataset.do]();
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || dialog.open) return;
  const k = e.key.toLowerCase();
  if (k === 'm') actions.audio();
  if (!playing) return;
  if (k === 'l') logbook();
  if (/^[123]$/.test(k)) choose(Number(k) - 1);
});
title();

// 雾岛研究所 · A deterministic, replayable twelve-week expedition.
// Only start() without a seed touches randomness. All later decisions are pure.
(function (root, factory) {
  const lab = factory();
  if (typeof module === 'object' && module.exports) module.exports = lab;
  else root.Lab = lab;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const goals = Object.freeze({ data: 70, cred: 60 });
  const endings = Object.freeze(
    [
      ['journal', '雾散之前，见刊', '辨认声音，达到数据和信誉目标，提交论文。'],
      ['archive', '给整座岛的留声机', '带着可靠的解释和充分的证据，开放录音。'],
      ['echo', '来自明年的回信', '收齐三份带编号的证据，以至少 85 信誉发表正确结论。'],
      ['cat', '第一作者有四只脚', '和饭团午睡、巡岛、洗照片，达标猜对并开放录音。'],
      ['negative', '漂亮的反例', '完成报告，诚实地留下一个被推翻的猜想。'],
      ['incomplete', '空白也有刻度', '保住信誉，带一份数据不足的记录回港。'],
      ['revision', '大修，限期一生', '带着不够的信誉送出报告。'],
      ['viral', '热搜比船先到', '把最后的解释权交给头条编辑。'],
      ['burnout', '请假条上的爪印', '耗尽最后的体力。'],
    ].map(([id, title, hint]) => Object.freeze({ id, title, hint })),
  );

  // Every island has one real source. Each earned clue rules out alternatives.
  const sources = [
    {
      id: 'cave',
      title: '西湾的海蚀洞',
      idea: '退潮时，海水把空气从岩缝里挤出来。',
      facts: [
        ['迟到的声音', '每天约晚五十分钟，总在海水退下石阶时出现。'],
        ['西边的回声', '西湾的录音最清楚。靠近山顶时几乎只剩杂音。'],
        ['一页潜水笔记', '礁石底部藏着三道窄缝和一道很长的气孔。'],
      ],
      reveal: '退潮时，西湾海蚀洞的四道岩缝把整片海吹成了口琴。',
    },
    {
      id: 'organ',
      title: '山顶的旧风琴',
      idea: '风穿过剧院的破窗，吹响剩下的音管。',
      facts: [
        ['挑天气的歌', '起北风时声音格外清楚。无风那天，纸带上只有猫的脚步。'],
        ['高处传来的歌', '山顶剧院附近最响，走到海平面就变成了轻轻的哨声。'],
        ['遗失的乐器清单', '剧院拆走了琴键，却把三短一长的四根音管留在北窗。'],
      ],
      reveal: '北风钻进山顶剧院的破窗，替一架只剩四根管的风琴演奏。',
    },
    {
      id: 'clock',
      title: '东街的邮局钟',
      idea: '废弃邮局的机械钟仍在报平安。',
      facts: [
        ['准点来客', '不论风向和潮位如何变化，都在每晚九点十七分响起。'],
        ['东街的墙', '靠在旧邮局的砖墙上能感觉到轻微震动。海边反倒很静。'],
        ['钟匠的保修单', '报平安的钟装着四枚簧片。末班邮船曾在九点十七分进港。'],
      ],
      reveal: '东街钟匠每周都给旧邮局上发条。那是给末班邮船报平安的钟声。',
    },
  ];
  const cats = {
    nap: ['猫爪印', '午睡时，饭团在你的值班本上盖了个章。'],
    walk: ['巡岛图', '饭团画的路线经过全部六家鱼铺，途经一个有用的观测点。'],
    film: ['双人合影', '照片里只有半张脸和一只完整的猫。构图由猫决定。'],
  };

  function numericSeed(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return value >>> 0;
    let hash = 2166136261;
    for (const char of String(value)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    return hash >>> 0;
  }

  function start(seed = Math.floor(Math.random() * 4294967296)) {
    return {
      version: 1,
      seed: numericSeed(seed),
      week: 1,
      energy: 72,
      funds: 48,
      data: 8,
      cred: 48,
      clues: [],
      log: [],
      ending: null,
    };
  }

  function variant(state) {
    return (numericSeed(state.seed + '/' + state.week) >>> 11) % 2;
  }

  const has = (s, id) => s.clues.some((c) => c.id === id);
  const taken = (s, action) => s.log.some((entry) => entry.action === action);
  const evidence = (s) => s.clues.filter((c) => c.id.startsWith('fact'));
  const source = (s) => sources[s.seed % sources.length];

  function clue(state, key) {
    if (key === undefined) return null;
    if (cats[key]) return { id: key, title: cats[key][0], text: cats[key][1] };
    const [title, text] = source(state).facts[key];
    return { id: 'fact' + key, title: '证据 ' + (key + 1) + ' · ' + title, text };
  }

  // Numeric columns are energy, funds, data, credibility. Zero is the default.
  function option(id, title, text, result, energy = 0, funds = 0, data = 0, cred = 0, find) {
    return { id, title, text, result, cost: { energy, funds, data, cred }, find };
  }

  function chapter(kicker, title, text, ...choices) {
    return { kicker, title, text, choices };
  }

  function story(s) {
    const alt = variant(s);
    switch (s.week) {
      case 1:
        return chapter(
          '上岛第一夜',
          '三短，一长',
          '雾季前的最后一班船，十二周后离港。灯塔的听音仪又录到四个音。导师只回了两句：「先排除自己的闹钟。」「船票别扔。」',
          option(
            'awake',
            '守到天亮',
            '把每一段声音都抄在纸带上。',
            '抄出了两卷纸带。你现在能用耳朵区分七种打鼾声。',
            -18,
            -8,
            22,
          ),
          option(
            'borrow',
            '借一台听音仪',
            '两台仪器一起听，排除设备故障。',
            '两张纸带重合。你给导师发去闹钟的不在场证明。',
            -10,
            -16,
            14,
            8,
          ),
          option(
            'noodle',
            '先去码头吃碗面',
            '帮店主收摊，顺便打听老传闻。',
            '面馆老板给了你工钱。岛上唯一的常驻研究员叫饭团，是只猫。',
            15,
            6,
            4,
          ),
        );
      case 2:
        return chapter(
          '观测 · 01',
          '四个音，几点来？',
          taken(s, 'awake')
            ? '天亮后，你发现昨晚用的是反面印着菜单的纸。好消息是有半年的菜单。坏消息是你得重新校时。'
            : '站长交出一箱纸带。箱上写着「已整理」，箱里还有一只写着「下次一定」的小箱子。',
          option(
            'calendar',
            '把纸带按日期排开',
            '校对潮汐、天气和时间，取得证据。',
            '你在半年记录里圈出一个规律。',
            -14,
            -12,
            20,
            5,
            0,
          ),
          option(
            'watch',
            '请守夜人喝热茶',
            '听她讲三十年的值班经验，取得证据。',
            '她翻出一张沾着茶渍的表。规律一目了然。',
            -5,
            -6,
            7,
            8,
            0,
          ),
          option(
            'shift',
            '替灯塔值两晚班',
            '领一笔夜班津贴，错过这次校时。',
            '两晚都没听到信号。工资准时到账。',
            -8,
            24,
            6,
          ),
        );
      case 3:
        return chapter(
          '岛上经费处',
          alt ? '报销单，退回第七次' : '不报销的船票',
          alt
            ? '会计说发票上的「海上交通」太笼统，最好能注明是坐船还是骑鲸。饭团占了唯一的打印机。'
            : '船票被海风吹进了鱼筐。导师发来长达六十秒的语音，前五十九秒都是叹气。饭团在窗边给你留了个位置。',
          option(
            'forms',
            '补全全部单据',
            '向会计证明自己没有骑鲸。',
            '经费回来了。会计还送了你一卷防水胶带。',
            -10,
            30,
            0,
            8,
          ),
          option(
            'advert',
            '接鱼干广告',
            '把「研究所推荐」印上包装。',
            '鱼干卖光了。同行寄来一封措辞礼貌的质疑函。',
            -4,
            38,
            2,
            -12,
          ),
          option(
            'nap',
            '陪饭团午睡',
            '把外套铺在窗台，听一场雨。',
            '醒来多了一份沉甸甸的信任。',
            28,
            0,
            3,
            0,
            'nap',
          ),
        );
      case 4:
        return alt
          ? chapter(
              '第一次组会',
              '谁删了第十七行',
              '数据表里少了一行。学生助理小满捧着旧硬盘，问你要不要找回那段听起来像水壶的录音。',
              option(
                'disk',
                '一起恢复旧硬盘',
                '对照原件，保留异常值。',
                '是水壶。也是校时最清楚的一段。',
                -16,
                -14,
                22,
                9,
              ),
              option(
                'annotate',
                '给缺口写注释',
                '把丢失记录和处理办法写清楚。',
                '小满把你的注释复制成了全站模板。',
                -6,
                -4,
                7,
                13,
              ),
              option(
                'break',
                '明天再听',
                '早早散会，让全组吃上热饭。',
                '小满第二天主动带来了备份目录。',
                14,
                0,
                5,
                2,
              ),
            )
          : chapter(
              '第一次组会',
              '一只海鸥的同行评议',
              '小满刚打开投影，一只海鸥就飞进来叼走了图例。没有图例，每一条曲线都像重大发现。',
              option(
                'redraw',
                '重绘所有曲线',
                '从原始记录重新生成图表。',
                '发现两根线标反了。全组向海鸥致谢。',
                -16,
                -14,
                22,
                9,
              ),
              option(
                'help',
                '请小满复核',
                '重新核对图例，把贡献写进记录。',
                '小满标出了每个可疑点，顺便做了海鸥图标。',
                -6,
                -4,
                7,
                13,
              ),
              option(
                'picnic',
                '去海边开组会',
                '口头讲完，今天不加班。',
                '海鸥在沙滩上还给你半张图例。',
                14,
                0,
                5,
                2,
              ),
            );
      case 5:
        return chapter(
          '岛报来电',
          '标题先写好了',
          taken(s, 'advert')
            ? '鱼干广告惊动了报社。「研究所认证，海底有外星人」只差你点头就能付印。'
            : '记者拿来两个标题。第一个是「灯塔有点响」。第二个是「我们不孤单」。后者附带一笔可观的采访费。',
          option(
            'interview',
            '讲一次公开课',
            '教大家听录音，收一点场地费。',
            '岛民们送来旧磁带，问能不能一起听。',
            -8,
            14,
            3,
            10,
          ),
          option(
            'alien',
            '默许外星人标题',
            '先拿稿费，解释留到下周。',
            '报纸加印三次。导师把你的消息设成免打扰。',
            8,
            29,
            0,
            -20,
          ),
          option(
            'radio',
            '把手机收进抽屉',
            '留在小屋，慢慢整理杂音。',
            '你在背面写下「有些问题可以等天亮」。',
            22,
            0,
            6,
            4,
          ),
        );
      case 6:
        return chapter(
          '观测 · 02',
          '声音从哪里来',
          has(s, 'nap')
            ? '饭团把你叫醒，叼来一张地图。它安静地坐在门边，等你选今天的路线。'
            : '东街、西湾、山顶。背着仪器全部走完要一整天。饭团似乎知道近路，前提是你愿意相信一只猫。',
          option(
            'map',
            '走完三个测点',
            '带着录音机逐一对比，取得证据。',
            '三段录音拼成了一张带方向的地图。',
            -20,
            -14,
            24,
            5,
            1,
          ),
          option(
            'walk',
            '跟饭团巡岛',
            '带点鱼干，试试猫的近路，取得证据。',
            '原来近路比远路还远。所幸饭团听力很好。',
            -8,
            -5,
            11,
            2,
            [1, 'walk'],
          ),
          option(
            'rent',
            '出租观测自行车',
            '把路留给游客，挣回维修费。',
            '游客骑了半圈就改成推车。你有了现金。',
            8,
            20,
          ),
        );
      case 7:
        return chapter(
          '匿名意见',
          '审稿人二号',
          taken(s, 'alien')
            ? '预审意见只有一句：「请外星通讯作者亲自签字。」小满建议先给岛报写一封更正信。'
            : alt
              ? '预审人希望你在另一个完全相同的岛上重复实验。地图上没有第二座。你决定认真回答其中能回答的部分。'
              : '预审人指出，录音里的第四个音很可能来自锅炉房。你注意到他的头像就是那台锅炉。',
          option(
            'repeat',
            '双盲重听录音',
            '打乱文件名，让两组人独立判断。',
            '两组人听出同一组节奏，分歧也留在了表格里。',
            -18,
            -12,
            19,
            10,
          ),
          option(
            'reply',
            '逐条公开回应',
            '附上限制条件，纠正先前的误会。',
            '二号回了一句「可」。全组研究这个字研究到半夜。',
            -9,
            0,
            4,
            19,
          ),
          option(
            'snooze',
            '先睡足八小时',
            '给审稿意见贴上「明天看」。',
            '睡醒发现最尖锐的一段是自动签名。',
            24,
            0,
            2,
          ),
        );
      case 8:
        return alt
          ? chapter(
              '船期倒计时',
              '停电的周四',
              '岛上检修电网。村长带来一辆脚踏发电车，问你想先保住哪项工作。',
              option(
                'bike',
                '轮班蹬车录音',
                '买几盒补给，保住完整观测。',
                '剔除链条的节拍，剩下的声音格外清楚。',
                -13,
                -8,
                19,
                4,
              ),
              option(
                'guide',
                '带大家看星星',
                '开一堂不用电的夜校，收点讲课费。',
                '孩子们第二天来问，星星会不会也要上夜班。',
                -5,
                23,
                0,
                7,
              ),
              option(
                'dark',
                '给全站放假',
                '没有屏幕，正适合看月亮。',
                '岛民送来一篮橘子，附赠几段口述记录。',
                23,
                0,
                4,
              ),
            )
          : chapter(
              '船期倒计时',
              '站里来了实习生',
              '岛上小学放假了。三个孩子带着狗、自制话筒和一份非常正式的合作协议，要求加入课题组。',
              option(
                'club',
                '组织联合观测',
                '给每个人发一本袖珍值班簿。',
                '狗叫的时间也记得很清楚。这一栏意外地有用。',
                -13,
                -8,
                19,
                4,
              ),
              option(
                'class',
                '开一堂科学课',
                '领课时费，分享研究方法。',
                '黑板上最后一行写着「不知道也算答案」。',
                -5,
                23,
                0,
                7,
              ),
              option(
                'dog',
                '带大家遛狗',
                '收好仪器，去海滩上走一圈。',
                '孩子们带回一小摞写满声音的明信片。',
                23,
                0,
                4,
              ),
            );
      case 9:
        return chapter(
          '观测 · 03',
          '暗房里的旧夏天',
          '图书馆发现一盒底片，拍摄时间早于研究所建成。最后一格是饭团和一个长得很像你的人。',
          option(
            'scan',
            '数字化整盒底片',
            '用放大镜逐张比对，取得证据。',
            '修复完照片，连背面的铅笔字都读得清了。',
            -12,
            -12,
            18,
            9,
            2,
          ),
          option(
            'film',
            '替饭团洗张照片',
            '顺便辨认照片里的背景，取得证据。',
            '饭团对照片很满意，给了你一个慢眨眼。',
            13,
            -6,
            5,
            0,
            [2, 'film'],
          ),
          option(
            'books',
            '整理借阅室',
            '换一笔勤工津贴，底片留给下一届。',
            '图书管理员把工钱夹进一本《如何准时下班》。',
            8,
            16,
            0,
            3,
          ),
        );
      case 10:
        return chapter(
          '交稿前夜',
          '终稿_真的_最后一版',
          '离船还有两周。小满问你，今晚是补数据、查出处，还是把那封「收到请回复」的邮件留到明天？',
          option(
            'batch',
            '处理最后一箱纸带',
            '给仪器换个零件，补齐数据。',
            '凌晨两点，最后一根进度条终于走到了头。',
            -16,
            -10,
            25,
            2,
          ),
          option(
            'audit',
            '核对引文和署名',
            '挨个联系贡献者，补正遗漏。',
            '原来守夜人也出过一本书，名字叫《别熬夜》。',
            -8,
            0,
            5,
            18,
          ),
          option(
            'tidy',
            '带电脑去咖啡馆',
            '找个舒服的位置，做最后的归档。',
            '热牛奶比咖啡更有用。小满帮你核对了页码。',
            19,
            0,
            7,
            6,
          ),
        );
      case 11: {
        const notes = evidence(s);
        const tip = notes.length
          ? notes[0].text
          : '你没留下观测线索。守夜人想起一件事。' + source(s).facts[0][1];
        return chapter(
          '最后的推理',
          '谁在雾里唱歌？',
          tip + ' 选出最能解释三短一长的假说。明天开封最后一卷独立录音。',
          ...sources.map((v) =>
            option(v.id, v.title, v.idea, '你将假说和预测封进信封，交给守夜人保管。'),
          ),
        );
      }
      case 12:
        return chapter(
          '最后一班船',
          '把什么带回去？',
          '船笛响了。你把「' +
            s.log[10].choice +
            '」写在封面上。独立录音已交给复核人。你有三种方式递出这一季的工作。',
          option(
            'journal',
            '投稿给《潮声》',
            '送审论文，附上预测和原始记录。',
            '你的信封赶上了最后一班船。',
          ),
          option(
            'archive',
            '开放全部录音',
            '把观测档案和方法留给岛民。',
            '岛上图书馆为录音腾出了一整排书架。',
          ),
          option(
            'viral',
            '宣布发现海底文明',
            '包下岛报头版，让想象力先走一步。',
            '海报连夜贴满了码头。',
            0,
            20,
            0,
            -26,
          ),
        );
    }
  }

  function describe(s, row) {
    const delta = {};
    for (const [stat, value] of Object.entries(row.cost)) {
      const change = Math.max(-s[stat], Math.min(value, 100 - s[stat]));
      if (change) delta[stat] = change;
    }
    const disabled = row.cost.funds < -s.funds ? '需经费 ' + -row.cost.funds : '';
    const risk = !disabled && s.energy + row.cost.energy <= 0;
    return {
      id: row.id,
      title: row.title,
      text: row.text + (risk ? '（将耗尽体力）' : ''),
      delta,
      disabled,
    };
  }

  function scene(s) {
    if (s.ending) return null;
    const row = story(s);
    return { id: 'week-' + s.week, ...row, choices: row.choices.map((o) => describe(s, o)) };
  }

  function finish(s) {
    const correct = taken(s, source(s).id);
    const truth = source(s).reveal;
    const ready = s.data >= goals.data && s.cred >= goals.cred;
    const allCats = Object.keys(cats).every((id) => has(s, id));
    const papers = evidence(s).length;
    const open = taken(s, 'archive');
    function end(id, text, epilogue) {
      const raw =
        s.data * 0.32 +
        s.cred * 0.3 +
        s.energy * 0.1 +
        papers * 4 +
        (correct ? 10 : 0) +
        (ready && correct ? 6 : 0);
      const multiplier = id === 'burnout' ? 0.35 : id === 'viral' ? 0.56 : 1;
      const score = Math.round(raw * multiplier);
      return { id, title: endings.find((e) => e.id === id).title, text, epilogue, score };
    }
    if (s.energy === 0)
      return end(
        'burnout',
        '你趴在纸带上睡着了。饭团替你发出一封只有「zzzz」的邮件。导师秒回「批准」。',
        '小满接过值班本。等你睡醒，三短一长还会在。下次请给自己留一点体力。',
      );
    if (taken(s, 'viral'))
      return end(
        'viral',
        '采访车排到了海边。记者们发现独立录音和你的头条对不上，纷纷改去采访饭团。',
        truth + ' 你的更正声明登在了第二天的填字游戏旁边。',
      );
    if (open && allCats && ready && correct)
      return end(
        'cat',
        '饭团把午睡的爪印、巡岛图和合影摆成一排。档案管理员郑重把它列为第一作者。你负责通讯，主要是学猫叫。',
        truth + ' 从此研究所每年发一笔鱼干津贴。',
      );
    if (s.cred < goals.cred)
      return end(
        'revision',
        '复核人要求你补齐记录和署名。论文还没进排版，回复信已经写到第三章。',
        truth + ' 下次保留至少 60 信誉。',
      );
    if (s.data < goals.data)
      return end(
        'incomplete',
        '你在图表的空白处写下「尚待观测」。下一位研究员收到一本很诚实的值班簿。',
        truth + ' 这是后来几轮观测才证实的。下回收集至少 70 数据。',
      );
    if (!correct)
      return end(
        'negative',
        '你的预测被独立录音推翻了。好在过程记录得很清楚，小满据此排除了一条弯路。',
        truth + ' 《潮声》来信约稿，想听你讲讲这次落空的预测。',
      );
    if (open)
      return end(
        'archive',
        '你猜对了。岛民把录音做成一台留声机。港口多了块铜牌，刻着所有参与听音的名字。',
        truth + ' 孩子们录下了下一季的第一个问题。',
      );
    if (s.cred >= 85 && papers === 3)
      return end(
        'echo',
        '论文和三份证据一同刊出。你在样刊里发现了一封盖着明年邮戳的信，信纸上只有四道墨痕。三短，一长。',
        truth + ' 可是邮戳上的日期，谁来解释？',
      );
    return end(
      'journal',
      '独立录音吻合你的预测。《潮声》在扉页印了那四个音。导师第一次给你发了个没有附件的笑脸。',
      truth + ' 返程船上，你终于听完了海浪。',
    );
  }

  function choose(s, id) {
    if (s.ending) throw new Error('本次航程已结束');
    const event = story(s);
    const row = event.choices.find((o) => o.id === id);
    if (!row) throw new RangeError('未知选项');
    const { delta, disabled } = describe(s, row);
    if (disabled) throw new RangeError(disabled);
    const next = { ...s, clues: s.clues.slice(), log: s.log.slice() };
    for (const [stat, change] of Object.entries(delta)) next[stat] += change;
    const finds = []
      .concat(row.find)
      .map((k) => clue(s, k))
      .filter(Boolean);
    next.clues.push(...finds);
    next.log.push({
      week: s.week,
      title: event.title,
      action: id,
      choice: row.title,
      delta,
      text: [row.result, ...finds.map((item) => item.text)].join(' '),
    });
    if (next.energy === 0 || s.week === 12) next.ending = finish(next);
    else next.week++;
    return next;
  }

  function same(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    return (
      Array.isArray(a) === Array.isArray(b) &&
      Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every((k) => same(a[k], b[k]))
    );
  }

  // Reconstruct from the action history to reject malformed or stale local saves.
  function valid(s) {
    if (!s || s.version !== 1 || !Number.isInteger(s.seed) || !Array.isArray(s.log) || s.log.length > 12)
      return false;
    try {
      const replay = s.log.reduce((state, item) => choose(state, item.action), start(s.seed));
      return same(replay, s);
    } catch {
      return false;
    }
  }

  return Object.freeze({ start, scene, choose, valid, goals, endings });
});

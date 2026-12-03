/* ============================================================
 * forum-community.js — 大学生生活论坛社区模块（独立文件，防主文件膨胀）
 * 模块清单：
 *   A. 自动内容审查（发帖/回复前本地敏感词拦截 + 留痕）
 *   B. 游戏中心（Auto-100B 跳转 / 脚本下载 / 安装教程）
 *   C. 抽卡战绩排行榜（game_scores 表，自报战绩 + 每人取最佳）
 *   D. 站内更新日志（changelog 数据 + 渲染）
 * 依赖主页面全局：db, currentUser, member, isAdmin, $, toast,
 *   authErrMsg, timeLabel, displayName, isMember, requireMember,
 *   logAdminAction, switchTab
 * ============================================================ */
(function(){
'use strict';

/* ---------- A. 自动内容审查 ---------- */
// 敏感词库（社区守则：违法违规 / 反党反社会 / 黄赌毒 / 暴恐 / 诈骗 / 辱骂）
var BANNED_WORDS=[
  '反党','反社会','颠覆国家','推翻政府','分裂国家','台独','港独','疆独','藏独',
  '法轮功','邪教','恐怖袭击','圣战','爆炸物制作','枪支买卖','弹药出售',
  '色情','裸聊','援交','卖淫','嫖娼','_av资源','成人视频',
  '赌博','博彩','六合彩','时时彩','网赚刷单','代考','答案出售',
  '冰毒','海洛因','大麻出售','迷药','听话水',
  '办证','代开发票','洗钱','跑分','套现',
  '傻逼','操你妈','草你妈','你妈死了','nmsl','废物东西','滚出中国'
];
// 归一化：去空格/常见分隔符，转小写，防变体绕过
function normText(s){
  return String(s||'').toLowerCase().replace(/[\s\-_·.。*#@!！?？,，/\\|~`'"“”‘’()（）\[\]【】{}<>《》]/g,'');
}
window.moderateContent=function(text){
  var n=normText(text);
  for(var i=0;i<BANNED_WORDS.length;i++){
    var w=normText(BANNED_WORDS[i]);
    if(w&&n.indexOf(w)>=0) return {ok:false,word:BANNED_WORDS[i]};
  }
  return {ok:true};
};
// 发帖/回复统一入口：违规拦截并留痕
window.checkContentOrBlock=function(text,scene){
  var r=window.moderateContent(text);
  if(r.ok) return true;
  toast('内容含违规词「'+r.word+'」，已被自动审查拦截');
  if(window.logAdminAction&&currentUser){
    logAdminAction('auto_moderation',scene||'内容','命中词：'+r.word+' · 内容片段：'+String(text).slice(0,40));
  }
  return false;
};

/* ---------- B/C. 游戏中心 + 排行榜 ---------- */
var scoreRows=[];
window.loadGameScores=function(){
  var box=$('#scoreList'); if(!box) return;
  box.textContent='加载中…';
  db.from('game_scores').select('*').order('score',{ascending:false}).limit(500).then(function(r){
    box.textContent='';
    if(r.error){ box.textContent='加载失败：'+authErrMsg(r.error); return; }
    var rows=r.data||[];
    // 每人取最佳战绩
    var best={};
    rows.forEach(function(s){
      if(!best[s.user_id]||s.score>best[s.user_id].score) best[s.user_id]=s;
    });
    scoreRows=Object.keys(best).map(function(k){return best[k];})
      .sort(function(a,b){return b.score-a.score;});
    var cnt=$('#scoreCount'); if(cnt) cnt.textContent='（'+scoreRows.length+' 人上榜）';
    if(!scoreRows.length){
      var d=document.createElement('div'); d.className='empty'; d.style.padding='20px 14px';
      d.textContent='还没有战绩，玩一局后来提交吧'; box.appendChild(d); return;
    }
    scoreRows.slice(0,50).forEach(function(s,i){
      var row=document.createElement('div'); row.className='admin-row';
      var info=document.createElement('div'); info.className='ar-info';
      var b=document.createElement('b');
      var medal=i===0?'🥇 ':i===1?'🥈 ':i===2?'🥉 ':'';
      b.textContent=medal+'第 '+(i+1)+' 名 · '+s.nickname;
      var meta=document.createElement('span');
      meta.textContent='总抽数 '+s.score.toLocaleString()+' · '+timeLabel(s.created_at);
      info.appendChild(b); info.appendChild(meta);
      row.appendChild(info);
      if(isAdmin||(currentUser&&s.user_id===currentUser.id)){
        var btns=document.createElement('div'); btns.className='ar-btns';
        var bd=document.createElement('button'); bd.className='btn-adm danger sc-del'; bd.textContent='删除';
        bd.dataset.id=s.id;
        btns.appendChild(bd); row.appendChild(btns);
      }
      box.appendChild(row);
    });
  });
};
window.submitGameScore=function(){
  if(!requireMember()) return;
  var input=$('#scoreInput');
  var n=parseInt(input.value,10);
  var err=$('#scoreErr'); err.textContent='';
  if(!(n>=1&&n<=1e12)){ err.textContent='请输入 1–1万亿 之间的总抽数'; return; }
  var btn=$('#btnScoreSubmit'); btn.disabled=true; btn.textContent='提交中…';
  db.from('game_scores').insert({nickname:displayName(),game:'100bcards',score:n}).then(function(r){
    btn.disabled=false; btn.textContent='提交战绩';
    if(r.error){ err.textContent='提交失败：'+authErrMsg(r.error); return; }
    input.value='';
    toast('战绩已提交，冲榜！');
    loadGameScores();
  });
};
window.deleteGameScore=function(id){
  db.from('game_scores').delete().eq('id',id).then(function(r){
    if(r.error||!(r.data&&r.data.length)){ toast('删除失败：'+(r.error?authErrMsg(r.error):'无权限')); return; }
    toast('战绩已删除');
    loadGameScores();
  });
};
// 自定义游戏地址（官网在国内可能被污染，用户可填镜像）
var GAME_URL_KEY='clf-game-url-v1';
window.getGameUrl=function(){
  try{ return localStorage.getItem(GAME_URL_KEY)||''; }catch(e){ return ''; }
};
window.saveGameUrl=function(){
  var input=$('#gameUrlInput');
  var url=(input.value||'').trim();
  if(!/^https?:\/\/[^\s]+\.[^\s]+/.test(url)){ toast('请填写正确的网址（以 http:// 或 https:// 开头）'); return; }
  try{ localStorage.setItem(GAME_URL_KEY,url); }catch(e){}
  var a=$('#btnOpenGame');
  if(a){ a.href=url; a.textContent='🎴 打开游戏（自定义地址）'; }
  toast('游戏地址已保存');
};
window.openCustomGame=function(){
  var url=getGameUrl()||($('#gameUrlInput').value||'').trim();
  if(!/^https?:\/\/[^\s]+\.[^\s]+/.test(url)){ toast('请先填写并保存可用的游戏地址'); return; }
  window.open(url,'_blank','noopener');
};
window.initGameUrl=function(){
  var url=getGameUrl();
  var input=$('#gameUrlInput');
  if(url&&input) input.value=url;
  if(url){
    var a=$('#btnOpenGame');
    if(a){ a.href=url; a.textContent='🎴 打开游戏（自定义地址）'; }
  }
};

/* ---------- B2. 小游戏合集（预置 + 成员添加） ---------- */
var PRESET_GAMES=[
  {name:'🐟 鱼了个鱼（羊了个羊无广告版）',url:'https://yulegeyu.yupi.icu/',desc:'开源消除游戏，无广告'},
  {name:'🦘 蓄力跳一跳',url:'https://y1sh1en.github.io/Jump-Game/',desc:'按住蓄力松开跳，跳一跳玩法'},
  {name:'🧗 平台跳跃挑战',url:'https://przemoprogrammer.github.io/Web-Risky-Jumper/',desc:'越跳越难，无尽平台'},
  {name:'🎨 涂鸦跳跃',url:'https://jolly-gaufre-ecef4c.netlify.app/',desc:'经典 Doodle Jump 玩法'}
];
window.renderPresetGames=function(){
  var box=$('#presetGames'); if(!box) return;
  box.textContent='';
  PRESET_GAMES.forEach(function(g){
    var a=document.createElement('a');
    a.href=g.url; a.target='_blank'; a.rel='noopener';
    a.className='btn-mini';
    a.style.cssText='text-decoration:none;background:var(--gold-light);border-color:#e0d3ae;color:var(--navy);min-height:44px;display:flex;align-items:center';
    a.textContent=g.name;
    a.title=g.desc;
    box.appendChild(a);
  });
};
var gameLinkRows=[];
window.loadGameLinks=function(){
  var box=$('#gameLinkList'); if(!box) return;
  box.textContent='加载中…';
  db.from('game_links').select('*').order('created_at',{ascending:false}).limit(100).then(function(r){
    box.textContent='';
    if(r.error){ box.textContent='加载失败：'+authErrMsg(r.error); return; }
    gameLinkRows=r.data||[];
    if(!gameLinkRows.length){
      var d=document.createElement('div'); d.className='empty'; d.style.padding='16px 14px';
      d.textContent='还没有成员添加的游戏，来添加第一个吧'; box.appendChild(d); return;
    }
    gameLinkRows.forEach(function(g){
      var row=document.createElement('div'); row.className='admin-row';
      var info=document.createElement('div'); info.className='ar-info';
      var b=document.createElement('b');
      var link=document.createElement('a');
      link.href=g.url; link.target='_blank'; link.rel='noopener';
      link.textContent='🎮 '+g.name;
      link.style.cssText='color:var(--navy);text-decoration:none';
      b.appendChild(link);
      var meta=document.createElement('span');
      meta.textContent=(g.added_by||'成员')+' 添加 · '+timeLabel(g.created_at)+' · '+g.url;
      info.appendChild(b); info.appendChild(meta);
      row.appendChild(info);
      if(isAdmin||(currentUser&&g.user_id===currentUser.id)){
        var btns=document.createElement('div'); btns.className='ar-btns';
        var bd=document.createElement('button'); bd.className='btn-adm danger gl-del'; bd.textContent='删除';
        bd.dataset.id=g.id;
        btns.appendChild(bd); row.appendChild(btns);
      }
      box.appendChild(row);
    });
  });
};
window.addGameLink=function(){
  if(!requireMember()) return;
  var name=($('#gameLinkName').value||'').trim();
  var url=($('#gameLinkUrl').value||'').trim();
  var err=$('#gameLinkErr'); err.textContent='';
  if(!name||name.length>20){ err.textContent='请填写游戏名（1–20 字）'; return; }
  if(!/^https?:\/\/[^\s]+\.[^\s]+/.test(url)){ err.textContent='请填写正确的网址（以 http:// 或 https:// 开头）'; return; }
  if(window.checkContentOrBlock&&!checkContentOrBlock(name,'游戏名')){ err.textContent='游戏名含违规词'; return; }
  var btn=$('#btnAddGameLink'); btn.disabled=true; btn.textContent='添加中…';
  db.from('game_links').insert({name:name,url:url,added_by:displayName()}).then(function(r){
    btn.disabled=false; btn.textContent='添加游戏';
    if(r.error){ err.textContent='添加失败：'+authErrMsg(r.error); return; }
    $('#gameLinkName').value=''; $('#gameLinkUrl').value='';
    toast('游戏已添加，大家都能玩了');
    if(window.logAdminAction) logAdminAction('add_game',name,url);
    loadGameLinks();
  });
};
window.deleteGameLink=function(id){
  db.from('game_links').delete().eq('id',id).then(function(r){
    if(r.error||!(r.data&&r.data.length)){ toast('删除失败：'+(r.error?authErrMsg(r.error):'无权限')); return; }
    toast('游戏已删除');
    loadGameLinks();
  });
};

/* ---------- D. 站内更新日志 ---------- */
var CHANGELOG=[
  {v:'v1.4.0',date:'2026-12-03',items:[
    '【新增】小游戏合集：预置 4 款无广告网页小游戏（鱼了个鱼/羊了个羊无广告版、蓄力跳一跳、平台跳跃挑战、涂鸦跳跃），点击即玩',
    '【新增】成员可自主添加游戏网址到合集，全员可玩；本人或管理员可删除',
    '【新增】游戏名自动审查，禁止添加违规站点'
  ]},
  {v:'v1.3.1',date:'2026-12-03',items:[
    '【修复】回复删除权限收紧：此前任何登录用户可删任意回复，现服务端强制仅本人或管理员可删',
    '【修复】历史回复无作者标识问题：新回复均记录作者账号，旧回复仅管理员可清理',
    '【优化】帖子/回复列表查询改为显式字段，传输体积进一步减小',
    '【新增】站内更新日志补全 bug 修复记录'
  ]},
  {v:'v1.3.0',date:'2026-12-03',items:[
    '【新增】自动内容审查：发帖/回复前本地敏感词拦截，违规留痕可查',
    '【新增】游戏中心：接入 Auto-100B（1000亿分之一自动抽卡脚本），一键打开游戏 + 脚本下载 + 安装教程',
    '【新增】抽卡战绩排行榜：提交总抽数，全服排名，每人取最佳',
    '【新增】用户可删除自己的回复（管理员可删任意回复）',
    '【优化】传输提速：帖子列表去掉内嵌图片字段，按需拉取；缓存与节流增强',
    '【优化】定期清理增强：管理员在线时自动清理过期处罚记录与孤儿图片',
    '【新增】账号页「清理本地缓存」按钮',
    '【新增】更新日志直接发布在站内（游戏中心下方）'
  ]},
  {v:'v1.2.0',date:'2026-12-03',items:[
    '【新增】图床：图片独立存储，帖子仅存引用；点击图片全屏预览',
    '【新增】管理操作日志：删帖/禁言/封禁/申诉等全部留痕，管理台可查可导出',
    '【新增】日志本地备份程序：导出到「任务日志」文件夹，30 天自动清理',
    '【新增】昵称全局唯一：注册/改名查重，重名拒绝',
    '【修复】管理员改密后丢失管理员身份：换发新账号时正确继承管理权限并同步恢复凭证',
    '【修复】管理员忘记密码死锁：新增紧急恢复令牌通道',
    '【优化】模块化重构：新功能独立文件，防止代码膨胀'
  ]},
  {v:'v1.1.0',date:'2026-12-03',items:[
    '【优化】性能优化：本地缓存、请求节流、搜索防抖、消息轻轮询',
    '【新增】邮箱验证码（可选，配置 EmailJS 后启用）',
    '【新增】消息箱：铃铛 + 未读角标，回复通知直达原帖',
    '【新增】发帖图片上传（自动压缩）',
    '【新增】自定义分区：成员自主创建，管理员可删',
    '【修复】改密后登录提示「密码不正确」：改密成功页醒目展示新邮箱+新密码并自动预填登录框'
  ]},
  {v:'v1.0.0',date:'2026-12-02',items:[
    '【新增】首个版本：邀请码注册/激活、发帖/回复/点赞/置顶/搜索',
    '【新增】草稿箱（限 5 篇）、密码找回/修改、管理员体系与紧急恢复',
    '【新增】处罚与申诉（禁言 1 小时–7 天 / 永久封禁）',
    '【新增】删帖权限服务端强制、昵称每月一改、新人必读公告'
  ]}
];
window.renderChangelog=function(){
  var box=$('#changelogList'); if(!box) return;
  box.textContent='';
  CHANGELOG.forEach(function(rel){
    var card=document.createElement('div');
    card.style.cssText='border:1px solid var(--line);border-radius:2px;padding:12px 14px;margin-bottom:10px;background:#fff';
    var h=document.createElement('b');
    h.style.cssText='color:var(--navy);font-size:14px;display:block;margin-bottom:6px';
    h.textContent=rel.v+' · '+rel.date;
    var ul=document.createElement('ul');
    ul.style.cssText='margin:0 0 0 18px;font-size:13px;color:#3d4657';
    rel.items.forEach(function(it){
      var li=document.createElement('li'); li.style.marginBottom='3px'; li.textContent=it; ul.appendChild(li);
    });
    card.appendChild(h); card.appendChild(ul);
    box.appendChild(card);
  });
};

})();
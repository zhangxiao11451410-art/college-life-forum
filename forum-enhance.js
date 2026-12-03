/* ============================================================
 * forum-enhance.js — 大学生生活论坛增强模块（独立文件，防主文件膨胀）
 * 模块清单：
 *   A. 管理操作日志（admin_logs 表 + 管理台日志卡片 + 本地导出）
 *   B. 图床（images 表独立存图，帖子只存 image_id 引用）
 *   C. 图片灯箱预览（点击帖子图片放大）
 *   D. 昵称全局唯一（nicknames 注册表，先查后写）
 * 依赖主页面全局：db, currentUser, member, isAdmin, adminEmail,
 *   $, toast, authErrMsg, timeLabel, copyText, downloadCsv, posts, renderFeed
 * ============================================================ */
(function(){
'use strict';

/* ---------- A. 管理操作日志 ---------- */
// 记录一条操作日志（任何登录用户可写，仅管理员可读）
window.logAdminAction=function(action,target,detail){
  try{
    if(!db||!currentUser) return;
    db.from('admin_logs').insert({
      actor:(member&&member.nickname)||currentUser.email,
      actor_id:currentUser.id,
      action:action,target:target||null,detail:detail||null
    });
  }catch(e){ /* 日志失败不阻断业务 */ }
};
var logRows=[];
window.loadAdminLogs=function(){
  if(!isAdmin) return;
  var box=$('#logList'); if(!box) return;
  box.textContent='加载中…';
  db.from('admin_logs').select('*').order('created_at',{ascending:false}).limit(300).then(function(r){
    box.textContent='';
    if(r.error){ box.textContent='加载失败：'+authErrMsg(r.error); return; }
    logRows=r.data||[];
    var cnt=$('#logCount'); if(cnt) cnt.textContent='（最近 '+logRows.length+' 条）';
    if(!logRows.length){
      var d=document.createElement('div'); d.className='empty'; d.style.padding='20px 14px';
      d.textContent='暂无操作记录'; box.appendChild(d); return;
    }
    var ACTION_NAMES={
      delete_post:'删除帖子',pin_post:'置顶帖子',unpin_post:'取消置顶',
      mute:'禁言',ban:'永久封禁',lift_sanction:'解除处罚',
      appeal_approve:'申诉通过',appeal_reject:'申诉驳回',
      delete_category:'删除分区',reset_account:'换发账号',
      change_password:'修改密码',change_nickname:'修改昵称',register:'注册账号'
    };
    logRows.forEach(function(l){
      var row=document.createElement('div'); row.className='admin-row';
      var info=document.createElement('div'); info.className='ar-info';
      var b=document.createElement('b');
      b.textContent='【'+(ACTION_NAMES[l.action]||l.action)+'】'+(l.target||'');
      var meta=document.createElement('span');
      meta.textContent='操作人：'+l.actor+' · '+timeLabel(l.created_at)+(l.detail?' · '+l.detail:'');
      info.appendChild(b); info.appendChild(meta);
      row.appendChild(info);
      box.appendChild(row);
    });
  });
};
window.exportAdminLogs=function(){
  if(!logRows.length){ toast('暂无日志可导出'); return; }
  var rows=[['时间','操作人','操作','对象','详情']];
  logRows.forEach(function(l){ rows.push([l.created_at,l.actor,l.action,l.target||'',l.detail||'']); });
  downloadCsv('论坛管理日志-'+new Date().toISOString().slice(0,10)+'.csv',rows);
  toast('日志已导出 CSV');
};

/* ---------- B. 图床 ---------- */
// 上传图片到图床，返回图片 id；失败返回 null
window.uploadToImageHost=function(dataUrl){
  return db.from('images').insert({data:dataUrl,size:dataUrl.length}).then(function(r){
    if(r.error||!(r.data&&r.data[0])) return null;
    return r.data[0].id;
  }).catch(function(){ return null; });
};
// 加载帖子引用的图片（带内存缓存，避免重复请求）
var imgCache={};
window.loadPostImages=function(postList){
  var ids=[];
  postList.forEach(function(p){
    if(p.image_id&&!imgCache[p.image_id]&&ids.indexOf(p.image_id)<0) ids.push(p.image_id);
  });
  if(!ids.length) return Promise.resolve();
  // in 查询单次最多 100 个
  var chunks=[];
  for(var i=0;i<ids.length;i+=100) chunks.push(ids.slice(i,i+100));
  return Promise.all(chunks.map(function(ch){
    return db.from('images').select('id,data').in('id',ch).limit(100);
  })).then(function(rs){
    rs.forEach(function(r){
      (r.data||[]).forEach(function(img){ imgCache[img.id]=img.data; });
    });
  }).catch(function(){});
};
window.getPostImage=function(p){
  if(p.image_id&&imgCache[p.image_id]) return imgCache[p.image_id];
  if(p.image_data&&/^data:image\//.test(p.image_data)) return p.image_data; // 兼容旧内嵌图
  return null;
};
window.imgCacheClear=function(){ imgCache={}; };

/* ---------- C. 图片灯箱预览 ---------- */
function ensureLightbox(){
  if($('#imgLightbox')) return;
  var mask=document.createElement('div');
  mask.id='imgLightbox';
  mask.style.cssText='position:fixed;inset:0;background:rgba(10,14,22,.92);z-index:200;display:none;align-items:center;justify-content:center;cursor:zoom-out;padding:20px';
  var img=document.createElement('img');
  img.style.cssText='max-width:96vw;max-height:92vh;object-fit:contain;border-radius:2px;box-shadow:0 4px 40px rgba(0,0,0,.5)';
  var close=document.createElement('button');
  close.textContent='× 关闭';
  close.style.cssText='position:absolute;top:16px;right:20px;background:rgba(255,255,255,.15);color:#fff;font-size:14px;padding:8px 16px;border-radius:2px';
  mask.appendChild(img); mask.appendChild(close);
  document.body.appendChild(mask);
  mask.addEventListener('click',function(){ mask.style.display='none'; document.body.classList.remove('modal-open'); });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&mask.style.display==='flex'){ mask.style.display='none'; document.body.classList.remove('modal-open'); }
  });
}
window.openImagePreview=function(src){
  ensureLightbox();
  var mask=$('#imgLightbox');
  mask.querySelector('img').src=src;
  mask.style.display='flex';
  document.body.classList.add('modal-open');
};
// 委托：点击帖子图片放大
document.addEventListener('click',function(e){
  var img=e.target.closest('.p-image img');
  if(img&&img.src){ openImagePreview(img.src); }
});

/* ---------- D. 昵称全局唯一 ---------- */
// 检查昵称是否可用（未被他人占用）
window.checkNicknameAvailable=function(name,myUid){
  return db.from('nicknames').select('user_id,name').eq('name',name).limit(5).then(function(r){
    if(r.error) return {ok:true}; // 查询失败不阻断（降级）
    var taken=(r.data||[]).some(function(x){ return x.user_id!==myUid; });
    return {ok:!taken};
  }).catch(function(){ return {ok:true}; });
};
// 注册昵称占用（先查后写；并发极端情况仍可能重复，属平台无唯一约束的已知限制）
window.claimNickname=function(name){
  if(!currentUser) return Promise.resolve(false);
  return window.checkNicknameAvailable(name,currentUser.id).then(function(v){
    if(!v.ok) return false;
    return db.from('nicknames').insert({name:name}).then(function(r){
      return !r.error;
    }).catch(function(){ return false; });
  });
};
// 改名：占用新昵称 + 释放旧昵称
window.swapNickname=function(oldName,newName){
  return window.claimNickname(newName).then(function(ok){
    if(!ok) return false;
    if(oldName&&oldName!==newName){
      db.from('nicknames').delete().eq('name',oldName).eq('user_id',currentUser.id);
    }
    return true;
  });
};
// 启动时把已有成员昵称补登记到注册表（幂等：已存在则跳过）
window.syncExistingNicknames=function(){
  if(!currentUser||!member||!member.nickname) return;
  var name=member.nickname;
  db.from('nicknames').select('id').eq('name',name).eq('user_id',currentUser.id).limit(1).then(function(r){
    if(r.data&&r.data.length) return;
    window.checkNicknameAvailable(name,currentUser.id).then(function(v){
      if(v.ok) db.from('nicknames').insert({name:name});
    });
  });
};

})();
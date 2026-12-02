/* ============================================================
 * 备份管理日志.js — 论坛管理日志本地存档程序
 * 用法（在 E:\网站项目 目录下）：
 *   node site/备份管理日志.js
 * 功能：
 *   1. 从云端导出 admin_logs 全部操作日志（CSV + JSON）
 *   2. 保存到 E:\网站项目\任务日志\ 文件夹（按日期命名）
 *   3. 自动清理该文件夹中超过 30 天的旧备份（一个月一清）
 * 依赖：本机已安装并登录 @aweray/hsk-cli（hsk-cli auth login）
 * 建议：每周运行一次；可用 Windows 任务计划程序定时执行
 * ============================================================ */
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PROJECT_DIR = path.resolve(__dirname);           // site 目录
const LOG_DIR = path.resolve(__dirname, '..', '任务日志'); // E:\网站项目\任务日志
const KEEP_DAYS = 30;                                   // 备份保留 30 天

function run(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32' });
}

function main() {
  // 1. 确保日志目录存在
  if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });

  // 2. 导出云端日志（管理面 owner 通道，需 hsk-cli 登录态）
  console.log('正在从云端导出管理日志…');
  let raw;
  try {
    raw = run('hsk-cli', ['hbase', 'data', 'export', 'admin_logs', '--project-dir', PROJECT_DIR, '--format', 'csv']);
  } catch (e) {
    const msg = String(e.stdout || e.message || e);
    if (/AUTH_REQUIRED|登录/.test(msg)) {
      console.error('失败：hsk-cli 未登录。请先运行 hsk-cli auth login --format json 完成登录后重试。');
    } else {
      console.error('导出失败：' + msg.slice(0, 300));
    }
    process.exit(1);
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const csvPath = path.join(LOG_DIR, '管理日志-' + stamp + '.csv');
  // 同日多次运行追加序号，避免覆盖
  let finalCsv = csvPath, n = 1;
  while (fs.existsSync(finalCsv)) { finalCsv = path.join(LOG_DIR, '管理日志-' + stamp + '-' + (++n) + '.csv'); }
  fs.writeFileSync(finalCsv, '\ufeff' + raw, 'utf8');
  const lines = raw.trim() ? raw.trim().split(/\r?\n/).length - 1 : 0;
  console.log('已保存：' + finalCsv + '（' + Math.max(0, lines) + ' 条记录）');

  // 3. 定期清理：删除超过 30 天的旧备份（一个月一清）
  const cutoff = Date.now() - KEEP_DAYS * 86400e3;
  let removed = 0;
  for (const f of fs.readdirSync(LOG_DIR)) {
    if (!/^管理日志-.*\.(csv|json)$/.test(f)) continue; // 只清理本程序产生的备份
    const fp = path.join(LOG_DIR, f);
    const st = fs.statSync(fp);
    if (st.mtimeMs < cutoff) {
      fs.unlinkSync(fp);
      removed++;
      console.log('已清理过期备份：' + f);
    }
  }
  console.log('清理完成：删除 ' + removed + ' 个超过 ' + KEEP_DAYS + ' 天的旧备份。');
  console.log('全部完成。日志目录：' + LOG_DIR);
}

main();
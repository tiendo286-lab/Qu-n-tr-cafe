// Chạy bằng Node >=20: node cong_cu/fabi_c02_chrome/test.mjs
// Toàn bộ dữ liệu ca ở đây là giả; không gọi Fabi/Supabase thật.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import * as core from './core.mjs';
import { validationTests } from './validation_test.mjs';
import { installWebBridge } from './web_bridge.mjs';
import { bridgeTests } from './web_bridge_test.mjs';

export async function runTests() {
  let passed = 0;
  const check = (fn) => { fn(); passed++; };
  check(() => assert.equal(core.previousDay(Date.parse('2026-11-14T17:01:00Z')), '2026-11-14'));
  check(() => assert.equal(core.vnClock(Date.parse('2026-11-15T01:15:00Z')).minutes, 495));
  check(() => assert.equal(core.previousDay(Date.parse('2026-12-31T17:01:00Z')), '2026-12-31'));
  check(() => assert.throws(() => core.detailIdentity('https://other.example/report/revenue/revenue/shift-detail?shift_id=x&store=y')));
  check(() => assert.throws(() => core.detailIdentity('https://fabi.ipos.vn/report/revenue/revenue/shift-detail?store=y')));
  const day = core.previousDay(); const vn = day.split('-').reverse().join('/');
  const makeRow = (n) => ({ short: '#' + String(n).padStart(5, '0'), open: `${vn} 07:00`, close: `${vn} 12:00`, device: `TEST-DEVICE-${n}` });
  const rows = Array.from({ length: 12 }, (_, i) => makeRow(i + 1));
  const pages = [{ page: 1, pages: 2, rows: rows.slice(0, 10) }, { page: 2, pages: 2, rows: rows.slice(10) }];
  check(() => assert.equal(core.queueRows(pages, day).length, 12));
  check(() => assert.throws(() => core.queueRows([pages[0], pages[0]], day)));
  check(() => assert.throws(() => core.queueRows([{ page: 1, rows: [{ ...rows[0], close: '' }] }], day)));
  check(() => assert.throws(() => core.queueRows([{ page: 1, rows: [{ ...rows[0], open: '01/01/2000 07:00' }] }], day)));
  check(() => assert.throws(() => core.queueRows([], day)));
  // 0.3.9: ca 0 đồng mở thừa (giờ mở ngày khác / chưa đóng) vẫn vào danh sách để phần chạy nền mở chi tiết rồi bỏ qua.
  const thua = { ...rows[0], short: '#ZZZZ9', open: '01/01/2000 07:00', close: '', zero: true };
  check(() => assert.equal(core.queueRows([...pages, { page: 3, rows: [thua] }], day).length, 13));
  check(() => assert.throws(() => core.queueRows([{ page: 1, rows: [thua] }], day))); // chỉ có ca 0 đồng → chưa xác nhận được ngày
  check(() => assert.equal(core.skipZero(thua, 0, day), true));
  check(() => assert.equal(core.skipZero(rows[0], 0, day), false)); // ca có doanh thu không bao giờ bị bỏ
  check(() => assert.throws(() => core.skipZero(thua, null, day), /không đọc được số hoá đơn/));
  check(() => assert.throws(() => core.skipZero(thua, 2, day), /không mở trong ngày/));
  check(() => assert.equal(core.skipZero({ ...rows[0], zero: true }, 2, day), false)); // 0 đồng nhưng có hoá đơn, đúng ngày, đã đóng → nhập như thường
  // 0.3.0 (23/11/2026) — Fabi đổi sang đường dẫn /micro/, có dòng "trên tổng số N", thêm chọn ngày lấy bù.
  check(() => assert.equal(core.FABI, 'https://fabi.ipos.vn/micro/report/revenue/revenue/shift'));
  for (const base of ['https://fabi.ipos.vn/micro', 'https://fabi.ipos.vn']) {
    const u = base + '/report/revenue/revenue/shift-detail?store=S-1&shift_id=TEST00001';
    check(() => assert.deepEqual(core.detailIdentity(u), { id: 'TEST00001', store: 'S-1' }));
    check(() => assert.equal(core.isDetailUrl(u), true));
  }
  check(() => assert.throws(() => core.detailIdentity('https://fabi.ipos.vn/khac/report/revenue/revenue/shift-detail?store=S&shift_id=X')));
  check(() => assert.equal(core.isDetailUrl(core.FABI), false));
  check(() => assert.equal(core.isDetailUrl('https://other.example/micro/report/revenue/revenue/shift-detail?store=S&shift_id=X'), false));
  const counted = pages.map((p) => ({ ...p, total: 12 }));
  check(() => assert.equal(core.queueRows(counted, day).length, 12));
  check(() => assert.throws(() => core.queueRows(counted.map((p) => ({ ...p, total: 13 })), day), /13/)); // Fabi báo 13 ca mà chỉ đọc được 12 → dừng, không bỏ sót
  check(() => assert.throws(() => core.queueRows([counted[0], { ...counted[1], total: 11 }], day))); // tổng số đổi giữa hai trang
  const at = Date.parse('2026-11-23T01:00:00Z'); // 08:00 ngày 23/11 giờ Việt Nam
  check(() => assert.deepEqual(core.recentDays(3, at), ['2026-11-22', '2026-11-21', '2026-11-20']));
  check(() => assert.equal(core.recentDays(31, at).at(-1), '2026-10-23'));
  for (const [d, ok] of [['2026-11-22', true], ['2026-10-23', true], ['2026-10-22', false], ['2026-11-23', false], ['2026-11-24', false],
    ['2026-11-31', false], ['22/11/2026', false], ['2026-11-2', false], [undefined, false]]) check(() => assert.equal(core.validDay(d, at), ok, String(d)));
  check(() => assert.equal(core.vnDate('2026-11-18'), '18/11/2026'));
  const source =(await fs.readFile(new URL('./worker.js', import.meta.url), 'utf8')).replace(/^import .*;\n/gm, '');
  const fabiSource = await fs.readFile(new URL('./fabi_page.js', import.meta.url), 'utf8');
  const milanoSource = await fs.readFile(new URL('./milano_page.js', import.meta.url), 'utf8');
  new vm.Script(fabiSource.replace('export async function', 'async function'));
  new vm.Script(milanoSource.replace('export async function', 'async function'));
  passed += 2;
  // Danh sách giả theo đúng ngày được hỏi; trang nào cũng báo "trên tổng số" như Fabi mới.
  const pagesFor = (d, total) => {
    const v = d.split('-').reverse().join('/');
    const rs = Array.from({ length: 12 }, (_, i) => ({ ...makeRow(i + 1), open: `${v} 07:00`, close: `${v} 12:00` }));
    return [{ page: 1, pages: 2, total, rows: rs.slice(0, 10) }, { page: 2, pages: 2, total, rows: rs.slice(10) }];
  };
  // Ngày có thêm 1 ca 0 đồng mở thừa ở cuối trang 2 (giờ mở ngày hôm trước, chưa đóng).
  const withThua = (ps) => ps.map((p) => ({ ...p, total: 13, rows: p.page === 2 ? [...p.rows, { short: '#ZZZZ9', open: '01/01/2000 23:59', close: '', device: 'POS', zero: true }] : p.rows }));
  async function harness({ fail = false, missingStore = false, navigationReturnsNull = false, savedState, minutes = 495, beforeCreate, total = 12, saved = () => 'khop', failDay, web = () => ({}), thua = null, fabiOut = false, account = null, goodPass = 'mat-khau-gia', outAfterLists = null, blockAuto = false } = {}) {
    const local = savedState ? { state: structuredClone(savedState) } : {}, session = {}, tabs = new Map();
    if (account) local.fabiLogin = structuredClone(account);
    // 0.3.11: Fabi giả bị đăng xuất → mọi trang Fabi chuyển về trang đăng nhập cho tới khi đăng nhập đúng mật khẩu.
    const LOGIN = 'https://fabi.ipos.vn/login?redirect=%2Freport%2Frevenue%2Frevenue%2Fshift', fabi = { out: fabiOut, logins: 0, lists: 0 };
    const fabiUrl = (url) => (fabi.out && url?.startsWith('https://fabi.ipos.vn/') ? LOGIN : url);
    const time = { ...core.vnClock(), minutes }; let startup, message, installed;
    let id = 1, uploaded = 0, previewed = 0, checked = 0; const lists = [];
    const area = (store) => ({
      get: async (key) => Object.fromEntries([].concat(key).map((k) => [k, structuredClone(store[k])])),   // như Chrome: một khoá hoặc danh sách khoá
      set: async (data) => Object.assign(store, structuredClone(data)),
      remove: async (key) => { for (const k of [].concat(key)) delete store[k]; },
    });
    const context = vm.createContext({ ...core, installWebBridge, vnClock: () => ({ ...time }), console, Date, URL, Uint8Array, atob, btoa, setTimeout, crypto: webcrypto,
      fabiPage: function fabiPage() {}, milanoPage: function milanoPage() {},
      chrome: {
        storage: { local: area(local), session: area(session) },
        action: { setBadgeText: async () => {} },
        tabs: {
          create: async ({ url }) => { if (beforeCreate) await beforeCreate(); const t = { id: id++, url: fabiUrl(url), status: 'complete' }; tabs.set(t.id, t); return t; },
          update: async (n, { url }) => { if (url) tabs.get(n).url = fabiUrl(url); },
          get: async (n) => { if (!tabs.has(n)) throw Error('Đã đóng tab'); return tabs.get(n); },
          remove: async (n) => { tabs.delete(n); },
        },
        scripting: { executeScript: async ({ func, args: [command, arg], target }) => {
          if (fail) throw Error('Lỗi thử nghiệm');
          if (failDay && func.name === 'fabiPage' && arg?.day === failDay) throw Error('Lỗi thử nghiệm ngày ' + failDay);
          let result;
          if (func.name === 'fabiPage') {
            if (command === 'login') { fabi.logins++; if (arg.pass === goodPass) { fabi.out = false; tabs.get(target.tabId).url = core.FABI; } return [{ result: { submitted: true } }]; }
            if (command === 'loginMsg') return [{ result: { msg: blockAuto ? 'Hệ thống không hỗ trợ đăng nhập từ trình duyệt tự động. Vui lòng đăng nhập bằng trình duyệt thông thường.' : 'Sai tài khoản hoặc mật khẩu' } }];
            if (tabs.get(target.tabId).url.startsWith(LOGIN)) return [{ result: { pageError: 'Fabi cần đăng nhập lại trên tab vừa mở.' } }];
            if (command === 'list' && outAfterLists != null && ++fabi.lists > outAfterLists && !fabi.kicked) { fabi.kicked = true; fabi.out = true; tabs.get(target.tabId).url = LOGIN; return [{ result: { pageError: 'Chưa mở được danh sách C02. Fabi có thể cần đăng nhập.' } }]; }
            if (command === 'list') { lists.push(structuredClone(arg)); result = (thua == null ? pagesFor(arg.day, total) : withThua(pagesFor(arg.day, total)))[arg.page - 1]; }
            if (command === 'open') {
              const url = core.FABI + '-detail?store=TEST&shift_id=TEST' + arg.open.slice(0, 10).replace(/\D/g, '') + arg.short.slice(1);
              tabs.get(target.tabId).url = url; result = navigationReturnsNull ? null : { url, bills: arg.zero ? thua : 3 };
            }
            if (command === 'export') result = { base64: btoa('PK-test-' + arg.short) };
          } else {
            if (command === 'suspects') return [{ result: { days: web(arg) } }];
            const index = Number(arg.id.slice(-5)) - 1;
            if (command === 'preview') previewed++;
            if (command === 'check') { checked++; const st = saved(index, arg.day); result = { id: arg.id, hash: 'test-hash-' + arg.id, store: core.STORES[index % 4], state: st, diff: st === 'khac' ? ['doanh thu'] : [] }; return [{ result }]; }
            const hash = 'test-hash-' + arg.id;
            const unchanged = command === 'upload' && arg.previousHash === hash;
            if (command === 'upload' && !unchanged) uploaded++;
            result = { id: arg.id, hash, store: core.STORES[missingStore ? 0 : index % 4], status: unchanged ? 'unchanged' : 'khop' };
          }
          return [{ result }];
        } },
        alarms: { get: async () => ({}), create: async () => {}, onAlarm: { addListener() {} } },
        runtime: { id: 'test', getManifest: () => ({ version: '0.3.0' }), onInstalled: { addListener(fn) { installed = fn; } }, onStartup: { addListener(fn) { startup = fn; } }, onMessage: { addListener(fn) { message = fn; } }, onMessageExternal: { addListener() {} } },
      },
    });
    new vm.Script(source).runInContext(context);
    const run = (s) => vm.runInContext(s, context);
    return { run, local, session, time, fabi: () => fabi, startup: () => startup(), installed: (reason) => installed({ reason }), closeTab: (n) => tabs.delete(n), tabIds: () => [...tabs.keys()], tabCount: () => tabs.size, count: () => ({ uploaded, previewed, checked }), lists: () => lists,
      send: (type) => new Promise((resolve) => message({ type }, { id: 'test' }, resolve)) };
  }
  const h = await harness();
  await h.run("start('preview')"); await h.run('drive()');
  check(() => assert.equal(h.local.state.run.status, 'success'));
  check(() => assert.equal(h.local.state.run.results.length, 12));
  check(() => assert.deepEqual(h.count(), { uploaded: 0, previewed: 12, checked: 0 }));
  check(() => assert.equal(h.local.state.lastSuccess, undefined));
  await h.run("start('upload')"); await h.run('drive()');
  check(() => assert.equal(h.local.state.lastSuccess, day));
  check(() => assert.equal(h.count().uploaded, 12));
  check(() => assert.equal(h.count().previewed, 12)); // dùng lại đúng bộ đã kiểm tra, không xuất thêm
  await h.run("start('upload')"); await h.run('drive()');
  check(() => assert.equal(h.count().uploaded, 12)); // file nguyên vẹn + máy chủ xác nhận → không nhập lại
  check(() => assert.equal(h.session.pending, undefined));
  // 0.3.9: ngày có 13 ca, 1 ca 0 đồng không hoá đơn → bỏ qua ca đó, nhập đủ 12 ca còn lại, câu kết quả có ghi.
  const z = await harness({ thua: 0 });
  await z.run("start('preview')"); await z.run('drive()');
  check(() => assert.equal(z.local.state.run.status, 'success'));
  check(() => assert.equal(z.local.state.run.results.length, 12));
  check(() => assert.match(z.local.state.run.message, /Bỏ qua 1 ca 0 đồng.*#ZZZZ9/));
  await z.run("start('upload')"); await z.run('drive()');
  check(() => assert.deepEqual(z.count(), { uploaded: 12, previewed: 12, checked: 0 }));
  check(() => assert.equal(z.local.state.synced[day].count, 12));
  // Ca 0 đồng nhưng có hoá đơn mà mở ngoài ngày → dừng, không nhập gì.
  const z2 = await harness({ thua: 2 });
  await z2.run("start('preview')"); await z2.run('drive()'); await z2.run('drive()'); await z2.run('drive()');
  check(() => assert.equal(z2.local.state.run.status, 'error'));
  check(() => assert.equal(z2.count().uploaded, 0));
  const bad = await harness({ fail: true });
  await bad.run("start('preview')");
  await bad.run('drive()'); await bad.run('drive()'); await bad.run('drive()');
  check(() => assert.equal(bad.local.state.run.status, 'error'));
  check(() => assert.equal(bad.count().uploaded, 0));
  const missing = await harness({ missingStore: true });
  await missing.run("start('preview')");
  await missing.run('drive()'); await missing.run('drive()'); await missing.run('drive()');
  check(() => assert.equal(missing.local.state.run.status, 'error'));
  check(() => assert.equal(missing.local.state.lastSuccess, undefined));
  check(() => assert.equal(missing.count().uploaded, 0));
  const missingUpload = await harness({ missingStore: true });
  await missingUpload.run("start('upload')"); await missingUpload.run('drive()');
  check(() => assert.equal(missingUpload.count().uploaded, 0)); // lịch tự động cũng kiểm đủ bộ trước khi ghi
  const stopped = await harness(); await stopped.run("start('preview')");
  stopped.local.state.run.stopRequested = true;
  await stopped.run('drive()');
  check(() => assert.equal(stopped.local.state.run.status, 'stopped'));
  check(() => assert.equal(stopped.count().uploaded, 0));
  const navigated = await harness({ navigationReturnsNull: true });
  await navigated.run("start('preview')"); await navigated.run('drive()');
  check(() => assert.equal(navigated.local.state.run.status, 'success'));
  check(() => assert.equal(navigated.count().uploaded, 0));
  const off = await harness(); await off.startup(); await off.run('clock()');
  check(() => assert.equal(off.tabCount(), 0)); // cài mới chưa bật lịch không tự mở tab/nhập dữ liệu
  const auto = await harness({ minutes: 494 });
  auto.local.state = { enabled: true, run: null, done: {} };
  await auto.startup();
  check(() => assert.equal(auto.tabCount(), 0)); // trước 08:15 không chạy
  auto.time.minutes = 660; await auto.run('clock()'); // máy thức muộn lúc 11:00
  check(() => assert.equal(auto.local.state.run.status, 'success'));
  check(() => assert.equal(auto.count().uploaded, 12));
  check(() => assert.equal(auto.local.state.lastSuccess, day));
  check(() => assert.equal(auto.local.state.lastAuto, auto.time.day));
  await auto.run('clock()'); // 0.3.7: xong hôm qua thì lượt sau tự chạy nút 3 (hỏi web, bù ca lỗi cả tháng)
  for (let i = 0; i < 50 && auto.local.state.run.status === 'running'; i++) { await auto.run('drive()'); await new Promise((r) => setTimeout(r, 2)); }
  check(() => assert.equal(auto.local.state.run.mode, 'audit'));
  check(() => assert.equal(auto.local.state.run.status, 'success'));
  check(() => assert.equal(auto.local.state.lastAutoAudit, auto.time.day));
  check(() => assert.equal(auto.local.state.lastAuditOk, auto.time.day));
  check(() => assert.equal(auto.tabCount(), 2)); // 0.3.8: lượt tự chạy sau đóng 2 tab của lượt tự chạy trước
  await auto.run('clock()'); // mỗi ngày một lần
  auto.local.state.lastAutoAuditAt -= 2 * 3600000; await auto.run('clock()'); // đã xong thì 2 giờ sau cũng không chạy lại
  check(() => assert.equal(auto.tabCount(), 2));
  check(() => assert.equal(auto.count().uploaded, 12));
  await auto.run("control({ type: 'enable', value: true })"); // ô Tự chạy bật được dù lần cuối là kiểm tra tháng
  check(() => assert.equal(auto.local.state.enabled, true));
  const reopened = await harness({ savedState: auto.local.state, minutes: 900 });
  await reopened.startup();
  check(() => assert.equal(reopened.local.state.enabled, true));
  check(() => assert.equal(reopened.tabCount(), 0)); // mở lại Chrome cùng ngày không nhập lại ngày đã xong
  check(() => assert.equal(reopened.count().uploaded, 0));
  // 0.3.8: lượt tự chạy lỗi (hết đăng nhập Fabi…) thì 1 giờ sau tự thử lại, không bỏ cả ngày.
  const retry = await harness({ fail: true, minutes: 495 });
  retry.local.state = { enabled: true, run: null, done: {}, lastSuccess: '2000-01-01' };
  const userTab = await retry.run("chrome.tabs.create({ url: MILANO })"); // tab anh tự mở: không được đóng
  await retry.run('clock()');
  for (let i = 0; i < 5 && retry.local.state.run.status === 'running'; i++) await retry.run('drive()');
  check(() => assert.equal(retry.local.state.run.status, 'error'));
  check(() => assert.equal(retry.local.state.run.mode, 'upload'));
  check(() => assert.equal(retry.tabCount(), 3));
  await retry.run('clock()'); // ngay sau đó: chưa tới 1 giờ thì không mở thêm lượt hôm qua; lượt bù cả tháng thử 1 lần
  for (let i = 0; i < 5 && retry.local.state.run.status === 'running'; i++) await retry.run('drive()');
  check(() => assert.equal(retry.local.state.run.mode, 'audit'));
  check(() => assert.equal(retry.local.state.lastAuditOk, undefined));
  check(() => assert.equal(retry.tabCount(), 3)); // tab của lượt trước đã đóng
  await retry.run('clock()'); // vẫn trong 1 giờ: không chạy gì thêm
  check(() => assert.equal(retry.local.state.run.mode, 'audit'));
  check(() => assert.equal(retry.tabCount(), 3));
  const fixed = await harness({ savedState: retry.local.state, minutes: 560 });
  fixed.local.state.lastAutoAt -= 3600000; fixed.local.state.lastAutoAuditAt -= 3600000; // 1 giờ sau, đã đăng nhập lại
  await fixed.run('clock()');
  check(() => assert.equal(fixed.local.state.run.mode, 'upload'));
  check(() => assert.equal(fixed.local.state.run.status, 'success'));
  check(() => assert.equal(fixed.count().uploaded, 12));
  check(() => assert.equal(fixed.local.state.lastSuccess, day));
  await fixed.run('clock()'); // rồi lượt bù cả tháng cũng thử lại
  for (let i = 0; i < 50 && fixed.local.state.run.status === 'running'; i++) { await fixed.run('drive()'); await new Promise((r) => setTimeout(r, 2)); }
  check(() => assert.equal(fixed.local.state.run.mode, 'audit'));
  check(() => assert.equal(fixed.local.state.lastAuditOk, fixed.time.day));
  check(() => assert.ok(retry.tabIds().includes(userTab.id)));
  const lostFiles = await harness();
  await lostFiles.run("start('upload')");
  await lostFiles.run("(async () => { const s = await read(); while (s.run.phase !== 'commit') await step(s); await save(s); })()");
  delete lostFiles.session.batch;
  await lostFiles.run('drive()'); await lostFiles.run('drive()'); await lostFiles.run('drive()');
  check(() => assert.equal(lostFiles.local.state.run.status, 'error'));
  check(() => assert.equal(lostFiles.count().uploaded, 0)); // mất file tạm thì dừng, không ghi số giả
  check(() => assert.equal(lostFiles.local.state.lastSuccess, undefined));
  const beforeCommit = await harness();
  await beforeCommit.run("start('upload')");
  await beforeCommit.run("(async () => { const s = await read(); while (s.run.phase !== 'commit') await step(s); await save(s); })()");
  beforeCommit.local.state.run.stopRequested = true;
  await beforeCommit.run('drive()');
  check(() => assert.equal(beforeCommit.count().uploaded, 0)); // Dừng lúc chờ không nhập thêm ca kế tiếp
  check(() => assert.equal(beforeCommit.local.state.run.status, 'stopped'));
  const simultaneous = await harness();
  simultaneous.local.state = { enabled: true, run: null, done: {} };
  await simultaneous.run('Promise.all([clock(), clock()])');
  check(() => assert.equal(simultaneous.tabCount(), 2));
  check(() => assert.equal(simultaneous.count().uploaded, 12));
  const doubleClick = await harness();
  await doubleClick.run("Promise.allSettled([start('preview'), start('preview')])");
  check(() => assert.equal(doubleClick.tabCount(), 2));
  await doubleClick.run('drive()');
  check(() => assert.equal(doubleClick.local.state.run.status, 'success'));
  const mixed = await harness(); mixed.local.state = { enabled: true, run: null, done: {} };
  await mixed.run("Promise.all([start('preview'), clock()])");
  check(() => assert.equal(mixed.tabCount(), 2));
  check(() => assert.equal(mixed.local.state.lastAuto, undefined));
  await mixed.run('drive()'); await mixed.run('clock()');
  check(() => assert.equal(mixed.count().uploaded, 12)); // lệnh kiểm tra thủ công không làm mất lượt tự động trong ngày
  let began, release;
  const beganOpening = new Promise((resolve) => { began = resolve; });
  const openingGate = new Promise((resolve) => { release = resolve; });
  const cancelled = await harness({ beforeCreate: async () => { began(); await openingGate; } });
  cancelled.local.state = { enabled: true, run: null, done: {} };
  const opening = cancelled.run("start('preview')");
  await beganOpening; await cancelled.send('stop'); release(); await opening;
  check(() => assert.equal(cancelled.local.state.enabled, false));
  check(() => assert.equal(cancelled.local.state.run, null));
  check(() => assert.equal(cancelled.count().uploaded, 0));
  const partial = await harness(); await partial.run("start('upload')");
  await partial.run("(async () => { const s = await read(); while (s.run.phase !== 'commit') await step(s); await step(s); await save(s); })()");
  check(() => assert.equal(partial.count().uploaded, 1));
  delete partial.session.batch;
  await partial.run('drive()'); await partial.run('drive()'); await partial.run('drive()');
  check(() => assert.equal(partial.local.state.run.status, 'error'));
  check(() => assert.equal(partial.local.state.lastSuccess, undefined));
  const recovered = await harness({ savedState: partial.local.state });
  await recovered.run("start('upload')"); await recovered.run('drive()');
  check(() => assert.equal(recovered.local.state.run.status, 'success'));
  check(() => assert.equal(recovered.count().uploaded, 11)); // một ca đã xác minh trước khi mất phiên không bị nhập lại
  // 0.3.0 — chọn ngày để lấy bù (từ cửa sổ tiện ích), hôm qua vẫn bấm nút "Hôm qua" của Fabi.
  const settle = async (x) => { for (let i = 0; i < 400 && x.local.state?.run?.status === 'running'; i++) await new Promise((r) => setTimeout(r, 5)); };
  const back = await harness();
  const older = core.recentDays(5)[4];
  await back.run(`control({ type: 'preview', day: '${older}' })`); await settle(back);
  check(() => assert.equal(back.local.state.run.status, 'success'));
  check(() => assert.equal(back.local.state.run.day, older));
  check(() => assert.equal(back.local.state.run.results.length, 12));
  check(() => assert.ok(back.lists().length > 0 && back.lists().every((a) => a.day === older && a.useYesterday === false)));
  check(() => assert.equal(back.count().uploaded, 0));
  await back.run("control({ type: 'upload' })"); await settle(back); // nút Đồng bộ dùng đúng ngày vừa kiểm tra
  check(() => assert.equal(back.local.state.run.mode, 'upload'));
  check(() => assert.equal(back.local.state.run.status, 'success'));
  check(() => assert.equal(back.local.state.run.day, older));
  check(() => assert.equal(back.count().uploaded, 12));
  check(() => assert.equal(back.local.state.synced[older].count, 12));
  check(() => assert.equal(back.local.state.lastSuccess, older));
  await back.run("control({ type: 'preview' })"); await settle(back); // không chọn ngày → hôm qua
  check(() => assert.equal(back.local.state.run.day, day));
  check(() => assert.ok(back.lists().filter((a) => a.day === day).every((a) => a.useYesterday === true)));
  await back.run("control({ type: 'upload' })"); await settle(back);
  check(() => assert.equal(back.local.state.lastSuccess, day));
  await back.run(`control({ type: 'preview', day: '${older}' })`); await settle(back);
  await back.run("control({ type: 'upload' })"); await settle(back);
  check(() => assert.equal(back.local.state.lastSuccess, day)); // lấy bù ngày cũ không lùi mốc ngày mới nhất
  check(() => assert.equal(back.count().uploaded, 24)); // ngày cũ chạy lại, dữ liệu như cũ → không nhập lại
  const wrong = await harness();
  await assert.rejects(wrong.run("control({ type: 'preview', day: '2000-01-01' })")); passed++;
  await assert.rejects(wrong.run(`control({ type: 'preview', day: '${core.vnClock().day}' })`)); passed++; // hôm nay chưa xong ngày
  check(() => assert.equal(wrong.tabCount(), 0));
  const short = await harness({ total: 13 });
  await short.run("start('preview')"); await short.run('drive()'); await short.run('drive()'); await short.run('drive()');
  check(() => assert.equal(short.local.state.run.status, 'error')); // Fabi báo 13 ca, đọc được 12 → dừng
  check(() => assert.match(short.local.state.run.message, /13/));
  check(() => assert.equal(short.count().uploaded, 0));
  // Nạp bản mới: lỗi của bản cũ không còn hiện như lỗi mới (23/11 anh Tiến thấy lại câu lỗi cũ, tưởng bản mới vẫn hỏng).
  const oldError = { enabled: false, done: {}, run: { status: 'error', mode: 'preview', day, phase: 'list', attempts: 3, results: [], message: 'Chưa hoàn tất: Fabi đổi bộ lọc ngày; cần kiểm tra lại thao tác.' } };
  const updated = await harness({ savedState: oldError });
  await updated.installed('update'); await new Promise((r) => setTimeout(r, 20));
  check(() => assert.equal(updated.local.state.run.status, 'stopped'));
  check(() => assert.match(updated.local.state.run.message, /0\.3\.0/));
  check(() => assert.doesNotMatch(updated.local.state.run.message, /đổi bộ lọc/));
  check(() => assert.equal(updated.tabCount(), 0)); // không tự chạy lượt mới
  const busyRun = await harness({ savedState: { ...oldError, run: { ...oldError.run, status: 'running', attempts: 1 } } });
  await busyRun.installed('update'); await new Promise((r) => setTimeout(r, 20));
  check(() => assert.doesNotMatch(busyRun.local.state.run.message, /đổi bộ lọc/)); // lượt dở chạy tiếp ngay bằng bản mới
  check(() => assert.ok(busyRun.local.state.run.attempts >= 1 || busyRun.local.state.run.status !== 'running'));
  const stopNow = await harness({ savedState: { ...oldError, run: { ...oldError.run, status: 'running', attempts: 1 } } });
  await stopNow.send('stop');
  check(() => assert.equal(stopNow.local.state.run.status, 'stopped')); // không đang bước nào thì Dừng có hiệu lực ngay
  check(() => assert.equal(stopNow.local.state.enabled, false));
  const fresh = await harness({ savedState: oldError });
  await fresh.installed('install'); await new Promise((r) => setTimeout(r, 20));
  check(() => assert.equal(fresh.local.state.run.status, 'error')); // chỉ xử lý khi cập nhật bản
  // 0.3.5 — tab Fabi / Milano của tiện ích bị đóng giữa chừng thì tự mở lại, không kẹt "No tab with id".
  const closed = await harness();
  await closed.run("start('preview')");
  const [appTab, fabiTab] = closed.tabIds();
  closed.closeTab(fabiTab); closed.closeTab(appTab);
  await closed.run('drive()');
  check(() => assert.equal(closed.local.state.run.status, 'success'));
  check(() => assert.equal(closed.local.state.run.results.length, 12));
  check(() => assert.equal(closed.tabCount(), 2));
  // 0.3.2 — nút "3. Kiểm tra & bù ca thiếu cả tháng": ca thiếu tự nhập, ca khác Fabi chờ anh xem rồi mới nhập đè.
  const at2 = Date.parse('2026-11-23T01:00:00Z');
  check(() => assert.equal(core.monthDays(at2).length, 22));
  check(() => assert.equal(core.monthDays(at2)[0], '2026-11-01'));
  check(() => assert.equal(core.monthDays(at2).at(-1), '2026-11-22'));
  check(() => assert.equal(core.monthDays(Date.parse('2026-12-01T01:00:00Z')).length, 30)); // ngày 1 thì xét cả tháng trước
  const finish = async (x) => { for (let i = 0; i < 3000 && x.local.state?.run?.status === 'running'; i++) { await x.run('drive()'); await new Promise((r) => setTimeout(r, 2)); } };
  const month = core.monthDays();
  const idOf = (d, i) => 'TEST' + d.split('-').reverse().join('') + String(i + 1).padStart(5, '0');
  const all12 = (d) => Array.from({ length: 12 }, (_, i) => idOf(d, i));
  // Web báo: 2 ngày có lỗi (mỗi ngày 2 phiếu chưa có file = ca 1 và 6, 1 file thiếu số = ca 4); các ngày khác ổn.
  const badDays = [month[0], month[Math.min(2, month.length - 1)]];
  const web = () => Object.fromEntries(badDays.map((d) => [d, { missing: 2, saved: all12(d).filter((_, i) => i !== 0 && i !== 5), broken: [idOf(d, 3)] }]));
  const audit = await harness({ web, saved: (i) => (i === 0 || i === 5 ? 'thieu' : i === 3 ? 'khac' : 'khop') });
  await audit.run("control({ type: 'audit' })"); await finish(audit);
  const ar = () => audit.local.state.run;
  check(() => assert.equal(ar().mode, 'audit'));
  check(() => assert.equal(ar().status, 'success'));
  check(() => assert.deepEqual([...ar().days], badDays)); // chỉ mở Fabi ở ngày web báo lỗi
  check(() => assert.ok(audit.lists().every((a) => badDays.includes(a.day))));
  check(() => assert.equal(audit.count().checked, 3 * badDays.length)); // chỉ tải đúng ca thiếu + ca thiếu số
  check(() => assert.equal(audit.count().uploaded, 2 * badDays.length)); // ca thiếu tự nhập
  check(() => assert.equal(ar().results.filter((x) => x.status === 'khac').length, badDays.length));
  check(() => assert.equal(ar().counts.thieu, 2 * badDays.length));
  check(() => assert.equal(audit.local.state.lastSuccess, undefined));
  const pick = ar().results.filter((x) => x.status === 'khac').slice(0, 1).map((x) => x.id);
  await assert.rejects(audit.run("control({ type: 'overwrite', ids: ['KHONG-CO'] })")); passed++;
  await audit.run(`control({ type: 'overwrite', ids: ${JSON.stringify(pick)} })`); await finish(audit);
  check(() => assert.equal(audit.count().uploaded, 2 * badDays.length + 1)); // nhập đè đúng ca anh chọn
  check(() => assert.equal(ar().results.filter((x) => x.status === 'da_nhap_de').length, 1));
  check(() => assert.equal(ar().status, 'success'));
  const quiet = await harness();
  await quiet.run("control({ type: 'audit' })"); await finish(quiet);
  check(() => assert.equal(quiet.local.state.run.status, 'success')); // web không có ca lỗi → xong ngay, không mở Fabi
  check(() => assert.equal(quiet.lists().length, 0));
  check(() => assert.match(quiet.local.state.run.message, /không có ca/i));
  const stray = await harness({ web: () => ({ [month[0]]: { missing: 1, saved: all12(month[0]), broken: [] } }) });
  await stray.run("control({ type: 'audit' })"); await finish(stray);
  check(() => assert.equal(stray.count().checked, 0)); // phiếu chưa có file mà Fabi không có ca nào thiếu → ghi lại, không tải
  check(() => assert.ok(stray.local.state.run.failures.some((f) => f.day === month[0])));
  const skip = await harness({ web, failDay: badDays[0] });
  await skip.run("control({ type: 'audit' })"); await finish(skip);
  check(() => assert.equal(skip.local.state.run.status, 'success')); // một ngày lỗi không chặn các ngày khác
  check(() => assert.ok(skip.local.state.run.failures.some((f) => f.day === badDays[0])));
  check(() => assert.equal(skip.count().checked, 3 * (badDays.length - 1)));
  const dead = await harness({ fail: true });
  await dead.run("control({ type: 'audit' })"); await finish(dead);
  check(() => assert.equal(dead.local.state.run.status, 'error')); // không hỏi được web (hết phiên…) thì dừng
  check(() => assert.equal(dead.count().uploaded, 0));
  // 0.3.11 (22/12/2026): Fabi bị đăng xuất 19–22/12 không ai biết → tự đăng nhập lại bằng tài khoản lưu ở khung tiện ích.
  const ACC = { user: 'may-milano', pass: 'mat-khau-gia', at: Date.now() - 1000 };
  const drives = async (x, n) => { for (let i = 0; i < n && x.local.state.run?.status === 'running'; i++) await x.run('drive()'); };
  const li1 = await harness({ fabiOut: true, account: ACC });
  await li1.run("start('preview')"); await drives(li1, 3);
  check(() => assert.equal(li1.local.state.run.status, 'success'));
  check(() => assert.equal(li1.local.state.run.results.length, 12));
  check(() => assert.equal(li1.fabi().logins, 1));
  check(() => assert.ok(li1.local.fabiLoginLog.okAt > 0));
  check(() => assert.ok(!JSON.stringify(li1.local.state).includes(ACC.pass))); // mật khẩu không nằm trong state (web đọc state qua cầu nối)
  check(() => assert.ok(!JSON.stringify(li1.local.state).includes(ACC.user)));
  const li2 = await harness({ fabiOut: true });   // chưa lưu tài khoản → dừng, báo rõ
  await li2.run("start('preview')"); await drives(li2, 5);
  check(() => assert.equal(li2.local.state.run.status, 'error'));
  check(() => assert.match(li2.local.state.run.message, /Fabi bị đăng xuất/));
  check(() => assert.equal(li2.fabi().logins, 0));
  const li3 = await harness({ fabiOut: true, account: { ...ACC, pass: 'sai' } });   // sai mật khẩu → thử 1 lần, 30 phút sau mới thử lại
  await li3.run('LOGIN_WAIT = 700'); await li3.run("start('preview')"); await drives(li3, 5);
  check(() => assert.equal(li3.local.state.run.status, 'error'));
  check(() => assert.equal(li3.fabi().logins, 1));
  check(() => assert.match(li3.local.state.run.message, /30 phút sau|Sai tài khoản hoặc mật khẩu/));
  check(() => assert.equal(li3.local.fabiLoginLog.msg, 'Sai tài khoản hoặc mật khẩu'));
  await li3.run("start('preview')"); await drives(li3, 5);
  check(() => assert.equal(li3.fabi().logins, 1)); // trong 30 phút không thử lại (tránh Fabi khoá tài khoản)
  check(() => assert.match(li3.local.state.run.message, /30 phút sau/));
  li3.local.fabiLogin = { ...ACC, at: Date.now() };   // anh lưu lại đúng mật khẩu → thử ngay
  await li3.run("start('preview')"); await drives(li3, 3);
  check(() => assert.equal(li3.local.state.run.status, 'success'));
  check(() => assert.equal(li3.fabi().logins, 2));
  const li4 = await harness({ account: ACC, outAfterLists: 3 });   // đang chạy thì bị đá ra → tự vào lại, chạy tiếp, không tốn lần thử
  await li4.run("start('preview')"); await drives(li4, 4);
  check(() => assert.equal(li4.local.state.run.status, 'success'));
  check(() => assert.equal(li4.local.state.run.results.length, 12));
  check(() => assert.equal(li4.fabi().logins, 1));
  // Fabi từ chối đăng nhập tự động → thôi hẳn (kể cả sau 30 phút), không thử lách; lưu lại tài khoản mới thử lại.
  const li5 = await harness({ fabiOut: true, account: ACC, goodPass: 'khong-bao-gio-dung', blockAuto: true });
  await li5.run('LOGIN_WAIT = 700'); await li5.run("start('preview')"); await drives(li5, 5);
  check(() => assert.equal(li5.local.state.run.status, 'error'));
  check(() => assert.match(li5.local.state.run.message, /không cho tiện ích tự đăng nhập/));
  check(() => assert.equal(li5.local.fabiLoginLog.blocked, true));
  li5.local.fabiLoginLog.failAt -= 31 * 60000; li5.local.fabiLogin.at -= 40 * 60000;   // 31 phút sau lần bị từ chối (tài khoản lưu từ trước đó)
  await li5.run("start('preview')"); await drives(li5, 5);
  check(() => assert.equal(li5.fabi().logins, 1));
  check(() => assert.match(li5.local.state.run.message, /đăng nhập tay/));
  passed += await validationTests(day, core.STORES[0]);
  passed += await bridgeTests();
  return { passed, note: 'Dữ liệu giả; chưa thay thế kiểm tra Chrome/Fabi/Milano thật.' };
}
// So bằng URL đã mã hoá để chạy được cả khi đường dẫn có dấu cách (vd "Milano App").
if (typeof process !== 'undefined' && process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) console.log(await runTests());

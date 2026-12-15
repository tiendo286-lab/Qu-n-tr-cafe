// Tiện ích "Milano — Lấy số liệu HRM" (anh Tiến 15/12/2026: web tự lấy số liệu HRM "giống tải file Fabi", máy tự lấy không ai phải làm).
// Mỗi sáng từ 08:30 (lỗi thì 1 giờ sau thử lại): mở HRM › Bảng lương theo công ty → Xuất cho chu kỳ này → chờ HRM xử lý xong →
// lấy file → mở trang Milano › Bảng lương theo ngày → web đọc file và lưu (như nút "Chọn Báo cáo lương HRM").
// Chỉ XUẤT file trên HRM, không sửa gì trên HRM.
import { HRM, MILANO, kyThang, thangTuDong, vnClock, denGio, trangDieuKhien, lenhHopLe, webView, base64 } from './core.mjs';
import { hrmPage } from './hrm_page.js';
import { milanoPage } from './milano_page.js';

const MAC_DINH = { enabled: true, last: {} };
const doc = async () => ({ ...MAC_DINH, ...((await chrome.storage.local.get('state')).state || {}) });
async function ghi(s) {
  await chrome.storage.local.set({ state: s });
  await chrome.action.setBadgeText({ text: s.run?.status === 'running' ? '…' : s.run?.status === 'error' ? '!' : '' });
}
let dangChay = false;
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));

async function moThe(url, active) {
  let t;
  try { t = await chrome.tabs.create({ url, active }); }
  catch (_) { const w = await chrome.windows.create({ url, focused: active }); t = w.tabs[0]; }   // Chrome không còn cửa sổ nào
  await choTai(t.id);
  return t.id;
}
async function choTai(tabId) {
  for (let i = 0; i < 120; i++) { if ((await chrome.tabs.get(tabId)).status === 'complete') return; await ngu(250); }
  throw Error('Trang tải quá lâu; sẽ thử lại.');
}
async function chay(tabId, func, args, goc) {
  const tab = await chrome.tabs.get(tabId);
  if (!tab.url?.startsWith(goc)) throw Error(goc.startsWith(HRM.slice(0, 20)) ? 'Thẻ HRM bị chuyển trang — có thể HRM cần đăng nhập lại.' : 'Thẻ Milano bị chuyển trang — có thể cần đăng nhập lại.');
  const r = await chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', func, args });
  const v = r?.[0]?.result;
  if (v == null) throw Error('Trang chưa trả kết quả.');
  if (v.pageError) throw Error(v.pageError);
  return v;
}
// Một tháng: xuất trên HRM → lấy file → web đọc + lưu.
async function motThang(month, tuDong, the, baoTien) {
  const { nhan, ky } = kyThang(month);
  if (the.hrm == null) the.hrm = await moThe(HRM, true);
  else { await chrome.tabs.update(the.hrm, { url: HRM, active: true }); await ngu(500); await choTai(the.hrm); }
  await chrome.tabs.update(the.hrm, { active: true });   // thẻ nền HRM chạy chậm — đưa lên trước
  await ngu(3000);
  baoTien(`Tháng ${month.slice(5)}/${month.slice(0, 4)}: đang bấm Xuất trên HRM…`);
  const { goc } = await chay(the.hrm, hrmPage, ['xuat', { nhan, ky }], 'https://hrm.ipos.vn/');
  let x = { xong: false };
  for (let i = 0; i < 15 && !x.xong; i++) {   // tối đa ~5 phút; mỗi lần hỏi ≤ 20 giây
    baoTien(`Tháng ${month.slice(5)}/${month.slice(0, 4)}: HRM đang xử lý báo cáo lương… (${(i + 1) * 20} giây)`);
    x = await chay(the.hrm, hrmPage, ['cho', { ky, goc }], 'https://hrm.ipos.vn/');
  }
  if (!x.xong) throw Error('HRM chưa xử lý xong báo cáo lương sau 5 phút; sẽ thử lại.');
  if (!x.moi) { await chrome.tabs.reload(the.hrm); await ngu(500); await choTai(the.hrm); await ngu(3000); }   // chuông chưa có thông báo mới → tải lại trang
  const { url } = await chay(the.hrm, hrmPage, ['url', { ky }], 'https://hrm.ipos.vn/');
  const ngayFile = /\/export\/(\d{4})\/(\d{2})\/(\d{2})\//.exec(url), homNay = [vnClock().day, new Date().toISOString().slice(0, 10)];
  if (!ngayFile || !homNay.includes(ngayFile.slice(1).join('-'))) throw Error('File HRM không phải bản vừa xuất hôm nay — không nhận; sẽ thử lại.');
  const res = await fetch(url);
  if (!res.ok) throw Error(`Tải file HRM lỗi ${res.status}.`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length < 1000 || bytes.length > 20e6) throw Error('File HRM có cỡ lạ — không nhận.');
  baoTien(`Tháng ${month.slice(5)}/${month.slice(0, 4)}: đang lưu lên web…`);
  const dichMilano = MILANO + '#/quan-ly/chot-thang/luong-ngay?thang=' + month;
  if (the.app == null) the.app = await moThe(dichMilano, false);
  await ngu(2000);
  const c = vnClock();
  return await chay(the.app, milanoPage, [{ month, base64: base64(bytes), tuDong,
    ten: `Báo cáo lương HRM ${month.slice(5)}-${month.slice(0, 4)} (tiện ích tự lấy ${c.day.slice(8)}/${c.day.slice(5, 7)}).xlsx` }], MILANO);
}
// Một lượt: các tháng lần lượt; đóng thẻ đã mở khi xong.
async function luot(months, tuDong) {
  if (dangChay) return false;
  dangChay = true;
  const s = await doc(), the = {};
  s.run = { status: 'running', month: months.at(-1), started: Date.now(), message: 'Đang bắt đầu…', tuDong };
  await ghi(s);
  const baoTien = (m) => { s.run.message = m; chrome.storage.local.set({ state: s }); };
  let loi = null;
  try {
    for (const m of months) {
      try { const r = await motThang(m, tuDong, the, baoTien); s.last[m] = { at: Date.now(), trang: r.trang, n: r.n ?? null, loi: null }; }
      catch (e) { loi = e.message || String(e); s.last[m] = { ...(s.last[m] || {}), loiAt: Date.now(), loi }; }
    }
  } finally {
    for (const id of [the.hrm, the.app]) if (id != null) await chrome.tabs.remove(id).catch(() => {});
    const ngan = (m) => `${m.slice(5)}/${m.slice(0, 4)}`;
    s.run = { ...s.run, status: loi ? 'error' : 'success', finished: Date.now(),
      message: loi ? `Chưa lấy được: ${loi}` : months.map((m) => `Tháng ${ngan(m)}: ${({ da_luu: 'đã lưu số liệu mới', giong: 'HRM không đổi so với bản đang lưu', da_chot: 'tháng đã chốt bảng công — không ghi đè' })[s.last[m].trang] || 'xong'}`).join(' · ') };
    if (tuDong && !loi) s.okDay = vnClock().day;
    await ghi(s);
    dangChay = false;
  }
  return true;
}

async function dongHo() {
  const s = await doc();
  if (dangChay || !denGio(s)) return;
  const c = vnClock();
  s.autoDay = c.day; s.autoAt = Date.now();
  await ghi(s);
  await luot(thangTuDong(c.day), true);
}
chrome.runtime.onInstalled.addListener(async () => {
  await chrome.alarms.create('hrm-clock', { periodInMinutes: 15 });
  const s = await doc(); if (s.run?.status === 'running') s.run.status = 'error'; await ghi(s);
});
chrome.runtime.onStartup.addListener(async () => {
  if (!await chrome.alarms.get('hrm-clock')) await chrome.alarms.create('hrm-clock', { periodInMinutes: 15 });
  const s = await doc(); if (s.run?.status === 'running') { s.run.status = 'error'; s.run.message = 'Lượt trước bị ngắt (Chrome tắt).'; } await ghi(s);
});
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'hrm-clock') dongHo(); });

// Cửa sổ tiện ích
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return false;
  (async () => {
    if (m?.type === 'run') luot([vnClock().day.slice(0, 7)], false);
    if (m?.type === 'enable') { const s = await doc(); s.enabled = !!m.value; await ghi(s); }
    await ngu(100);
    return doc();
  })().then((s) => reply({ state: s }), (e) => reply({ error: e.message }));
  return true;
});
// Trang web Chốt tháng › Bảng lương theo ngày: xem trạng thái, bấm "Lấy lại số liệu HRM" cho tháng đang xem.
chrome.runtime.onMessageExternal.addListener((m, sender, reply) => {
  (async () => {
    if (!lenhHopLe(m) || sender.id || !sender.tab?.id || sender.frameId !== 0 || !trangDieuKhien(sender.url)) throw Error('NOT_ALLOWED');
    if (m.type === 'run') { luot([m.month], false); await ngu(200); }
    return webView(await doc(), chrome.runtime.getManifest().version);
  })().then((state) => reply({ state }), () => reply({ error: 'Không có quyền điều khiển tiện ích từ trang này.' }));
  return true;
});

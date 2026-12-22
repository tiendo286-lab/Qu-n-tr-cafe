// Tiện ích "Milano — Lấy số liệu HRM" (anh Tiến 15/12/2026: web tự lấy số liệu HRM "giống tải file Fabi", máy tự lấy không ai phải làm).
// Phần 2 — mỗi sáng từ 08:30 (lỗi thì 1 giờ sau thử lại): HRM › Bảng lương theo công ty → (0.2.0) Tính lại lương khi được → Xuất cho chu kỳ này
// → chờ HRM xử lý xong → lấy file → thẻ Milano: web đọc file và lưu (như nút "Chọn Báo cáo lương HRM").
// Phần 3 (0.2.0, anh Tiến chốt 15/12/2026 23:49) — mỗi 15 phút hỏi web việc máy sửa HRM của tuần đã Chốt tuần (Chủ đã Đồng ý, hoặc anh đã bật
// "Từ nay tự lập không cần hỏi"): thêm / gỡ lịch bỏ ca, lập phiếu x2 / trừ bằng "Thêm từ Excel" (email lấy ở Danh sách nhân viên HRM), xoá phiếu Chủ Hoàn lại → báo web từng việc
// → Tính lại lương → lấy file → web đánh dấu việc "đã thấy trên HRM". Lỗi một bước: việc đó ghi "lỗi", dừng cả lượt, 1 giờ sau mới thử lại.
// Tính lại lương chỉ khi tháng chưa Chốt tháng trên web và mọi dòng bảng lương HRM "Chưa gửi phiếu lương". Không bấm Gửi phiếu lương / Thanh toán.
// Rà soát cuối 16/12: mỗi tiện ích có mã máy (mayId) — chỉ một máy giữ lượt sửa HRM (máy khác đang giữ thì không làm; máy im 30 phút thì máy khác nhận);
// trước khi sửa lịch / phiếu của tháng: kiểm HRM "Chưa gửi phiếu lương" (lệnh kiemgui, chỉ đọc); trước khi thêm lịch: báo web bắt đầu (đếm lần thử —
// lượt trước thêm rồi đứt thì lần sau thấy "có sẵn" vẫn coi là máy thêm); việc Chủ vừa huỷ thì bỏ qua; lấy file theo thông báo có giờ từ lúc bấm Xuất.
// Bước 2 (0.3.0, anh Tiến chốt 17/12/2026): bù giờ quên chấm công — Bảng chấm công › ô quên › Sửa công, điền giờ phiếu ca web, giữ phạt quên chấm;
// như thêm lịch: báo web bắt đầu (đếm lần thử) trước khi bấm, HRM đã có đúng giờ (lượt trước lưu rồi đứt) thì báo "có sẵn".
import { HRM, MILANO, kyThang, thangTuDong, vnClock, denGio, trangDieuKhien, lenhHopLe, webView, base64, canTaiLai, denLuotMay, buocMay, fileCanDon, DON_SAU_MS } from './core.mjs';
const ml = (m) => `${m.slice(5)}/${m.slice(0, 4)}`;
import { hrmPage } from './hrm_page.js';
import { milanoPage } from './milano_page.js';

const MAC_DINH = { enabled: true, last: {}, buCa: false };   // buCa (0.6.0): anh bật "Cho máy bù cả ca thật" — chưa bật thì bù cả ca chỉ chạy thử, dừng trước Lưu
const doc = async () => ({ ...MAC_DINH, ...((await chrome.storage.local.get('state')).state || {}) });
async function ghi(s) {
  await chrome.storage.local.set({ state: s });
  const r = [s.run, s.runMay];
  await chrome.action.setBadgeText({ text: r.some((x) => x?.status === 'running') ? '…' : r.some((x) => x?.status === 'error') ? '!' : '' });
}
let dangChay = false;
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const GOC_HRM = 'https://hrm.ipos.vn/';
const MOT_GIO = 60 * 60 * 1000;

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
// Thẻ HRM của lượt: mở / chuyển tới url rồi đưa lên trước (thẻ nền HRM chạy chậm).
async function moHrm(the, url) {
  if (the.hrm == null) the.hrm = await moThe(url, true);
  else { await chrome.tabs.update(the.hrm, { url, active: true }); await ngu(500); await choTai(the.hrm); }
  await chrome.tabs.update(the.hrm, { active: true });
  await ngu(3000);
}
const hrm = (the, lenh, args) => chay(the.hrm, hrmPage, [lenh, args], GOC_HRM);
// Thẻ Milano đang đăng nhập: dùng thẻ đang mở sẵn (khi xong không đóng); không có thì mở thẻ nền.
const timMilano = async () => (await chrome.tabs.query({ url: MILANO + '*', status: 'complete', discarded: false }))[0] || null;
async function moMilano(the, dich) {
  if (the.app != null) return;
  const t = await timMilano();
  if (t) { the.app = t.id; the.appSan = true; return; }
  the.app = await moThe(dich, false);
  await ngu(2000);
}
const web = async (the, lenh, x = {}) => (await chay(the.app, milanoPage, [{ lenh, ...x }], MILANO)).kq;
async function dongThe(the) {
  if (the.hrm != null) await chrome.tabs.remove(the.hrm).catch(() => {});
  if (the.app != null && !the.appSan) await chrome.tabs.remove(the.app).catch(() => {});
}

// Tính lại lương tháng m trên HRM khi được (web: tháng chưa Chốt tháng; trang HRM: mọi dòng "Chưa gửi phiếu lương"). Ghi nhật ký máy.
async function tinhLai(m, the, baoTien, tu = null) {
  const { nhan, ky } = kyThang(m), ml = `${m.slice(5)}/${m.slice(0, 4)}`;
  if (!(await web(the, 'choTinhLai', { month: m }))?.duoc) return false;   // tháng đã Chốt tháng trên web: không bấm
  await moHrm(the, HRM);
  baoTien(`Tháng ${ml}: đang kiểm bảng lương HRM rồi bấm Tính lại lương…`);
  const r = await hrm(the, 'tinhlai', { nhan, ky });
  if (!r.bam) { await web(the, 'nkMay', { loai: 'loi', thang: m, tu, ghi: r.vi }); return false; }
  let x = { xong: false };
  for (let i = 0; i < 15 && !x.xong; i++) {   // tối đa ~5 phút; mỗi lần hỏi ≤ 20 giây
    baoTien(`Tháng ${ml}: HRM đang tính lại lương…${x.pt != null ? ` ${x.pt}%` : ''}`);
    x = await hrm(the, 'cho_tinh', {});
  }
  if (!x.xong) throw Error(`HRM tính lại lương tháng ${ml} quá 5 phút.`);
  await web(the, 'nkMay', { loai: 'tinh_lai', thang: m, tu,
    ghi: tu ? `Máy bấm Tính lại lương tháng ${ml} sau khi sửa tuần ${tu.slice(8)}/${tu.slice(5, 7)}.` : `Máy bấm Tính lại lương tháng ${ml} trước khi lấy file.` });
  return true;
}
// Một tháng: Tính lại lương (khi được) → xuất trên HRM → lấy file → web đọc + lưu → việc máy đã làm mà file mới đã có thì web ghi "đã thấy".
async function motThang(month, tuDong, the, baoTien, tu = null) {
  const { nhan, ky } = kyThang(month), ml = `${month.slice(5)}/${month.slice(0, 4)}`;
  await moMilano(the, MILANO + '#/quan-ly/chot-thang/luong-ngay?thang=' + month);
  try { await tinhLai(month, the, baoTien, tu); }
  catch (e) { await web(the, 'nkMay', { loai: 'loi', thang: month, tu, ghi: `Tính lại lương tháng ${ml}: ${e.message || e}` }).catch(() => {}); }   // không tính lại được vẫn lấy file
  await moHrm(the, HRM);
  baoTien(`Tháng ${ml}: đang bấm Xuất trên HRM…`);
  const { goc, sau } = await hrm(the, 'xuat', { nhan, ky });   // sau = giờ VN lúc bấm Xuất: chỉ nhận thông báo từ giờ đó (không lấy bản xuất cũ)
  let x = { xong: false };
  for (let i = 0; i < 15 && !x.xong; i++) {   // tối đa ~5 phút; mỗi lần hỏi ≤ 20 giây
    baoTien(`Tháng ${ml}: HRM đang xử lý báo cáo lương… (${(i + 1) * 20} giây)`);
    x = await hrm(the, 'cho', { ky, goc });
  }
  if (!x.xong) throw Error('HRM chưa xử lý xong báo cáo lương sau 5 phút; sẽ thử lại.');
  if (!x.moi) { await chrome.tabs.reload(the.hrm); await ngu(500); await choTai(the.hrm); await ngu(3000); }   // chuông chưa có thông báo mới → tải lại trang
  const { url } = await hrm(the, 'url', { ky, sau });
  const ngayFile = /\/export\/(\d{4})\/(\d{2})\/(\d{2})\//.exec(url), homNay = [vnClock().day, new Date().toISOString().slice(0, 10)];
  if (!ngayFile || !homNay.includes(ngayFile.slice(1).join('-'))) throw Error('File HRM không phải bản vừa xuất hôm nay — không nhận; sẽ thử lại.');
  const res = await fetch(url);
  if (!res.ok) throw Error(`Tải file HRM lỗi ${res.status}.`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length < 1000 || bytes.length > 20e6) throw Error('File HRM có cỡ lạ — không nhận.');
  baoTien(`Tháng ${ml}: đang lưu lên web…`);
  const c = vnClock();
  const r = await chay(the.app, milanoPage, [{ month, base64: base64(bytes), tuDong,
    ten: `Báo cáo lương HRM ${month.slice(5)}-${month.slice(0, 4)} (tiện ích tự lấy ${c.day.slice(8)}/${c.day.slice(5, 7)}).xlsx` }], MILANO);
  const vi = ({ da_luu: 'đã lưu số liệu mới', giong: 'HRM không đổi so với bản đang lưu', da_chot: 'tháng đã chốt bảng công — không ghi đè' })[r.trang] || 'xong';
  await web(the, 'nkMay', { loai: 'lay_file', thang: month, tu, ghi: `Lấy file HRM tháng ${ml}: ${vi}.` }).catch(() => {});
  if (r.trang !== 'da_chot') await web(the, 'thayMay', { month }).catch(() => {});
  return r;
}
// Lượt lấy file: các tháng lần lượt; đóng thẻ đã mở khi xong.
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
    await dongThe(the);
    const ngan = (m) => `${m.slice(5)}/${m.slice(0, 4)}`;
    s.run = { ...s.run, status: loi ? 'error' : 'success', finished: Date.now(),
      message: loi ? `Chưa lấy được: ${loi}` : months.map((m) => `Tháng ${ngan(m)}: ${({ da_luu: 'đã lưu số liệu mới', giong: 'HRM không đổi so với bản đang lưu', da_chot: 'tháng đã chốt bảng công — không ghi đè' })[s.last[m].trang] || 'xong'}`).join(' · ') };
    if (tuDong && !loi) s.okDay = vnClock().day;
    await ghi(s);
    dangChay = false;
  }
  return true;
}

// Một bước trên HRM; báo web từng việc (kèm mã máy). Trả số việc xong. Lỗi → các việc của bước ghi "lỗi" rồi ném tiếp (dừng cả lượt).
async function motBuoc(b, the) {
  const may = the.may;
  // báo web, thử lại 3 lần (mạng chập chờn) để sổ không lệch với HRM; hang (0.4.0) = các hàng ca máy đã gỡ / thêm lại của việc gỡ mọi lịch
  const ket = async (id, ok, loi = null, hang = null) => {
    for (let i = 0; ; i++) { try { return await web(the, 'ketMay', { id, ok, loi, may, ...(Array.isArray(hang) ? { hang } : {}) }); } catch (e) { if (i >= 2) throw e; await ngu(2000); } }
  };
  try {
    if (b.loi) throw Error(b.loi);
    // việc mới (lam, 0.4.0; bản cũ: thêm lịch / bù giờ) báo web bắt đầu (đếm lần thử) trước khi bấm; Chủ vừa huỷ → 0: bỏ qua
    if ((b.lam ?? ((b.lenh === 'lich' && b.args.them) || b.lenh === 'gio')) && !(await web(the, 'batMay', { id: b.ids[0], may }))) { the.boQua = (the.boQua || 0) + 1; return 0; }
    await moHrm(the, b.url);
    if (b.lenh === 'gio') {
      // 0.6.0 bù cả ca: chưa biết hộp HRM của ô chưa có công → chưa bật "bù cả ca thật" thì chạy thử (trang HRM điền rồi dừng trước Lưu, trả mô tả)
      const thu = b.args.ben === 'ca' && !the.buCa, r = await hrm(the, 'gio', thu ? { ...b.args, thu: true } : b.args);
      if (r.thu) throw Error(`Chế độ thử bù cả ca (chưa lưu gì trên HRM): ${r.vi || 'máy đã điền xong'} — đúng thì bật "Cho máy bù cả ca thật" ở cửa sổ tiện ích rồi bấm Thử lại.`);
      await ket(b.ids[0], true, r.da_co ? 'co_san' : null);
      return 1;
    }
    if (b.lenh === 'lich') {
      const r = await hrm(the, 'lich', b.args);   // việc mới mà HRM đã đúng như cần (đã có lịch cần thêm / không có lịch cần gỡ) → "có sẵn"
      await ket(b.ids[0], true, (b.lam ?? !!b.args.them) && (b.args.them ? r.da_co : r.khong_co) ? 'co_san' : null);
      return 1;
    }
    if (b.lenh === 'golich') {   // 0.4.0 đổi quán: việc mới đọc mọi hàng ca rồi bỏ tích người ở từng hàng; Hoàn lại tích lại đúng các hàng đã gỡ
      const { cs, ngay, ma, them } = b.args, doi = [];
      try {
        let hang = b.args.hang || [];
        if (!them) {
          const r = await hrm(the, 'hanglich', { cs, ngay });
          if (r.khac?.length) throw Error(`Lịch làm việc ${cs} có hàng ca không đọc được giờ ("${r.khac.join('", "')}") — máy không gỡ lịch, anh xem.`);
          hang = r.hang || [];
        }
        for (const h of hang) {
          const r = await hrm(the, 'lich', { cs, ngay, ca: h.ca, caGio: h.caGio, ma, them });
          if (r.ok) doi.push({ ca: h.ca, caGio: h.caGio });
        }
      } catch (e) { e.hang = doi; throw e; }
      await ket(b.ids[0], true, doi.length ? null : 'co_san', doi);
      return 1;
    }
    if (b.lenh === 'phieu') {
      const co = (await hrm(the, 'timphieu', b.tim)).co, da = b.tim.ma.filter((m) => co[m] > 0);
      if (da.length && da.length < b.ids.length) throw Error(`HRM đã có sẵn phiếu ${da.join(', ')} của file này — máy không lập lại, anh xem trang phiếu HRM.`);
      if (!da.length) {   // đã có đủ = lượt trước bấm Thêm rồi đứt → không lập lại
        if (!the.nv) {   // HRM bắt buộc Email NV: đọc Danh sách nhân viên HRM một lần mỗi lượt, cho mọi mã cần lập phiếu của lượt
          await moHrm(the, GOC_HRM + 'employee');
          the.nv = (await hrm(the, 'nhanvien', { ma: the.maPhieu || b.ma })).nv || {};
        }
        const f = await web(the, 'filePhieuMay', { dong: b.dong, nv: the.nv });
        if (!f?.base64 || Number(f.n) !== b.args.n || JSON.stringify((f.ids || []).map(Number)) !== JSON.stringify(b.ids)) throw Error('File phiếu web dựng không khớp việc — máy không lập.');
        await moHrm(the, b.url);
        await hrm(the, 'phieu', { ...b.args, base64: f.base64 });
        await moHrm(the, b.url);
        const co2 = (await hrm(the, 'timphieu', b.tim)).co, sai = b.tim.ma.filter((m) => co2[m] !== 1);
        if (sai.length) throw Error(`Đã bấm Thêm nhưng HRM có ${sai.map((m) => `${m}: ${co2[m] || 0} phiếu`).join(', ')} — anh xem trang phiếu HRM.`);
      }
      for (const id of b.ids) await ket(id, true);
      return b.ids.length;
    }
    if (b.lenh === 'xoaphieu') {
      await hrm(the, 'xoaphieu', b.args);
      await moHrm(the, b.url);
      const co = (await hrm(the, 'timphieu', b.tim)).co;
      if (co[b.args.maSo]) throw Error(`Vẫn còn ${co[b.args.maSo]} phiếu ${b.args.maSo} trên HRM sau khi xoá.`);
      await ket(b.ids[0], true);
      return 1;
    }
    throw Error('Bước máy không hỗ trợ: ' + b.lenh);
  } catch (e) {
    const loi = e.message || String(e);
    for (const id of b.ids) await ket(id, false, loi, e.hang ?? null).catch(() => {});
    throw e;
  }
}
// Lượt máy sửa HRM: web cho việc (của ngày đã chốt) → bấm trên HRM từng bước → Tính lại lương + lấy file các tháng của lượt
// (web đánh dấu việc đã thấy trên HRM rồi so lại các ngày đã chốt). Không có việc mà anh bấm Kiểm tra → chỉ lấy lại file (0.5.0).
// Không có thẻ Milano mở sẵn mà lần trước không có việc: 1 giờ mới hỏi lại (đỡ mở thẻ mỗi 15 phút).
async function luotMay(tuBam = false) {
  if (dangChay) return false;
  const s0 = await doc();
  if (!tuBam && s0.mayRongAt && Date.now() - s0.mayRongAt < MOT_GIO && !(await timMilano())) return false;
  dangChay = true;
  const s = s0, the = {};
  if (!s.mayId) s.mayId = crypto.randomUUID();   // mã máy (một lần mỗi máy): chỉ một máy giữ lượt sửa HRM
  the.may = s.mayId;
  the.buCa = s.buCa === true;
  s.runMay = { status: 'running', started: Date.now(), message: 'Đang hỏi web việc máy sửa HRM…' };
  await ghi(s);
  const baoTien = (m) => { s.runMay.message = m; doc().then((x) => chrome.storage.local.set({ state: { ...x, runMay: s.runMay } })); };
  let loi = null, xong = 0, tong = 0, V = null, ketQua = '', rong = false;
  try {
    await moMilano(the, MILANO + '#/quan-ly/chot-thang/luong-ngay');
    V = await web(the, 'viecMay', { soLai: false, may: the.may, go: true, ca: true });
    const buoc = buocMay(V), bao = (V?.bao || []).join(' ');
    // 0.5.0 (Chốt lương theo ngày, 19/12): không có việc sửa mà anh đã bấm Kiểm tra ở ngày đã chốt → lấy lại file các tháng đó (web so lại, ghi lịch sử, báo đỏ)
    if (!buoc.length && (V?.layLai || []).length) {
      for (const m of V.layLai) await motThang(m, true, the, baoTien, null);
      ketQua = 'Đã lấy lại số liệu HRM để Kiểm tra.';
      return true;
    }
    if (!buoc.length) { rong = true; ketQua = bao || 'Không có việc.'; return true; }
    tong = buoc.reduce((a, b) => a + b.ids.length, 0);
    the.maPhieu = [...new Set(buoc.filter((b) => b.lenh === 'phieu' && !b.loi).flatMap((b) => b.ma))];
    if (buoc.some((b) => !b.loi)) {   // trước mọi bước sửa: HRM chưa gửi phiếu lương các tháng của lượt (rà soát I1) — chỉ đọc
      await moHrm(the, HRM);
      for (const m of V.thang || []) {
        baoTien(`Tháng ${ml(m)}: đang kiểm HRM chưa gửi phiếu lương…`);
        const k = await hrm(the, 'kiemgui', { nhan: kyThang(m).nhan });
        if (!k.duoc) throw Error(`Tháng ${ml(m)}: ${k.vi}`);
      }
    }
    for (const b of buoc) {
      baoTien(`Việc ${xong + 1}/${tong}: ${b.vi}…`);
      xong += await motBuoc(b, the);
    }
    for (const m of V.thang || []) await motThang(m, true, the, baoTien, V.tu);
    await web(the, 'viecMay', { soLai: true, may: the.may, go: true, ca: true }).catch(() => {});
    ketQua = `Máy đã sửa ${xong}/${tong} việc tuần ${V.tu.slice(8)}/${V.tu.slice(5, 7)} trên HRM.${the.boQua ? ` ${the.boQua} việc anh huỷ giữa lượt — máy bỏ qua.` : ''}${bao ? ' ' + bao : ''}`;
  } catch (e) {
    loi = e.message || String(e);
    if (the.app != null) await web(the, 'nkMay', { loai: 'loi', tu: V?.tu ?? null, ghi: loi }).catch(() => {});
  } finally {
    await dongThe(the);
    const x = await doc();   // giữ thay đổi anh bấm ở cửa sổ tiện ích trong lúc lượt chạy
    x.runMay = { ...s.runMay, status: loi ? 'error' : 'success', finished: Date.now(), message: loi ? `Máy sửa HRM dừng (${xong}/${tong} việc xong): ${loi}` : ketQua };
    x.mayLoiAt = loi ? Date.now() : null;
    x.mayRongAt = rong && !the.appSan ? Date.now() : null;
    await ghi(x);
    dangChay = false;
  }
  return true;
}

// Bản trên đĩa (~/Milano_tien_ich/hrm_chrome, cài dạng "unpacked") khác bản đang chạy → tự tải lại, anh không phải bấm.
async function tuTaiLai() {
  if (dangChay) return;
  try {
    const dia = (await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json()).version;
    if (canTaiLai(dia, chrome.runtime.getManifest().version)) chrome.runtime.reload();
  } catch (_) { /* không đọc được thì lần sau thử lại */ }
}
async function dongHo() {
  await tuTaiLai();
  const s = await doc();
  if (dangChay) return;
  if (denGio(s)) {
    const c = vnClock();
    s.autoDay = c.day; s.autoAt = Date.now();
    await ghi(s);
    await luot(thangTuDong(c.day), true);
    return;
  }
  if (denLuotMay(s)) await luotMay();
}
// Dọn file tải tay từ HRM / IVT / Fabi quá 1 ngày (mỗi lần đồng hồ 15 phút gọi; luật ở fileCanDon).
async function donFile(now = Date.now()) {
  try {
    const ds = await chrome.downloads.search({ state: 'complete', exists: true, startedBefore: new Date(now - DON_SAU_MS).toISOString(), limit: 0 });
    let n = 0;
    for (const d of ds) {
      if (!fileCanDon(d, now)) continue;
      try { await chrome.downloads.removeFile(d.id); n += 1; } catch (_) { /* file đã bị dời / xoá tay */ }
    }
    if (n) { const x = (await chrome.storage.local.get('donFile')).donFile || {}; await chrome.storage.local.set({ donFile: { luc: now, n, tong: (x.tong || 0) + n } }); }
    return n;
  } catch (_) { return 0; }
}
const ngat = (r, vi) => (r?.status === 'running' ? { ...r, status: 'error', message: vi } : r);
chrome.runtime.onInstalled.addListener(async () => {
  await chrome.alarms.create('hrm-clock', { periodInMinutes: 15 });
  const s = await doc(); s.run = ngat(s.run, 'Lượt trước bị ngắt (tiện ích tải lại).'); s.runMay = ngat(s.runMay, 'Lượt trước bị ngắt (tiện ích tải lại).'); await ghi(s);
});
chrome.runtime.onStartup.addListener(async () => {
  if (!await chrome.alarms.get('hrm-clock')) await chrome.alarms.create('hrm-clock', { periodInMinutes: 15 });
  const s = await doc(); s.run = ngat(s.run, 'Lượt trước bị ngắt (Chrome tắt).'); s.runMay = ngat(s.runMay, 'Lượt trước bị ngắt (Chrome tắt).'); await ghi(s);
});
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'hrm-clock') { donFile(); dongHo(); } });

// Cửa sổ tiện ích
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return false;
  (async () => {
    if (m?.type === 'run') luot([vnClock().day.slice(0, 7)], false);
    if (m?.type === 'runMay') luotMay(true);
    if (m?.type === 'enable' || m?.type === 'may' || m?.type === 'buCa') { const s = await doc(); s[m.type === 'enable' ? 'enabled' : m.type] = !!m.value; await ghi(s); }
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

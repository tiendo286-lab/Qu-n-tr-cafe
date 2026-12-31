// Chốt lương theo ngày (anh Tiến chốt 18/12/2026; phần việc 11, 19/12) — thẻ Cuối tháng: bước 7 "Kiểm tra lần cuối" + dải bước 6 – 9. Hàm thuần, chạy trên trình duyệt.
// KHÔNG tính lại luật (vùng khoá 2): chỉ đọc dòng của bangLuongNgay, cách xử lý + số đích từng dòng của các ngày đã chốt (xuLy / nhomNgay ở bln_ngay_tinh.js),
// khoản ngoài ca (app_bc_hrm_khoan), dấu tích, sổ máy (app_hrm_so_thang) và trạng thái khoản trên HRM (phieuTrangThai).
// Bước 7 (anh 18/12: "chỉ cần giờ chấm công phiếu cộng phiếu trừ phiếu phạt" — không so lương từng đồng): từng quán so 4 thứ, cả hai bên chỉ tính
// các ngày ĐÃ CHỐT (R3) cộng khoản ngoài ca của cả tháng:
//   · Giờ        : web = Σ giờ đích (số đã chốt: tự theo HRM → giờ HRM; bù vào web / máy bù giờ / anh tự sửa → giờ web) · HRM = Σ giờ quy đổi.
//   · Phiếu cộng : HRM = phiếu cộng trên HRM (x2, tiền ăn thông ca khác cơ sở, phiếu anh lập…) · web = HRM + phần đích còn chờ (máy lập, anh tự làm / tự xoá).
//   · Phiếu trừ  : như phiếu cộng (trừ lương nghỉ nhờ quản lý tìm, trừ âm tiền…).
//   · Phiếu phạt : HRM = HRM tự phạt (ca có lịch không chấm công) + phạt Thiếu check in / check out · web = HRM + phần đích còn chờ (máy thêm / gỡ lịch, anh tự sửa).
//   · Khoản ngoài ca (mọi khoản của tháng, ngày nào cũng tính — R1): web = khoản cộng / trừ · HRM = khoản đã có phiếu trên HRM. Phiếu HRM khớp khoản không đếm lại ở phần ngày.
//   Không so: lương theo giờ, đi muộn / về sớm, phụ cấp ca, tiền ăn thông ca cùng cơ sở (HRM tự tính), trả ngoài, Lela Box (chỉ hiện giờ HRM).
// Một ô "khớp" = hai bên bằng nhau (giờ tới 0,01 giờ, phiếu theo tổng tiền) và không còn việc chờ ở ô đó; số phiếu để xem (phiếu HRM gộp nhiều khoản web vẫn khớp).
import { maGon } from './bang_cong_hrm_tinh.js?v=2026.12.30.4';
import { KHOAN_HRM, nhomNgay, soHrm } from './bln_ngay_tinh.js?v=2026.12.30.4';

const CS4 = ['LHP', 'ĐK', 'HS', 'LL'];
const O = ['gio', 'cong', 'tru', 'phat'], TEN = { gio: 'Giờ', cong: 'Phiếu cộng', tru: 'Phiếu trừ', phat: 'Phiếu phạt' };
const MAY = ['cho', 'da_lam', 'cho_xoa'], LOI = ['loi', 'loi_xoa'];             // việc máy chưa xong: đang làm / lỗi
const PHAT = ['phat2', 'phat_lech', 'phat_khac', 'phat_tu'];
const GIO_TS = ['gio', 'khac_cs', 'khac_ca', 'thieu_ra', 'them', 'khongca', 'ma', 'nghi_cong', 'tm_cong'];   // "anh tự sửa" làm giờ đích khác giờ HRM
const num = (x) => Number(x) || 0;
const vnd = (n) => Math.round(num(n)).toLocaleString('vi-VN');
const h2 = (n) => num(n).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const r2 = (x) => Math.round(num(x) * 100) / 100;
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const nguoi = (r) => (Number(r.e) > 0 ? `e${Number(r.e)}` : `m${maGon(r.code)}`);
const demP = (ds) => ({ n: ds.length, tien: ds.reduce((a, p) => a + num(p.tien), 0) });

// việc trong sổ máy của khoá k ở ngày d (bỏ việc đã huỷ): ưu tiên việc còn đang làm / lỗi, không thì việc mới nhất
const soCua = (so, k, d) => {
  const ds = (so || []).filter((s) => String(s.k) === String(k) && (d == null || String(s.ngay ?? s.d ?? '') === String(d)) && s.trang !== 'huy');
  return ds.find((s) => MAY.includes(s.trang) || LOI.includes(s.trang)) || ds.sort((a, b) => num(b.id) - num(a.id))[0] || null;
};
// việc máy còn chờ ở ngày đã chốt: trong sổ đang làm → 'may' · lỗi → 'loi' · không có trong sổ / đã thấy trên HRM mà HRM lại thiếu → 'doi' (HRM đổi sau chốt)
const loaiMay = (s) => (!s ? 'doi' : MAY.includes(s.trang) ? 'may' : LOI.includes(s.trang) ? 'loi' : 'doi');

// ---- các phần đích còn chờ của một dòng (để đếm số phiếu bên web và ghi cột Vì sao). Theo đúng các nhánh đổi số đích của xuLy.
//      [{ o: 'gio'|'cong'|'tru'|'phat', n: số phiếu thêm (+) / bớt (−), loai: 'may'|'loi'|'doi'|'anh', viec, d, rk }]
function choCua(r, x, d, jobs, so, rk) {
  const ev = [], them = (o, n, loai, viec = '') => ev.push({ o, n, loai, viec, d, rk });
  for (const t of x.tich || []) { if (!t.bat) continue;
    for (const k of t.ks) { const v = jobs.get(String(k)) || { k }, l = loaiMay(soCua(so, k, d));
      if (v.loai === 'gio' || v.nguon === 'quen' || /^gio:/.test(k)) them('gio', 0, l, v.gio?.ben === 'vao' ? 'bu_vao' : 'bu_ra');
      else if (/^g[oq]:/.test(k)) them('phat', -1, l, 'go');
      else if (v.loai === 'lich' || v.nguon === 'phat' || /^lich:/.test(k)) them('phat', 1, l, 'lich');
      else if (v.loai === 'tru' || /^tru:/.test(k)) them('tru', 1, l, 'lap');
      else them('cong', 1, l, 'lap'); } }
  let boTu = false; const tuN = num(r.hrm?.tu) > 0 ? -1 : 0;
  const bo1 = (loai, viec = '') => { if (boTu) return; boTu = true; if (tuN || loai !== 'anh') them('phat', tuN, loai, viec); };   // bỏ phần HRM tự phạt (một lần mỗi dòng)
  const cot = (it) => (it?.cot === 'tru' ? 'tru' : it?.cot === 'phat' ? 'phat' : 'cong');
  for (const c of x.cho || []) { if (!c.xong) continue; const cc = c.xong.cach;
    if (cc === 'go_lich') { const g = (x.goi || [])[0]; bo1(loaiMay(g ? soCua(so, g.k, d) : null), 'go'); continue; }   // Máy gỡ lịch (web không ghi người đó cả ngày)
    if (cc !== 'tu_sua') continue;
    if (GIO_TS.includes(c.loai)) them('gio', 0, 'anh');
    else if (c.loai === 'thieu_cc') { them('gio', 0, 'anh'); bo1('anh'); }
    else if (c.loai === 'phat_lech') { bo1('anh'); const nw = (r.items || []).filter((i) => i.cot === 'phat').length; if (nw) them('phat', nw, 'anh'); }
    else if (PHAT.includes(c.loai)) bo1('anh');
    else if (c.loai === 'phieu_hrm') them(c.p?.tru ? 'tru' : 'cong', -1, 'anh');
    else if (c.loai === 'bo') {
      for (const b of c.boDs || []) { if (b.nguon === 'quen') { them('gio', 0, 'anh'); continue; }
        const it = (r.items || []).find((i) => i.k === String(b.k ?? '').replace(/^lich:/, 'phat:')); if (it) them(cot(it), 1, 'anh'); }
      for (const s of c.sot || []) if (s.it) them(cot(s.it), 1, 'anh'); } }
  return ev;
}

const moiQuan = (cs) => ({ cs, nguoi: new Set(), w: { gio: 0, cong: { n: 0, tien: 0 }, tru: { n: 0, tien: 0 }, phat: { n: 0, tien: 0 } },
  h: { gio: 0, cong: { n: 0, tien: 0 }, tru: { n: 0, tien: 0 }, phat: { n: 0, tien: 0 } }, ev: [], kh: [], chua: new Set(), doi: new Set() });

// một dòng của ngày đã chốt vào quán A
function congDong(A, r, x, d, jobs, so, rk) {
  if (['lam', 'hrm'].includes(r.kieu)) A.nguoi.add(nguoi(r));
  const H = soHrm(r);
  if (A.cs === 'LLB') { A.h.gio += H.gio; return; }
  const h = r.hrm, ph = (h?.phieuDs || []).filter((p) => !KHOAN_HRM.test(p.khop || ''));   // phiếu HRM khớp khoản ngoài ca: tính ở phần khoản
  const tu = num(h?.tu), qi = num(h?.qi), qo = num(h?.qo);
  const hv = { cong: demP(ph.filter((p) => !p.tru)), tru: demP(ph.filter((p) => p.tru)), phat: { n: (tu > 0) + (qi > 0) + (qo > 0), tien: tu + qi + qo } };
  const dl = { gio: num(x.dich.gio) - H.gio, cong: num(x.dich.cong) - H.cong + num(x.dich.tc) - H.tc, tru: num(x.dich.tru) - H.tru, phat: num(x.dich.phat) - H.phat };
  const ev = choCua(r, x, d, jobs, so, rk);
  for (const o of O) if ((o === 'gio' ? Math.abs(dl.gio) >= 0.005 : Math.round(dl[o]) !== 0) && !ev.some((e) => e.o === o)) ev.push({ o, n: 0, loai: 'khac', viec: '', d, rk });   // không bỏ sót chênh
  const dn = (o) => ev.filter((e) => e.o === o).reduce((a, e) => a + e.n, 0);
  A.h.gio += H.gio; A.w.gio += num(x.dich.gio);
  for (const o of ['cong', 'tru', 'phat']) { A.h[o].n += hv[o].n; A.h[o].tien += hv[o].tien; A.w[o].n += hv[o].n + dn(o); A.w[o].tien += hv[o].tien + dl[o]; }
  A.ev.push(...ev);
}

// chữ cột Vì sao của các phần còn chờ ở ngày (gom theo ô · ngày · loại)
const CHU = {
  bu_ra: (n, l) => `máy ${l === 'loi' ? 'lỗi khi bù' : 'đang bù'} giờ ra ${n} ca (Thiếu check out)`,
  bu_vao: (n, l) => `máy ${l === 'loi' ? 'lỗi khi bù' : 'đang bù'} giờ vào ${n} ca (Thiếu check in)`,
  lap: (n, l) => `máy ${l === 'loi' ? 'lỗi khi lập' : 'đang lập'} ${n} phiếu`,
  lich: (n, l) => `máy ${l === 'loi' ? 'lỗi khi thêm' : 'đang thêm'} lịch ${n} ca (bỏ ca)`,
  go: (n, l) => `máy ${l === 'loi' ? 'lỗi khi gỡ' : 'đang gỡ'} lịch ${n} ca`,
};
function viNgay(A) {
  const g = new Map();
  for (const e of A.ev) { if (e.loai === 'doi') { A.doi.add(e.d); continue; }
    const k = `${O.indexOf(e.o)}|${e.d}|${e.loai}|${e.viec}`, x = g.get(k) || g.set(k, { ...e, rows: new Set(), dem: 0 }).get(k); x.rows.add(e.rk); x.dem += 1; }
  return [...g.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, e]) => {
    const theoCa = e.o === 'gio' || ['lich', 'go'].includes(e.viec) || (e.o === 'phat' && e.loai === 'anh'), n = theoCa ? e.rows.size : e.dem, mo = ` · Mở ngày ${dm(e.d)}`;
    if (e.loai === 'anh') return { o: e.o, chu: `${TEN[e.o]}: ${dm(e.d)} còn ${n} ${e.o === 'gio' ? 'ca' : e.o === 'phat' ? 'chỗ' : 'phiếu'} chờ anh tự sửa trên HRM${mo}` };
    if (e.loai === 'khac') return { o: e.o, chu: `${TEN[e.o]}: ${dm(e.d)} còn chênh — xem lại ngày${mo}` };
    return { o: e.o, chu: `${TEN[e.o]}: ${dm(e.d)} ${(CHU[e.viec] || CHU.lap)(n, e.loai)}${mo}` }; });
}
// chữ một khoản chưa có trên HRM (cột Vì sao + bước 6)
const viKhoan = (k) => { const t = `${k.cong ? 'Phiếu cộng' : 'Phiếu trừ'}: ${k.nd}`;
  return k.trang === 'may' ? `${t} chưa có trên HRM — máy sẽ lập (bước 6)` : k.trang === 'loi' ? `${t} — máy lỗi khi lập, bấm Thử lại (bước 6)`
    : k.trang === 'lap' ? `${t} — máy đã lập${k.luc ? ` ${dm(k.luc)}` : ''}, chờ file HRM mới (bước 6)`
    : k.trang === 'mat' ? `${t} không còn trên HRM (bước 6)` : k.trang === 'thieu' ? `${t} — ${k.vi || 'chưa lập được'} (bước 6)`
      : k.trang === 'chua' ? `${t} chưa có trên HRM (bước 6)` : `${t} chưa tích đẩy lên HRM (bước 6)`; };

// ---- bước 7. ctx = (d) → ngữ cảnh ngày như trang (duyet, boTich, V = việc máy của ngày, dem, can, thuKhac); tt = mục ngày của tháng (app_bln_thang.ngay)
//      Trả { quan: [{ cs, nguoi, gio, cong, tru, phat, vi, ok, xem? }], cong: dòng Cộng (không Lela Box), khopHet, kh: trạng thái từng khoản (bước 6) }
//      ô giờ = { web, hrm, khop } · ô phiếu = { web: { n, tien }, hrm: { n, tien }, khop } · Lela Box: chỉ gio.hrm, các ô khác null.
// fileAt (rà soát 31/12 lần 7) = giờ lấy của file HRM trang đang so (meta.at): việc khoản máy đã thấy trên HRM (da_thay) mà file này cũ hơn lúc máy thấy → 'lap'
//   (máy đã lập, chờ file mới) — không báo "Không còn trên HRM" (trước: lượt máy 15 phút lưu file mới, trang còn file cũ → báo động giả, bước 6 đếm "chưa lên HRM")
export function buoc7({ B = null, ctx = null, ngayChot = new Set(), tt = [], khoan = [], xong = new Set(), so = [], P = null, T = null, fileAt = '' } = {}) {
  const chot = ngayChot instanceof Set ? ngayChot : new Set(ngayChot || []), tich = xong instanceof Set ? xong : new Set(xong || []);
  const cx = typeof ctx === 'function' ? ctx : () => ctx || {};
  const Q = new Map(), quan = (cs) => Q.get(cs) || Q.set(cs, moiQuan(cs)).get(cs), csNgay = new Map();
  CS4.forEach(quan);
  let rk = 0;
  for (const d of Object.keys(B?.ngay || {}).sort()) {
    const rows = B.ngay[d]?.rows || [];
    if (!chot.has(d)) { for (const r of rows) if (r.cs && r.cs !== 'LLB' && ['lam', 'hrm', 'nghi'].includes(r.kieu)) quan(r.cs).chua.add(d); continue; }
    const c = { d, ...cx(d) }, jobs = new Map(((c.V || c).viec || []).map((v) => [String(v.k), v])), co = new Set();
    for (const b of nhomNgay(rows, c)) for (const k of b.cs) k.rows.forEach((r, i) => { const cs = r.cs || k.cs; if (cs !== 'LLB') co.add(cs); congDong(quan(cs), r, k.xl[i], d, jobs, so, (rk += 1)); });
    csNgay.set(d, co);
  }
  // ngày HRM đổi sau chốt (máy chủ ghi khi Kiểm tra): quán có dòng đổi (dong_ls), không biết thì mọi quán có ca ngày đó
  for (const m of tt || []) { if (!m?.chot || m.trang !== 'doi' || !chot.has(m.d)) continue;
    const ds = [...new Set((m.dong_ls || []).map((x) => String(x).split('|')[2]).filter((c) => c && c !== 'LLB'))];
    for (const cs of ds.length ? ds : [...(csNgay.get(m.d) || [])]) quan(cs).doi.add(m.d); }
  // khoản ngoài ca: mọi khoản của tháng; người trả ngoài không so; Lela Box không so (vẫn có trạng thái cho bước 6)
  const ten = new Map(), tmE = new Set((P?.tm || []).map((p) => Number(p.employee_id)));
  for (const p of [...(P?.hrm || []), ...(P?.tm || [])]) ten.set(Number(p.employee_id), p);
  const kh = [];
  for (const k of khoan || []) {
    const p = ten.get(Number(k.e)), s = T?.get?.(`kt:${k.id}`) || null, job = soCua(so, `kh:${k.id}`, null);
    // 'lap' = máy đã lập trên HRM (đã làm), file HRM đang lưu chưa thấy — bước 6 coi là đã lên HRM, bước 7 chờ file mới (phần việc 12)
    const trang = tmE.has(Number(k.e)) ? 'tm' : s?.trang === 'co' ? 'co' : s?.trang === 'thieu' ? 'thieu' : job?.trang === 'da_lam' ? 'lap' : job && MAY.includes(job.trang) ? 'may'
      : job && LOI.includes(job.trang) ? 'loi' : job?.trang === 'da_thay' ? (fileAt && job.thay_luc && String(fileAt) < String(job.thay_luc) ? 'lap' : 'mat')
      : tich.has(`dkt:${k.id}`) ? 'chua' : 'chua_tich';
    const o = { id: k.id, e: Number(k.e), d: k.d, cs: k.cs, cong: !!k.cong, tien: num(k.tien), nd: `${k.ly_do || ''}${p ? ` (${p.code} – ${p.name})` : ''}`.trim(), trang, vi: s?.vi || '',
      viec: job?.trang || null, luc: job?.lam_luc || null, loi: job?.loi || null };
    kh.push(o);
    if (trang === 'tm' || k.cs === 'LLB') continue;
    const A = quan(k.cs), c = o.cong ? 'cong' : 'tru';
    A.w[c].n += 1; A.w[c].tien += o.tien;
    if (trang === 'co') { A.h[c].n += 1; A.h[c].tien += num(s?.tien ?? o.tien); } else A.kh.push(o);
  }
  // từng quán: 4 quán chính trước, quán lạ, Lela Box cuối
  const thu = (cs) => (cs === 'LLB' ? 99 : CS4.includes(cs) ? CS4.indexOf(cs) : 50);
  const out = [];
  for (const A of [...Q.values()].sort((a, b) => thu(a.cs) - thu(b.cs) || a.cs.localeCompare(b.cs))) {
    if (A.cs === 'LLB') { out.push({ cs: 'LLB', xem: true, nguoi: A.nguoi.size, gio: { web: null, hrm: r2(A.h.gio), khop: null }, cong: null, tru: null, phat: null, vi: [], ok: null }); continue; }
    const vd = viNgay(A), cho = (o) => vd.some((x) => x.o === o) || A.ev.some((e) => e.o === o) || A.kh.some((k) => (k.cong ? 'cong' : 'tru') === o);
    const oP = (o) => ({ web: { n: A.w[o].n, tien: Math.round(A.w[o].tien) }, hrm: { n: A.h[o].n, tien: Math.round(A.h[o].tien) }, khop: Math.round(A.w[o].tien) === Math.round(A.h[o].tien) && !cho(o) });
    const gio = { web: r2(A.w.gio), hrm: r2(A.h.gio), khop: Math.round(A.w.gio * 100) === Math.round(A.h.gio * 100) && !cho('gio') };
    const vi = [...(A.chua.size ? [`Còn ${A.chua.size} ngày chưa chốt`] : []), ...[...A.doi].sort().map((d) => `Ngày ${dm(d)} HRM đổi sau chốt`)];
    for (const o of O) vi.push(...vd.filter((x) => x.o === o).map((x) => x.chu), ...A.kh.filter((k) => o === (k.cong ? 'cong' : 'tru')).map(viKhoan));
    const q = { cs: A.cs, nguoi: A.nguoi.size, gio, cong: oP('cong'), tru: oP('tru'), phat: oP('phat'), vi };
    q.ok = gio.khop && q.cong.khop && q.tru.khop && q.phat.khop && !A.chua.size && !A.doi.size;
    out.push(q);
  }
  const chinh = out.filter((x) => !x.xem), tong = (f) => chinh.reduce((a, x) => a + f(x), 0), ng = new Set();
  for (const A of Q.values()) if (A.cs !== 'LLB') A.nguoi.forEach((x) => ng.add(x));
  const oC = (o) => ({ web: { n: tong((x) => x[o].web.n), tien: tong((x) => x[o].web.tien) }, hrm: { n: tong((x) => x[o].hrm.n), tien: tong((x) => x[o].hrm.tien) }, khop: chinh.every((x) => x[o].khop) });
  const cong = { nguoi: ng.size, gio: { web: r2(tong((x) => x.gio.web)), hrm: r2(tong((x) => x.gio.hrm)), khop: chinh.every((x) => x.gio.khop) }, cong: oC('cong'), tru: oC('tru'), phat: oC('phat'), ok: chinh.every((x) => x.ok) };
  return { quan: out, cong, khopHet: !!B && chinh.length > 0 && cong.ok, kh };
}

// ---- chữ một ô bước 7: khớp → ['✓ 1.115,5'] / ['✓ 6 phiếu · 850.000'] / ['—'] (không có phiếu) · lệch → ['web …', 'HRM …'] (hai dòng đỏ)
export function oChu(o, loai) {
  if (!o) return ['—'];
  const f = loai === 'gio' ? (v) => h2(v) : (v) => (num(v?.n) || num(v?.tien) ? `${num(v.n)} phiếu · ${vnd(v.tien)}` : '—');
  if (o.web == null) return [`HRM ${f(o.hrm)}`];   // Lela Box: chỉ xem giờ HRM
  if (o.khop) return [loai === 'gio' ? `✓ ${h2(o.hrm)}` : num(o.hrm?.n) || num(o.hrm?.tien) ? `✓ ${f(o.hrm)}` : '—'];
  return [`web ${f(o.web)}`, `HRM ${f(o.hrm)}`];
}

// ---- dải bước 6 – 9 + dòng "Hằng ngày" + số việc còn lại của thẻ Cuối tháng
//      tt = mục ngày của tháng · b7 = buoc7(...) · so = sổ máy của tháng · thangChot = đã Chốt tháng · homNay: chỉ đếm ngày đã qua là "chưa chốt"
//      mau: tim = còn việc của máy / khoản chưa lên HRM · cam = còn chênh · xam = chưa tới · xanh = xong
//      loi (rà soát lần 6) = Map ngày → số việc lỗi anh phải làm (trangNgay().n.loi của trang — đếm theo sổ, bỏ việc lỗi dòng nay không cần); thiếu ngày → số máy chủ
//      ngayCon (rà soát lần 7) = số ngày đã chốt còn chưa xong (máy đang sửa / còn dòng chưa khớp HRM / máy lỗi / HRM đổi sau chốt) — hộp Chốt tháng liệt kê dòng Hằng ngày
//      cả khi mọi ngày đã chốt (dấu ✓ chỉ là "đã chốt hết")
export function buocCuoi({ tt = [], b7 = null, khoan = [], so = [], thangChot = false, homNay = '', loi = null } = {}) {
  // rà soát 31/12 lần 5: ngày đã chốt còn việc máy LỖI (máy không tự làm lại; máy chủ vẫn ghi "khớp" khi không còn việc chờ) → không đếm "ngày khớp",
  //   ghi riêng "máy lỗi dd/mm"; "máy đang sửa" chỉ còn ngày có việc chờ (không gồm việc lỗi). Lần 6: chỉ việc lỗi anh phải làm (loi) — việc lỗi không phải làm gì
  //   không giữ ngày ở "máy lỗi" mãi; số việc chờ vẫn trừ MỌI việc lỗi (máy chủ đếm)
  const tat = (m) => num(m.may?.loi), loiN = (m) => (loi instanceof Map && loi.has(m.d) ? Math.min(tat(m), num(loi.get(m.d))) : tat(m));
  const choN = (m) => num(m.may?.tong) - num(m.may?.xong) - tat(m) > 0;   // còn việc máy chờ (cho / cho_xoa — số máy chủ; việc đã làm chờ file tính là xong)
  const T0 = (tt || []).filter(Boolean), x = T0.filter((m) => m.chot).length, y = T0.length, z = T0.filter((m) => m.chot && m.trang === 'khop' && !loiN(m)).length;
  const doi = T0.filter((m) => m.chot && m.trang === 'doi').map((m) => m.d), loiD = T0.filter((m) => m.chot && m.trang !== 'doi' && loiN(m) > 0).map((m) => m.d);
  const dang = T0.filter((m) => m.chot && m.trang !== 'khop' && m.trang !== 'doi' && choN(m)).map((m) => m.d);
  // rà soát lần 7: ngày "đang sửa" mà không còn việc máy chờ, không còn việc lỗi anh phải làm (dòng chờ anh tự sửa trên HRM · việc máy đã làm chờ file HRM mới ·
  //   việc lỗi dòng nay không cần mà HRM vẫn khác số lúc chốt) → ghi riêng "còn dòng chưa khớp HRM dd/mm". Lần 6 làm mất ngày này khỏi dòng (không khớp, không
  //   máy đang sửa, không máy lỗi); trước nữa ghi "máy đang sửa" dù máy không còn việc gì
  const chuaK = T0.filter((m) => m.chot && m.trang === 'dang_sua' && !choN(m) && !loiN(m)).map((m) => m.d);
  const chua = T0.filter((m) => !m.chot && (!homNay || String(m.d) < String(homNay))).length;
  const dong = `${y && x === y ? '✓' : '•'} Hằng ngày (bước 1 – 5): ${x} / ${y} ngày đã chốt · ${z} ngày khớp${dang.length ? ` · máy đang sửa ${dang.map(dm).join(', ')}` : ''}${chuaK.length ? ` · còn dòng chưa khớp HRM ${chuaK.map(dm).join(', ')}` : ''}${loiD.length ? ` · máy lỗi ${loiD.map(dm).join(', ')}` : ''}${doi.length ? ` · HRM đổi sau chốt ${doi.map(dm).join(', ')}` : ''}`;
  const ngayCon = dang.length + chuaK.length + loiD.length + doi.length;
  const khCon = b7 ? (b7.kh || []).filter((k) => !['co', 'tm', 'lap'].includes(k.trang)).length : (khoan || []).length;   // 'lap': máy đã lập trên HRM, chờ file mới (bước 7)
  // rà soát lần 7: "máy còn N việc" chỉ đếm việc máy còn làm (chờ / đã làm chờ file / chờ hoàn lại); việc lỗi của ngày đã chốt đếm riêng theo loiN (chỉ việc anh phải
  //   làm) — trước đếm mọi dòng lỗi của sổ: việc lỗi không phải làm gì (anh đã sửa tay trên HRM…) không bao giờ đổi trạng thái nên "Cuối tháng còn N việc" không về 0.
  //   Việc lỗi của ngày chưa chốt đã nằm trong số ngày chưa chốt. Ngày còn dòng chưa khớp HRM đếm một việc (trừ ngày còn việc máy — đã đếm ở "máy còn")
  const dangLam = (s) => [...MAY, ...LOI].includes(s.trang), may = (so || []).filter((s) => s.nguon !== 'kh' && MAY.includes(s.trang)).length, mayKh = (so || []).filter((s) => s.nguon === 'kh' && dangLam(s) && s.trang !== 'da_lam').length;
  const loiPhai = T0.filter((m) => m.chot && m.trang !== 'doi').reduce((a, m) => a + loiN(m), 0);
  const coMay = new Set((so || []).filter((s) => s.nguon !== 'kh' && MAY.includes(s.trang)).map((s) => String(s.ngay ?? s.d ?? ''))), chuaKCon = chuaK.filter((d) => !coMay.has(String(d))).length;
  const lech = (b7?.quan || []).filter((q) => !q.xem && !q.ok).map((q) => q.cs), khop = !!b7?.khopHet;
  const b9 = { so: 9, mau: 'xam', chu: 'Anh tự bấm Gửi phiếu lương trên HRM — máy không bao giờ bấm.' };
  if (thangChot) return { con: 0, ngayCon: 0, dong, buoc: [{ so: 6, mau: 'xanh', chu: 'Xong' }, { so: 7, mau: 'xanh', chu: 'Xong' }, { so: 8, mau: 'xanh', chu: 'Đã Chốt tháng' }, b9] };
  const b6 = khCon || may || mayKh || loiPhai ? [khCon ? `${khCon} khoản chưa lên HRM` : '', may ? `máy còn ${may} việc` : '', loiPhai ? `${loiPhai} việc máy lỗi anh phải làm` : ''].filter(Boolean).join(' · ') || 'máy đang lập khoản' : 'Khoản ngoài ca đã lên HRM đủ';
  return { con: chua + doi.length + khCon + may + loiPhai + chuaKCon + lech.length, ngayCon, dong, buoc: [
    { so: 6, mau: khCon || may || mayKh || loiPhai ? 'tim' : 'xanh', chu: b6 },
    { so: 7, mau: khop ? 'xanh' : 'cam', chu: khop ? 'Khớp hết' : lech.length ? `Còn chênh ở ${lech.join(', ')}` : 'Chưa có số để so' },
    { so: 8, mau: 'xam', chu: khop ? 'Sẵn sàng — Chủ bấm Chốt tháng' : 'Chờ bước 7 khớp hết' }, b9] };
}

// ================= phần việc 12 — thẻ Cuối tháng (giao diện) =================
// ---- bước 6: một khoản trên bảng (k = phần tử của buoc7().kh) → ô "Đẩy lên HRM" + cột "Trên HRM"
//      { tich: ô đang tích, khoa: ô khoá, tren: đã lên HRM (ẩn Sửa, Xoá hỏi "Anh đã tự xoá phiếu trên HRM chưa?"), chu, mau: xanh | tim | xam | do, lai: có nút Thử lại, khongO?: không có ô (trả ngoài) }
//      Ô tích = có việc máy (tích là máy lập — app_bln_khoan_day). Dấu tích cũ không có việc máy: máy không lập → hiện như chưa tích.
const VIEC_SONG = ['cho', 'da_lam', 'da_thay', 'loi', 'loi_xoa', 'cho_xoa'];
export function oKhoan(k) {
  const o = (tich, khoa, tren, chu, mau, lai = false) => ({ tich, khoa, tren, chu, mau, lai }), luc = k?.luc ? ` ${dm(k.luc)}` : '';
  switch (k?.trang) {
    case 'tm': return { ...o(false, true, false, 'trả ngoài — không lên HRM', 'xam'), khongO: true };
    case 'co': case 'lap': return o(true, true, true, `✓ đã có trên HRM${k.luc ? ` · máy lập${luc}` : ''}`, 'xanh');
    case 'may': return o(true, false, false, 'máy sẽ lập ở lượt kế tiếp', 'tim');
    case 'loi': return o(true, false, false, `Máy lỗi khi lập: ${k.loi || 'không rõ'}`, 'do', true);
    case 'mat': return o(true, true, true, `Không còn trên HRM — máy đã lập${luc}, file HRM mới không thấy; anh xem lại trên HRM`, 'do');
    case 'thieu': { const xong = ['da_lam', 'da_thay'].includes(k.viec);
      return o(VIEC_SONG.includes(k.viec), xong, xong, k.vi || 'web chưa tính được số tiền', 'do', LOI.includes(k.viec)); }
    default: return o(false, false, false, 'chưa tích — chỉ nằm trên web', 'xam');
  }
}
// ---- file dự phòng (R10, mở rộng cho việc theo ngày — phần việc 12): bỏ mọi phiếu máy đang lập / đã lập / lỗi / đang hoàn lại (việc sổ còn sống).
//      Việc đã huỷ / đã hoàn lại: máy không làm nữa → phiếu vào file như cũ (anh tích ở Phiếu sẽ tải). Trả Set khoá phiếu web (P.hrm[].items[].k).
const PHIEU_CUA = { x2: 'x2', tru: 'tru', bu: 'tru', lich: 'phat', tc: 'tc', kh: 'kt' };
export const boFile = (so) => new Set((so || []).filter((s) => VIEC_SONG.includes(s.trang)).map((s) => { const [l, ...id] = String(s.k).split(':'); return PHIEU_CUA[l] && id.length ? `${PHIEU_CUA[l]}:${id.join(':')}` : null; }).filter(Boolean));
// ---- chip trên bảng khoản: "N khoản · cộng … · trừ …"
export const chipKhoan = (ds) => { const a = (ds || []).reduce((x, k) => { x[k.cong ? 'c' : 't'] += num(k.tien); return x; }, { c: 0, t: 0 }); return `${(ds || []).length} khoản · cộng ${vnd(a.c)} · trừ ${vnd(a.t)}`; };
// ---- khung thêm khoản: quán người e chấm công HRM nhiều nhất trong tháng (null = không có ca nào có giờ HRM) · ngày cuối tháng · mã HRM cho việc máy
export function csNhieu(B, e) {
  const dem = new Map();
  for (const n of Object.values(B?.ngay || {})) for (const r of n.rows || []) {
    const h = r.hrm; if (Number(r.e) !== Number(e) || !['lam', 'hrm'].includes(r.kieu) || !h || !(h.vao || h.ra || num(h.gio) > 0)) continue;
    const cs = h.cs || r.cs; if (cs) dem.set(cs, (dem.get(cs) || 0) + 1); }
  const thu = (cs) => (CS4.includes(cs) ? CS4.indexOf(cs) : cs === 'LLB' ? 9 : 5);
  return [...dem.entries()].sort((a, b) => b[1] - a[1] || thu(a[0]) - thu(b[0]) || a[0].localeCompare(b[0]))[0]?.[0] || null;
}
export const ngayCuoi = (m) => { const [y, t] = String(m).split('-').map(Number); return new Date(Date.UTC(y, t, 0)).toISOString().slice(0, 10); };
export const maHrm = (code, name, L) => { const nv = L?.nv?.[maGon(code)]; return { ma: nv?.ma || String(code ?? ''), ten: nv?.ten || name || '' }; };

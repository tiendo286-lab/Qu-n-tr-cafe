// Chốt tháng › Đối soát lương HRM — việc MÁY sửa trên HRM của tuần đã Chốt tuần (đối soát HRM tuần phần 3, anh Tiến chốt 15/12/2026 23:49).
// 16/12 tối anh chốt "Gộp vào một bảng" → "Chốt, dòng con": bỏ khung riêng ở Duyệt theo buổi › Chốt tuần; mỗi việc máy là dòng xanh "└ Máy sửa HRM"
// ngay dưới người đó trong bảng Theo ngày (pages/bang_luong_ngay.js); thanh tuần trên bảng ngày: đếm việc cả tuần, tích / Tích hết / cho máy làm, tự lập, sổ.
// CHẠY THỬ: mỗi việc máy (việc mới, xoá việc không còn đúng, làm lại việc lỗi) có ô tích riêng, máy chỉ làm việc anh tích; "Tích hết" khi đã tin.
// Việc máy đã làm có lịch sử "trước → sau" (số HRM người · ngày · chi nhánh lúc anh cho làm — sổ cột truoc, tệp 314 — so với file HRM mới nhất).
// Cho máy làm / Hoàn lại / "Từ nay tự lập không cần hỏi": chỉ Chủ (máy chủ cũng chặn); Quản lý tổng chỉ xem.
// Việc máy tính bằng napTuan (hrm_may.js — nạp CHẶT, lỗi là báo; tính cả tuần, kể cả tuần vắt hai tháng); dòng người lấy từ bảng của trang.
// 17/12 (tệp 316): bù giờ quên chấm công — "Bù giờ ra 12:35", giữ phạt quên chấm, không ± tiền, KHÔNG có Hoàn lại (HRM không gỡ riêng một giờ được).
// 18/12 (tệp 317, phần 4 — anh Tiến chốt "XOÁ CA"): HRM tự phạt mà web không phạt → "Gỡ lịch Ca Sáng" (nghỉ đã duyệt) / "Gỡ mọi lịch ở LHP" (đổi quán);
//   nghỉ nhờ quản lý tìm: gỡ lịch + phiếu trừ đi chung một ô tích (banViec). Hoàn lại = máy thêm lại đúng hàng lịch đã gỡ.
import { MAX_VIEC, PHAT_HRM_CA, PHAT_QUEN_HRM, anhHrm, banViec, doiHrm, fileCu, hangCa, laGo, ngayTuan, soVoiSo } from './hrm_tuan_tinh.js?v=2026.12.18.10';
import { napTuan } from './hrm_may.js?v=2026.12.18.10';
import { rpc } from './sb.js?v=2026.12.18.10';
import { html } from './ui.js?v=2026.12.18.10';

// Dòng con nằm trong ô trải 15 cột của bảng 1060px: phần chữ dính mép trái vùng cuộn và gói trong bề ngang đang thấy (100cqw của .bln-cuon) → không phải kéo ngang.
export const MAY_CSS = `#bln .bln-cuon{container-type:inline-size}
#bln .hm{border:1px dashed #1f6feb;background:#f5f8ff;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px;min-width:0;margin:0 0 10px}
#bln .hm .tw-dong{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}
#bln .tw-tt{display:inline-block;font-size:12px;font-weight:700;padding:2px 10px;border-radius:999px;background:var(--line,#e6ded3)}
#bln .tw-tt.ok{background:#e3f6e8;color:#137333}#bln .tw-tt.cho{background:#fff4d6;color:#8a5a00}#bln .tw-tt.chua{background:#fde8e8;color:#b3261e}#bln .tw-tt.xanh{background:#e8f0fe;color:#1a56c4}
#bln .hm .do,#bln .bln-t .do{color:#b3261e}#bln .hm .grn{color:#137333}
#bln .hm-cuon{overflow-x:auto;max-width:100%}
#bln .hm-so{font-size:13px;border-collapse:collapse;width:100%}#bln .hm-so td{padding:5px 6px;border-top:1px solid var(--line,#e6ded3);vertical-align:top;overflow-wrap:anywhere}#bln .hm-so td:first-child{white-space:nowrap}
#bln .hm-tl{display:flex;gap:8px;align-items:center;font-weight:600}
#bln .hm-tichbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#bln .hm-tichbar [data-tichn]{font-weight:700}
#bln .hm-ngl{font:inherit;font-weight:700;color:#1a56c4;background:none;border:0;padding:0 2px;cursor:pointer;text-decoration:underline}#bln .hm-ngl.cur{color:#3d3029;text-decoration:none}
#bln .hm-tich{display:inline-flex;gap:5px;align-items:center;font-weight:600;color:#2a4f7a;cursor:pointer}
#bln .hm-ls{font-size:11.5px;line-height:1.4;background:#eef6ee;border-left:3px solid #6aa36f;padding:3px 6px;border-radius:4px;color:#2f4f33;margin:3px 0 0 26px}
#bln .hm-nho{font-size:11.5px;color:#7a6e64;line-height:1.35}
#bln .bln-tag.may{background:#e8f0fe;color:#1a56c4;margin-left:0}
#bln .bln-t tr.mayr td{background:#f5f8ff!important;border-bottom:1px dashed #b9cde2;padding-top:4px;padding-bottom:5px;white-space:normal;text-align:left;font-size:12.5px}
#bln .bln-t tr.mayr.l td{box-shadow:inset 3px 0 0 #d93025}#bln .bln-t tr.mayr.p td{box-shadow:inset 3px 0 0 #f0b43c}#bln .bln-t tr.mayr.c td{box-shadow:inset 3px 0 0 #6aa36f}
#bln .bln-t tr.mayr .mrw{position:sticky;left:6px;max-width:calc(100cqw - 16px)}
#bln .bln-t tr.mayr .mr{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding-left:12px}
#bln .bln-d .vm{display:block;margin:2px 4px 0;border-radius:999px;font-size:11px;font-style:normal;background:#e8f0fe;color:#1a56c4;font-weight:700}
#bln .bln-d .qg{display:block;color:#a02a1f;font-weight:700;font-size:11px}
#bln .bln-d.tc{box-shadow:inset 0 -3px 0 #6b8fd6}
#bln .vm-mau{border-radius:999px;font-size:11px;background:#e8f0fe;color:#1a56c4;font-weight:700;padding:0 6px;white-space:nowrap}#bln .qg-mau{color:#a02a1f;font-weight:700;white-space:nowrap}`;

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const ml = (m) => `${String(m).slice(5)}/${String(m).slice(0, 4)}`;
// lượt 08:30 của tiện ích tự lấy tháng đang chạy, tháng trước chỉ tới ngày 5 (thangTuDong ở cong_cu/hrm_chrome/core.mjs)
const tuLay = (m) => { const h = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), [y, t] = h.split('-').map(Number);
  return m === h.slice(0, 7) || (m === (t === 1 ? `${y - 1}-12` : `${y}-${String(t - 1).padStart(2, '0')}`) && Number(h.slice(8)) <= 5); };
const luc = (t) => (t ? `${String(t).slice(8, 10)}/${String(t).slice(5, 7)} ${String(t).slice(11, 16)}` : '');
const CA_SO = { 'Sáng': 0, 'Chiều': 1, 'Tối': 2 };
const ho = (k) => String(k ?? '').replace(/^bu:/, 'tru:').replace(/^phat:/, 'lich:');   // phiếu chênh cùng họ phiếu trừ của dòng nghỉ đó
const soD = (s) => ({ ...s, d: s.ngay });
const laLich = (v) => v.loai === 'lich' || v.nguon === 'phat';
const laGio = (v) => v.loai === 'gio' || v.nguon === 'quen';
const benGio = (v) => (v.gio?.ben === 'vao' ? 'vào' : 'ra');
const laGq = (v) => String(v?.k ?? '').startsWith('gq:');   // gỡ MỌI lịch của người đó ở quán bị phạt (đổi quán)
const tenGo = (v) => (laGq(v) ? `Gỡ mọi lịch ở ${v.cs}` : `Gỡ lịch ${hangCa(v.ca)?.ten || `ca ${v.ca || ''}`}`);
const daGoTxt = (s) => (Array.isArray(s?.go) && s.go.length ? `đã gỡ: ${s.go.map((h) => h.ca).join(', ')}` : '');   // hàng lịch máy đã gỡ (gq)
const tenViec = (v) => (laGio(v) ? (v.gio?.gio ? `Bù giờ ${benGio(v)} ${v.gio.gio}` : 'Bù giờ quên chấm') : laGo(v) ? tenGo(v) : laLich(v) ? 'Thêm lịch' : v.nguon === 'bu' ? (v.loai === 'tru' ? 'Phiếu trừ phần thiếu' : 'Phiếu cộng phần chênh')
  : v.loai === 'cong' || v.nguon === 'x2' ? 'Phiếu cộng' : 'Phiếu trừ');

// Trạng thái một dòng sổ → [lớp nhãn, chữ]. hanh = việc không còn đúng (soVoiSo): 'huy' | 'cho_xoa'. layFile = lần lấy file HRM gần nhất của tháng.
function ttSo(s, hanh, layFile) {
  const go = laGo(s), lich = s.loai === 'lich', gio = s.loai === 'gio', lam = go ? 'gỡ lịch' : lich ? 'thêm lịch' : gio ? 'bù giờ' : 'lập';
  switch (s.trang) {
    case 'cho': return hanh ? ['chua', 'Số liệu đã đổi — máy không làm việc này'] : ['cho', `Chờ máy làm · cho làm ${luc(s.dong_y_luc)}${s.dong_y_ten ? ` (${s.dong_y_ten})` : ''}`];
    case 'da_lam': if (s.co_san) return ['ok', go ? `HRM không có lịch này — máy không gỡ (${luc(s.lam_luc)})` : gio ? `HRM đã có giờ này sẵn — máy không sửa (${luc(s.lam_luc)})` : `HRM đã có lịch sẵn — máy không thêm (${luc(s.lam_luc)})`];
      if (layFile && String(s.lam_luc || '') < layFile) return ['chua', go ? `Đã gỡ lịch ${luc(s.lam_luc)} nhưng HRM vẫn còn phạt` : `Đã ${lam} ${luc(s.lam_luc)} nhưng chưa thấy trên HRM`];
      return ['ok', `✓ Đã ${lam} ${luc(s.lam_luc)} · chờ lấy file HRM để kiểm`];
    case 'da_thay': return ['ok', go ? `✓ Đã gỡ lịch ${luc(s.lam_luc)} · HRM đã bỏ phạt` : lich ? `✓ Đã thêm lịch ${luc(s.lam_luc)} · HRM đã phạt ${vnd(PHAT_HRM_CA)}đ` : `✓ Đã ${lam} ${luc(s.lam_luc)} · đã thấy trên HRM`];
    case 'loi': return ['chua', `Lỗi: ${s.loi || 'không rõ'}`];
    case 'cho_xoa': return ['cho', go ? 'Chờ máy thêm lại lịch trên HRM' : lich ? 'Chờ máy gỡ lịch trên HRM' : 'Chờ máy xoá phiếu trên HRM'];
    case 'da_hoan': return ['xanh', `Đã hoàn lại ${luc(s.xoa_luc)}${s.xoa_yc_ten ? ` (${s.xoa_yc_ten})` : ''}${go ? (s.loi ? ` — ${s.loi}` : ' · máy đã thêm lại lịch') : s.co_san ? ' · lịch có sẵn, máy không gỡ' : ''}`];
    case 'loi_xoa': return ['chua', `${go ? 'Thêm lại lịch lỗi' : 'Xoá lỗi'}: ${s.loi || 'không rõ'}`];
    case 'huy': return ['', `Đã huỷ${s.loi ? ` — ${s.loi}` : ''}`];
    default: return ['', s.trang || ''];
  }
}
// "trước → sau" của một dòng sổ: số HRM lúc anh cho làm (s.truoc) so với file HRM mới nhất của tháng (tien = napTuan().tien)
const doiTxt = (s, tien) => doiHrm(s.truoc, anhHrm(tien?.[String(s.ngay).slice(0, 7)], soD(s)))
  .map((x) => (x.k === 'gio' ? `giờ ${h2(x.a)} → ${h2(x.b)}` : `${x.t} ${vnd(x.a)} → ${vnd(x.b)}đ`)).join(' · ');

// dấu tích của từng tuần (giữ khi vẽ lại, bỏ khi đã gửi): m:<k> việc mới · x:<id> xoá / huỷ việc không còn đúng · l:<id> làm lại việc lỗi
const TICH = new Map();
export const tichCua = (tu) => TICH.get(tu) || TICH.set(tu, new Set()).get(tu);

export const laViec = (x) => !!x.s || !x.bo;   // việc máy (không tính dòng "máy bỏ qua" chưa có trong sổ)
// màu một việc: lỗi đỏ · chờ (tích / máy làm) vàng · đã làm xanh · máy bỏ qua không màu
const lopViec = (x) => (x.tich ? (x.tich.startsWith('l:') ? 'l' : 'p') : !laViec(x) ? '' : ({ chua: 'l', cho: 'p', ok: 'c', xanh: 'c' }[x.tt?.[0]] || ''));
const NHAN_TICH = (x) => (x.tich.startsWith('m:') ? 'Cho máy làm việc này' : x.tich.startsWith('l:') ? 'Cho máy làm lại'
  : x.hanh === 'huy' ? 'Huỷ việc chờ này (máy chưa làm gì trên HRM)' : laGo(x.v) ? 'Cho máy thêm lại lịch này trên HRM' : `Cho máy ${laLich(x.v) ? 'gỡ lịch' : 'xoá phiếu'} này trên HRM`);

// Số liệu một tuần đã chốt → W (mọi thứ thanh tuần + dòng con cần). S = app_hrm_so_ds · N = napTuan (null khi lỗi, loiN = lỗi).
// gỡ mọi lịch ở quán đã gỡ một phần rồi lỗi (rà soát cuối I3, tệp 317): không làm lại (quỹ phạt đã đổi) — chỉ Hoàn lại rồi máy lập việc mới
const goDo = (s) => s?.trang === 'loi' && laGq(s) && (s.go || []).length > 0;
export function tuanMay(tu, S, N, loiN = '') {
  const chu = !!S.la_chu, so = (S.so || []).map(soD);
  const { moi, xoa } = N ? soVoiSo(N.viec, so, N) : { moi: [], xoa: [] };
  const hanh = new Map(xoa.map((x) => [Number(x.id), x.hanh]));
  const lay = {}; for (const n of S.nk || []) if (n.loai === 'lay_file' && n.thang && String(n.luc) > String(lay[n.thang] || '')) lay[n.thang] = n.luc;
  // các việc: việc mới (chưa có trong sổ) · mọi dòng sổ trừ đã huỷ · việc máy bỏ qua (gắn vào dòng sổ cùng họ nếu có)
  const dong = [...moi.map((v) => ({ v, s: null, tich: `m:${v.k}` })), ...so.filter((s) => s.trang !== 'huy').map((s) => {
    const hx = hanh.get(Number(s.id)), loi = !hx && !goDo(s) && (s.trang === 'loi' || s.trang === 'loi_xoa');
    return { v: s, s, hanh: hx, tich: hx ? `x:${s.id}` : loi ? `l:${s.id}` : null, tt: ttSo(s, hx, lay[String(s.ngay).slice(0, 7)]) }; })];
  for (const b of N?.bo || []) { const x = dong.find((z) => z.s && ho(z.s.k) === ho(b.k)); if (x) x.bo = b.vi; else dong.push({ v: b, s: null, bo: b.vi, tich: null }); }
  dong.sort((a, b) => String(a.v.d).localeCompare(String(b.v.d)) || (CA_SO[a.v.ca] ?? 9) - (CA_SO[b.v.ca] ?? 9) || String(a.v.k).localeCompare(String(b.v.k), 'vi', { numeric: true }));
  // nạp số liệu tuần lỗi: không cho tích / gửi gì (máy không đoán khi thiếu số)
  const cho = N ? dong.filter((x) => x.tich) : [], khoaCho = new Set(cho.map((x) => x.tich));
  const tick = tichCua(tu); for (const k of [...tick]) if (!khoaCho.has(k)) tick.delete(k);
  const nP = moi.filter((v) => !laLich(v) && !laGio(v)).length, nL = moi.filter((v) => laLich(v) && !laGo(v)).length, nGo = moi.filter(laGo).length, nG = moi.filter(laGio).length, nX = xoa.length, nLoi = cho.filter((x) => x.tich.startsWith('l:')).length;
  const nCho = so.filter((s) => (s.trang === 'cho' && !hanh.has(Number(s.id))) || s.trang === 'cho_xoa').length;
  const nLam = so.filter((s) => s.trang === 'da_lam' || s.trang === 'da_thay').length, nHoan = so.filter((s) => s.trang === 'da_hoan').length;
  const nhan = cho.length ? ['cho', `${chu ? 'Chờ anh tích' : 'Chờ Chủ tích'} · ${[nP && `${nP} phiếu`, nL && `${nL} lịch`, nGo && `${nGo} gỡ lịch`, nG && `${nG} bù giờ`, nX && `xoá ${nX}`, nLoi && `làm lại ${nLoi}`].filter(Boolean).join(' + ')}${nCho ? ` · chờ máy làm ${nCho}` : ''}${nLam ? ` · đã làm ${nLam}` : ''}`]
    : nCho ? ['cho', `Chờ máy làm · ${nCho} việc`] : nLam || nHoan ? ['ok', `Đã làm ${nLam}${nHoan ? ` · hoàn lại ${nHoan}` : ''}`] : N ? ['', 'Không có việc'] : ['chua', 'Chưa tính được'];
  // rà soát I2: máy chỉ làm khi file HRM của tháng đã được Tính lại lương sau khi hết tuần (fileCu — như viecMay) → nói rõ để anh không chờ suông
  const thangViec = [...new Set([...moi, ...so.filter((s) => ['cho', 'loi'].includes(s.trang) && !hanh.has(Number(s.id)))].map((x) => String(x.d).slice(0, 7)))]
    .filter((m) => !(N?.daChot || []).includes(m)).sort();
  const cuF = fileCu(S.nk_thang, tu, thangViec);
  // phiếu trên HRM mà sổ đã có (máy lập) thì không gọi là "có sẵn"; phần nào bằng 0 thì không ghi
  const daSo = new Set(so.filter((s) => s.trang !== 'huy').map((s) => s.k));
  const KH = N?.khop || [], kPhat = KH.filter((x) => x.nguon === 'phat').length, kPhieu = KH.filter((x) => (x.loai === 'cong' || x.loai === 'tru') && !daSo.has(x.k)).length;
  const lichCan = (N?.viec || []).filter((v) => v.loai === 'lich' && !laGo(v)).length, goCan = (N?.viec || []).filter(laGo).length, gioCan = (N?.viec || []).filter(laGio).length;
  const boCa = [kPhat && `HRM đã tự phạt ${kPhat} ca ✓`, lichCan && `${lichCan} ca HRM chưa có lịch → máy thêm lịch`].filter(Boolean).join(' · ');
  const tomTat = [boCa && `Bỏ ca: ${boCa}`, kPhieu && `HRM đã có sẵn ${kPhieu} phiếu ✓`, goCan && `HRM tự phạt mà web không phạt: ${goCan} việc → máy gỡ lịch rồi tính lại lương, HRM tự bỏ phạt`,
    gioCan && `Quên chấm vào / ra: ${gioCan} ca → máy bù giờ theo phiếu ca web, giữ phạt quên chấm ${vnd(PHAT_QUEN_HRM)}đ`].filter(Boolean).join(' · ');
  const nhat = [...(S.so || []).map((s) => { const [lop, chu2] = ttSo(soD(s), hanh.get(Number(s.id)), lay[String(s.ngay).slice(0, 7)]);
    const viec = laGo(s) ? `${tenViec(s)} · ${s.ma} · ${dm(s.ngay)}${s.ca ? ` ${s.ca}` : ''}${laGq(s) ? '' : ` ${s.cs}`}${daGoTxt(s) ? ` (${daGoTxt(s)})` : ''}`
      : s.loai === 'lich' ? `Thêm lịch ${s.ma} vào ${hangCa(s.ca)?.ten || s.ca} ${dm(s.ngay)} ${s.cs}`
      : s.loai === 'gio' ? `${tenViec(s)} (giữ phạt quên chấm ${vnd(s.tien)}đ) · ${s.ma} · ${dm(s.ngay)} ${s.ca} ${s.cs}` : `${tenViec(s)} ${s.loai === 'cong' ? '+' : '−'}${vnd(s.tien)}đ · ${s.ma} · ${dm(s.ngay)} ${s.ca} ${s.cs}`;
    const dt = s.truoc && ['da_lam', 'da_thay'].includes(s.trang) ? doiTxt(s, N?.tien) : '';
    return { luc: s.xoa_luc || s.thay_luc || s.lam_luc || s.dong_y_luc || s.tao_luc || '', viec: `${viec} · mã M${s.id}${dt ? ` · trước → sau: ${dt}` : ''}`, tt: chu2, lop: lop === 'ok' ? 'grn' : lop === 'chua' ? 'do' : '' }; }),
  ...(S.nk || []).map((n) => ({ luc: n.luc, viec: n.ghi || (n.loai === 'tinh_lai' ? 'Bấm Tính lại lương' : n.loai === 'lay_file' ? 'Lấy file HRM mới' : 'Lỗi'), tt: n.loai === 'loi' ? 'lỗi' : 'xong', lop: n.loai === 'loi' ? 'do' : 'grn' }))]
    .sort((a, b) => String(a.luc).localeCompare(String(b.luc)));
  return { tu, S, N, loiN, chu, dong, cho, nhan, cuF, tomTat, nhat };
}

// Nạp một tuần đã chốt: sổ (app_hrm_so_ds) + việc máy (napTuan, chặt). Sổ lỗi → { tu, loiS }.
export async function napMay(tu) {
  let S = null, N = null, loiN = '';
  try { [S, N] = await Promise.all([rpc('app_hrm_so_ds', { p_tu: tu }), napTuan(tu).catch((e) => { loiN = e?.message || String(e); return null; })]); }
  catch (e) { return { tu, loiS: e?.message || String(e) }; }
  return tuanMay(tu, S, N, loiN);
}

// gắn việc máy vào dòng người cùng ngày · ca · cơ sở (không thấy cùng ca thì cùng cơ sở); không thấy dòng nào → dòng người tối giản (le)
export function ganViec(rows, jobs) {
  const theo = new Map(), le = [], ma = new Map(), R = rows || [];
  for (const r of R) if (r.e != null && r.code) ma.set(Number(r.e), r.code);
  for (const x of jobs || []) { const e = Number(x.v.e ?? x.v.emp), ca = x.v.ca || '';
    const r = R.find((z) => Number(z.e) === e && (z.ca || '') === ca && z.cs === x.v.cs) || R.find((z) => Number(z.e) === e && z.cs === x.v.cs);
    if (r) { (theo.get(r) || theo.set(r, []).get(r)).push(x); continue; }
    const o = le.find((z) => z.e === e && z.ca === ca && z.cs === x.v.cs);
    if (o) o.vs.push(x); else le.push({ e, code: ma.get(e) || x.v.ma || '', ten: x.v.ten || '', ca, cs: x.v.cs, vs: [x] }); }
  return { theo, le };
}

// "máy 3 việc · cộng +…đ · trừ −…đ · 1 lịch · 1 việc máy bỏ qua" — tiêu đề ca / dòng cơ sở
export const demMay = (vs) => { const v = vs.filter(laViec), c = v.filter((x) => x.v.loai === 'cong').reduce((a, x) => a + (Number(x.v.tien) || 0), 0), t = v.filter((x) => x.v.loai === 'tru').reduce((a, x) => a + (Number(x.v.tien) || 0), 0),
  l = v.filter((x) => laLich(x.v) && !laGo(x.v)).length, gl = v.filter((x) => laGo(x.v)).length, g = v.filter((x) => laGio(x.v)).length, b = vs.length - v.length;
  return [v.length && `máy ${v.length} việc`, c && `cộng +${vnd(c)}đ`, t && `trừ −${vnd(t)}đ`, l && `${l} lịch`, gl && `${gl} gỡ lịch`, g && `${g} bù giờ`, b && `${b} việc máy bỏ qua`].filter(Boolean).join(' · '); };

// Một dòng con "└ Máy sửa HRM" (o = { tu, chu, tien, ma }): việc gì, ± tiền, trạng thái, ô tích (Chủ), lịch sử trước → sau, Hoàn lại (Chủ; bù giờ không có)
export function dongCon(x, o) {
  const { v, s, bo, tt } = x, go = laGo(v), lich = laLich(v), gio = laGio(v), ten = lich && !go ? `Thêm lịch ${hangCa(v.ca)?.ten || `ca ${v.ca || ''}`}` : tenViec(v), tick = tichCua(o.tu);
  const tienO = !lich && !gio && Number(v.tien) > 0 ? `${v.loai === 'cong' ? '+' : '−'}${vnd(v.tien)}đ` : '';
  const dau = html`└ <span class="bln-tag may">Máy sửa HRM</span>`;
  const mo = (than) => html`<tr class="mayr ${lopViec(x)}" data-k="${v.k}" data-mnv="${o.ma}"><td class="t" colspan="15"><div class="mrw">${than}</div></td></tr>`;
  if (!laViec(x)) return mo(html`<div class="mr">${dau} <span class="tw-tt chua">Máy bỏ qua</span> ${go ? html`<span>Máy không ${ten.toLowerCase()} — anh xem</span>` : html`<span>Anh tự làm như cũ: <b>${ten}</b> ${tienO}</span>`} <span class="hm-nho">· Vì sao: ${bo}</span></div>`);
  const so = go ? html`<span class="hm-nho">→ HRM bỏ phạt ${vnd(v.tien)}đ sau khi tính lại</span>` : lich ? html`<span class="hm-nho">→ HRM tự phạt ${vnd(PHAT_HRM_CA)}đ sau khi tính lại</span>` : tienO ? html`<b class="${v.loai === 'cong' ? 'grn' : 'red'}">${tienO}</b>` : '';
  const xong = s && ['da_lam', 'da_thay'].includes(s.trang), dt = xong && s.truoc ? doiTxt(s, o.tien) : '';
  const ls = [xong && `máy làm ${luc(s.lam_luc)}`, xong && s.thay_luc && `thấy trên HRM ${luc(s.thay_luc)}`, xong && (dt ? `trước → sau: ${dt}` : s.truoc ? 'số HRM ngày này chưa đổi' : ''), daGoTxt(s)].filter(Boolean).join(' · ');
  return mo(html`<div class="mr">${dau} <b>${ten}</b> ${so} ${tt ? html`<span class="tw-tt ${tt[0]}">${tt[1]}</span>` : html`<span class="tw-tt cho">${o.chu ? 'Chờ anh tích' : 'Chờ Chủ tích'}</span>`}
    ${o.chu && x.tich ? html`<label class="hm-tich"><input type="checkbox" data-mtich="${x.tich}" ${tick.has(x.tich) ? 'checked' : ''}> ${NHAN_TICH(x)}</label>` : ''}
    ${goDo(s) ? html`<span class="hm-nho do">Máy đã gỡ một phần rồi lỗi — không làm lại được; ${o.chu ? 'anh bấm Hoàn lại' : 'chờ Chủ bấm Hoàn lại'} (máy thêm lại hàng đã gỡ), sau đó máy lập việc mới</span>` : ''}
    ${x.hanh === 'cho_xoa' ? html`<span class="hm-nho do">Không còn đúng — ${o.chu ? `tích để máy ${go ? 'thêm lại lịch' : 'xoá'} trên HRM` : `chờ Chủ tích để máy ${go ? 'thêm lại lịch' : 'xoá'} trên HRM`}</span>` : ''}
    ${bo ? html`<span class="tw-tt chua">Máy bỏ qua</span><span class="hm-nho">${bo}</span>` : ''}
    ${v.gc && (!lich || go) ? html`<span class="hm-nho">· ${v.gc}</span>` : ''}
    ${o.chu && s && !gio && ['da_lam', 'da_thay', 'loi'].includes(s.trang) ? html`<button type="button" class="bln-nut ht" data-mhoan="${s.id}">Hoàn lại</button>` : ''}
    ${gio && s && ['da_lam', 'da_thay'].includes(s.trang) ? html`<span class="hm-nho">· giờ máy đã bù không hoàn lại được — sai thì sửa tay trên HRM (Bảng chấm công › Sửa công)</span>` : ''}</div>
    ${ls ? html`<div class="hm-ls"><b>Lịch sử:</b> ${ls}</div>` : ''}`);
}

// tích / bỏ tích một việc (Chủ). Gỡ lịch ↔ phiếu trừ của cùng dòng nghỉ nhờ quản lý tìm đi chung một dấu (banViec — không để HRM vừa phạt vừa trừ,
// hoặc gỡ lịch mà không trừ). Trả các dấu tích đã đổi (để trang đổi theo ô tích của việc đi cùng).
export function tichViec(W, t, bat) {
  const x = W.cho.find((z) => z.tich === t), b = x ? banViec(x.v.k) : null, ban = b ? W.cho.find((z) => z.v.k === b && z.tich[0] === t[0]) : null, ds = [t, ...(ban ? [ban.tich] : [])];
  const S = tichCua(W.tu); for (const k of ds) if (bat) S.add(k); else S.delete(k);
  return ds;
}
// thanh "Đã tích x / y việc · Tích hết · Cho máy làm các việc đã tích" (Chủ)
export function tichBar(W) {
  const n = tichCua(W.tu).size, c = W.cho.length;
  return html`<span data-tichn>Đã tích ${n} / ${c} việc</span><button type="button" class="btn sm secondary" data-mtichhet="${W.tu}">Tích hết</button><button type="button" class="btn sm" data-mdongy="${W.tu}" ${!n || n > MAX_VIEC ? 'disabled' : ''}>Cho máy làm các việc đã tích</button>
    ${n > MAX_VIEC ? html`<span class="do">Đã tích quá ${MAX_VIEC} việc một lần — bỏ bớt dấu tích</span>` : c > MAX_VIEC ? html`<span class="st-meta">mỗi lần tối đa ${MAX_VIEC} việc</span>` : ''}`;
}
// lệnh gửi máy chủ cho các việc đã tích của tuần
export function goiGui(W) {
  const tick = tichCua(W.tu), chon = W.cho.filter((x) => tick.has(x.tich));
  return { chon, p: { p_tu: W.tu, p_moi: chon.filter((x) => x.tich.startsWith('m:')).map((x) => x.v),
    p_xoa: chon.filter((x) => x.tich.startsWith('x:')).map((x) => Number(x.s.id)), p_lai: chon.filter((x) => x.tich.startsWith('l:')).map((x) => Number(x.s.id)) } };
}

// Thanh tuần (khung xanh nét đứt trên bảng ngày). o = { thang: tháng của trang, d: ngày đang xem }.
export function thanhTuan(W, o) {
  const tu = W.tu, ngay = ngayTuan(tu);
  const dau = (nhan) => html`<div class="tw-dong hm-dau"><b>Tuần ${dm(tu)} – ${dm(ngay[6])} · Máy sửa trên HRM</b>${nhan ? html`<span class="tw-tt ${nhan[0]}">${nhan[1]}</span>` : ''}</div>`;
  if (W.loiS) return html`<div class="hm" data-hm="${tu}">${dau(null)}<div class="do">Không mở được sổ máy sửa trên HRM: ${W.loiS}</div></div>`;
  const { S, N, chu, cho, nhan, cuF, tomTat, nhat } = W;
  const dem = ngay.map((d) => [d, W.dong.filter((x) => String(x.v.d) === d && laViec(x)).length]).filter(([, n]) => n), khac = dem.some(([d]) => d.slice(0, 7) !== o.thang);
  const demO = dem.length ? html`${dem.map(([d, n], i) => html`${i ? ' · ' : ''}${d.slice(0, 7) === o.thang ? html`<button type="button" class="hm-ngl${d === o.d ? ' cur' : ''}" data-d="${d}">${dm(d)}: ${n}</button>`
    : html`<a href="#/quan-ly/chot-thang/luong-ngay?thang=${d.slice(0, 7)}&ngay=${d}">${dm(d)}: ${n}</a>`}`)}${khac ? ' (ngày tháng khác xem ở trang tháng đó)' : ''}` : 'không có';
  return html`<div class="hm" data-hm="${tu}">${dau(nhan)}
    ${W.loiN ? html`<div class="do">Không tính được việc máy sửa: ${W.loiN}</div>` : ''}
    ${N?.chuaFile?.length ? html`<div class="do">Chưa có file Báo cáo lương HRM tháng ${N.chuaFile.map(ml).join(', ')} — máy chưa tính được (máy ở quán tự lấy file mỗi sáng).</div>` : ''}
    <div class="st-meta">Tuần đã chốt${S.chot_luc ? ` ${luc(S.chot_luc)}` : ''}. Việc máy của cả tuần: ${demO}.${N ? ` Mỗi việc máy là một dòng xanh "└ Máy sửa HRM" ngay dưới người đó${chu ? ' — anh tích ở đó' : ''}.` : ''}</div>
    ${cho.length ? (chu ? html`<div class="hm-tichbar">${tichBar(W)}</div>
        <div class="st-meta">Đang chạy thử: anh tích từng việc, máy chỉ làm việc đã tích (máy cài tiện ích làm ở lượt kế tiếp, khi file HRM của tháng đã được Tính lại lương sau khi hết tuần); làm xong có lịch sử trước → sau để anh kiểm. Một tuần không sai thì bấm Tích hết, hoặc bật "Từ nay tự lập không cần hỏi".${S.tu_lap ? ' Đang bật tự lập: máy tự cho làm mọi việc trong lượt tới.' : ''}</div>`
      : html`<div class="st-meta">Chờ Chủ tích từng việc cho máy làm.</div>`) : ''}
    ${chu ? html`<label class="hm-tl"><input type="checkbox" class="check" id="hm-tulap" ${S.tu_lap ? 'checked' : ''}> Từ nay tự lập không cần hỏi</label>
      <div class="st-meta">${S.tu_lap ? 'Đang bật: tuần nào chốt xong máy tự cho làm mọi việc (trừ tuần chốt lại sau lần cho làm trước và việc phải xoá trên HRM — vẫn chờ anh).' : 'Đang tắt: anh tích việc nào máy làm việc đó.'}</div>`
      : S.tu_lap ? html`<div class="st-meta">Chủ đã bật tự lập — máy tự làm cho tuần đã chốt.</div>` : ''}
    ${tomTat ? html`<div class="st-meta">${tomTat}</div>` : ''}
    ${cuF.length ? html`<div class="st-meta" data-cho-file>${cuF.map((m) => html`<div>Máy chờ file HRM tháng ${ml(m)} được Tính lại lương sau khi hết tuần rồi mới làm — ${tuLay(m) ? 'máy cài tiện ích tự lấy lúc 08:30 sáng' : 'tháng này máy không tự lấy nữa (tháng trước chỉ tới ngày 5)'}. Muốn làm ngay: mở ${m === o.thang ? 'trang này' : html`<a href="#/quan-ly/chot-thang/luong-ngay?thang=${m}">Đối soát lương HRM tháng ${ml(m)}</a>`} trên máy cài tiện ích rồi bấm "Lấy lại số liệu HRM".</div>`)}</div>` : ''}
    ${nhat.length ? html`<details data-so="${tu}"><summary><b>Sổ các việc máy đã sửa trên HRM tuần này (${nhat.length} dòng)</b> — giờ, việc, trước → sau</summary>
      <div class="hm-cuon"><table class="hm-so">${nhat.map((x) => html`<tr><td>${luc(x.luc)}</td><td>${x.viec}</td><td class="${x.lop}">${x.tt}</td></tr>`)}</table></div></details>` : ''}</div>`;
}

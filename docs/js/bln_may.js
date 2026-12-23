// Chốt tháng › Đối soát lương HRM — sổ việc MÁY sửa trên HRM (đối soát HRM tuần phần 3 – 4, anh Tiến chốt 15 – 18/12/2026).
// 19/12 (chốt lương theo ngày, phần việc 4): bỏ thanh tuần, dòng con "└ Máy sửa HRM", ô tích giữ trong bộ nhớ, "Tích hết" / "Cho máy làm" theo tuần —
// việc máy nay là ô tích tím ở ô Xử lý từng dòng của trang ngày (bln_ngay.js), bỏ tích = khoá blb: lưu lên máy chủ, Chốt ngày gửi việc đang tích.
// Còn ở đây: ttSo (chữ trạng thái một dòng sổ — ngày đã chốt hiện cạnh việc máy), napMay / tuanMay (sổ + việc máy một tuần, cho phần việc 8:
// việc lỗi, Thử lại, lịch sử), ganViec (gắn việc vào dòng người). Việc máy tính bằng viecTuan (hrm_tuan_tinh.js); KHÔNG tính lại luật (vùng khoá 2).
// Bù giờ (tệp 316): "Bù giờ ra 12:35", giữ phạt, KHÔNG có Hoàn lại. Gỡ lịch (tệp 317): nghỉ nhờ quản lý tìm thì gỡ lịch + phiếu trừ đi chung một ô (banViec).
import { PHAT_QUEN_HRM, anhHrm, doiHrm, fileCu, hangCa, laGo, soVoiSo } from './hrm_tuan_tinh.js?v=2026.12.23.14';
import { napTuan } from './hrm_may.js?v=2026.12.23.14';
import { rpc } from './sb.js?v=2026.12.23.14';

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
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
const tenViec = (v) => (laGio(v) ? (v.gio?.gio ? `Bù giờ ${benGio(v)} ${v.gio.gio}` : `Bù giờ ${benGio(v)}`) : laGo(v) ? tenGo(v) : laLich(v) ? 'Thêm lịch' : v.nguon === 'bu' ? (v.loai === 'tru' ? 'Phiếu trừ phần thiếu' : 'Phiếu cộng phần chênh')
  : v.loai === 'cong' || v.nguon === 'x2' ? 'Phiếu cộng' : 'Phiếu trừ');

// Trạng thái một dòng sổ → [lớp nhãn, chữ]. hanh = việc không còn đúng (soVoiSo): 'huy' | 'cho_xoa'. layFile = lần lấy file HRM gần nhất của tháng.
export function ttSo(s, hanh, layFile) {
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
    case 'lam_lai': return ['', 'Đã thay bằng việc làm lại (HRM đổi sau chốt)'];
    default: return ['', s.trang || ''];
  }
}
// "trước → sau" của một dòng sổ: số HRM lúc anh cho làm (s.truoc) so với file HRM mới nhất của tháng (tien = napTuan().tien)
const doiTxt = (s, tien) => doiHrm(s.truoc, anhHrm(tien?.[String(s.ngay).slice(0, 7)], soD(s)))
  .map((x) => (x.k === 'gio' ? `giờ ${h2(x.a)} → ${h2(x.b)}` : `${x.t} ${vnd(x.a)} → ${vnd(x.b)}đ`)).join(' · ');

export const laViec = (x) => !!x.s || !x.bo;   // việc máy (không tính dòng "máy bỏ qua" chưa có trong sổ)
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
  const cho = N ? dong.filter((x) => x.tich) : [];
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
    gioCan && `Thiếu check out / Thiếu check in: ${gioCan} ca → máy bù giờ theo phiếu ca web, giữ phạt ${vnd(PHAT_QUEN_HRM)}đ`].filter(Boolean).join(' · ');
  const nhat = [...(S.so || []).map((s) => { const [lop, chu2] = ttSo(soD(s), hanh.get(Number(s.id)), lay[String(s.ngay).slice(0, 7)]);
    const viec = laGo(s) ? `${tenViec(s)} · ${s.ma} · ${dm(s.ngay)}${s.ca ? ` ${s.ca}` : ''}${laGq(s) ? '' : ` ${s.cs}`}${daGoTxt(s) ? ` (${daGoTxt(s)})` : ''}`
      : s.loai === 'lich' ? `Thêm lịch ${s.ma} vào ${hangCa(s.ca)?.ten || s.ca} ${dm(s.ngay)} ${s.cs}`
      : s.loai === 'gio' ? `${tenViec(s)} (giữ phạt ${vnd(s.tien)}đ) · ${s.ma} · ${dm(s.ngay)} ${s.ca} ${s.cs}` : `${tenViec(s)} ${s.loai === 'cong' ? '+' : '−'}${vnd(s.tien)}đ · ${s.ma} · ${dm(s.ngay)} ${s.ca} ${s.cs}`;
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

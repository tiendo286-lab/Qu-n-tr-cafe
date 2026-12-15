// Duyệt theo buổi › Chốt tuần — khung "Máy sửa trên HRM" của tuần đã chốt (đối soát HRM tuần phần 3, anh Tiến chốt 15/12/2026 23:49).
// Việc máy làm (napTuan) so với sổ (app_hrm_so_ds): việc mới chờ Chủ Đồng ý · việc máy đã làm / đã thấy trên HRM / lỗi · việc máy bỏ qua (anh tự làm như cũ),
// Hoàn lại từng việc, sổ + nhật ký máy. Đồng ý / Hoàn lại / "Từ nay tự lập không cần hỏi": chỉ Chủ (máy chủ cũng chặn); Quản lý tổng chỉ xem.
import { MAX_VIEC, PHAT_HRM_CA, fileCu, hangCa, soVoiSo } from '../hrm_tuan_tinh.js?v=2026.12.15.6';
import { napTuan } from '../hrm_may.js?v=2026.12.15.6';
import { rpc } from '../sb.js?v=2026.12.15.6';
import { html, str } from '../ui.js?v=2026.12.15.6';

export const MAY_CSS = `#db-tuan .hm{border:1px dashed #1f6feb;background:#f5f8ff;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px;min-width:0}
#db-tuan .hm-ds{display:flex;flex-direction:column}
#db-tuan .hm-ph{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:8px 0;border-top:1px solid var(--line);font-size:14px}
#db-tuan .hm-ph:first-child{border-top:0}
#db-tuan .hm-ph .ai{font-weight:600;overflow-wrap:anywhere}
#db-tuan .hm-ph .tien{font-weight:700;text-align:right;white-space:nowrap}
#db-tuan .hm-ph .tien.cong{color:#137333}#db-tuan .hm-ph .tien.tru{color:#b3261e}
#db-tuan .hm-ph .nho{font-size:12.5px;color:var(--muted);grid-column:1/-1;overflow-wrap:anywhere}
#db-tuan .hm-ph .tt{grid-column:1/-1;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12.5px}
#db-tuan .tw-tt.xanh{background:#e8f0fe;color:#1a56c4}
#db-tuan .hm .do{color:#b3261e}#db-tuan .hm .grn{color:#137333}
#db-tuan .hm-cuon{overflow-x:auto;max-width:100%}
#db-tuan .hm-so{font-size:13px;border-collapse:collapse;width:100%}#db-tuan .hm-so td{padding:5px 6px;border-top:1px solid var(--line);vertical-align:top;overflow-wrap:anywhere}
#db-tuan .hm-so td:first-child{white-space:nowrap}
#db-tuan .hm-tl{display:flex;gap:8px;align-items:center;font-weight:600}`;

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const ml = (m) => `${String(m).slice(5)}/${String(m).slice(0, 4)}`;
// lượt 08:30 của tiện ích tự lấy tháng đang chạy, tháng trước chỉ tới ngày 5 (thangTuDong ở cong_cu/hrm_chrome/core.mjs)
const tuLay = (m) => { const h = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), [y, t] = h.split('-').map(Number);
  return m === h.slice(0, 7) || (m === (t === 1 ? `${y - 1}-12` : `${y}-${String(t - 1).padStart(2, '0')}`) && Number(h.slice(8)) <= 5); };
const luc = (t) => (t ? `${String(t).slice(8, 10)}/${String(t).slice(5, 7)} ${String(t).slice(11, 16)}` : '');
const CA_SO = { 'Sáng': 0, 'Chiều': 1, 'Tối': 2 };
const ho = (k) => String(k ?? '').replace(/^bu:/, 'tru:').replace(/^phat:/, 'lich:');   // phiếu chênh cùng họ phiếu trừ của dòng nghỉ đó
const soD = (s) => ({ ...s, d: s.ngay });
const tenViec = (v) => (v.loai === 'lich' || v.nguon === 'phat' ? 'Thêm lịch' : v.nguon === 'bu' ? (v.loai === 'tru' ? 'Phiếu trừ phần thiếu' : 'Phiếu cộng phần chênh')
  : v.loai === 'cong' || v.nguon === 'x2' ? 'Phiếu cộng' : 'Phiếu trừ');
const tienH = (v) => (!(Number(v.tien) > 0) ? html`<span class="tien">—</span>` : v.loai === 'cong' ? html`<span class="tien cong">+${vnd(v.tien)}đ</span>` : html`<span class="tien tru">−${vnd(v.tien)}đ</span>`);
const nhoH = (v) => (v.loai === 'lich' || v.nguon === 'phat'
  ? `Thêm lịch · ${dm(v.d)} ca ${v.ca || ''} · ${v.cs || ''} · bỏ ca, HRM chưa có lịch → HRM tự phạt ${vnd(PHAT_HRM_CA)}đ sau khi tính lại`
  : `${tenViec(v)} · ${dm(v.d)} ca ${v.ca || ''} · ${v.cs || ''}${v.gc ? ` · ${v.gc}` : ''}`);

// Trạng thái một dòng sổ → [lớp nhãn, chữ]. hanh = việc không còn đúng (soVoiSo): 'huy' | 'cho_xoa'. layFile = lần lấy file HRM gần nhất của tháng.
function ttSo(s, hanh, layFile) {
  const lich = s.loai === 'lich';
  switch (s.trang) {
    case 'cho': return hanh ? ['chua', 'Số liệu đã đổi — máy không làm, anh Đồng ý lại'] : ['cho', `Chờ máy làm · đồng ý ${luc(s.dong_y_luc)}${s.dong_y_ten ? ` (${s.dong_y_ten})` : ''}`];
    case 'da_lam': if (s.co_san) return ['ok', `HRM đã có lịch sẵn — máy không thêm (${luc(s.lam_luc)})`];
      if (layFile && String(s.lam_luc || '') < layFile) return ['chua', `Đã ${lich ? 'thêm lịch' : 'lập'} ${luc(s.lam_luc)} nhưng chưa thấy trên HRM`];
      return ['ok', `✓ Đã ${lich ? 'thêm lịch' : 'lập'} ${luc(s.lam_luc)} · chờ lấy file HRM để kiểm`];
    case 'da_thay': return ['ok', lich ? `✓ Đã thêm lịch ${luc(s.lam_luc)} · HRM đã phạt ${vnd(PHAT_HRM_CA)}đ` : `✓ Đã lập ${luc(s.lam_luc)} · đã thấy trên HRM`];
    case 'loi': return ['chua', `Lỗi: ${s.loi || 'không rõ'}`];
    case 'cho_xoa': return ['cho', lich ? 'Chờ máy gỡ lịch trên HRM' : 'Chờ máy xoá phiếu trên HRM'];
    case 'da_hoan': return ['xanh', `Đã hoàn lại ${luc(s.xoa_luc)}${s.xoa_yc_ten ? ` (${s.xoa_yc_ten})` : ''}${s.co_san ? ' · lịch có sẵn, máy không gỡ' : ''}`];
    case 'loi_xoa': return ['chua', `Xoá lỗi: ${s.loi || 'không rõ'}`];
    case 'huy': return ['', `Đã huỷ${s.loi ? ` — ${s.loi}` : ''}`];
    default: return ['', s.trang || ''];
  }
}

// "Từ nay tự lập không cần hỏi" — một cờ chung cho mọi tuần (settings hrm_tu_lap). lai() = vẽ lại cả trang Chốt tuần.
export async function veTuLap(box, tu0, lai) {
  if (!box) return;
  const S = await rpc('app_hrm_so_ds', { p_tu: tu0 }).catch(() => null);
  if (!S || !box.isConnected) { if (box.isConnected) box.innerHTML = ''; return; }
  box.innerHTML = str(S.la_chu
    ? html`<label class="hm-tl"><input type="checkbox" class="check" id="hm-tulap" ${S.tu_lap ? 'checked' : ''}> Máy sửa trên HRM: từ nay tự lập không cần hỏi</label>
      <div class="st-meta">${S.tu_lap ? 'Đang bật: tuần nào chốt xong máy tự Đồng ý (trừ tuần chốt lại sau lần Đồng ý trước và việc phải xoá trên HRM — vẫn chờ anh).' : 'Đang tắt: mỗi tuần anh bấm Đồng ý thì máy mới làm.'}</div>`
    : html`<div class="st-meta">Máy sửa trên HRM: ${S.tu_lap ? 'Chủ đã bật tự lập — máy tự Đồng ý cho tuần đã chốt.' : 'chờ Chủ Đồng ý từng tuần.'}</div>`);
  const cb = box.querySelector('#hm-tulap');
  if (cb) cb.onchange = async () => {
    const bat = cb.checked;
    if (!confirm(bat ? 'Bật "Từ nay tự lập không cần hỏi"? Tuần nào chốt xong máy ở quán tự Đồng ý, tự lập phiếu / thêm lịch trên HRM.' : 'Tắt tự lập? Từ nay mỗi tuần anh bấm Đồng ý thì máy mới làm.')) { cb.checked = !bat; return; }
    cb.disabled = true;
    try { await rpc('app_hrm_tu_lap', { p_bat: bat }); await lai(); } catch (err) { cb.disabled = false; cb.checked = !bat; alert(err?.message || err); }
  };
}

// Khung của một tuần đã chốt. el = ô [data-hm] trong thẻ tuần (vẽ lại tại chỗ sau Đồng ý / Hoàn lại).
export async function veMay(el, tu) {
  if (!el) return;
  let S = null, N = null, loiN = '';
  try {
    [S, N] = await Promise.all([rpc('app_hrm_so_ds', { p_tu: tu }), napTuan(tu).catch((e) => { loiN = e?.message || String(e); return null; })]);
  } catch (e) { if (el.isConnected) el.innerHTML = str(html`<div class="hm-dau"><b>Máy sửa trên HRM</b></div><div class="do">Không mở được sổ máy sửa trên HRM: ${e?.message || e}</div>`); return; }
  if (!el.isConnected) return;   // trang đã vẽ lại
  const chu = !!S.la_chu, so = (S.so || []).map(soD);
  const { moi, xoa } = N ? soVoiSo(N.viec, so, N) : { moi: [], xoa: [] };
  const hanh = new Map(xoa.map((x) => [Number(x.id), x.hanh]));
  const lay = {}; for (const n of S.nk || []) if (n.loai === 'lay_file' && n.thang && String(n.luc) > String(lay[n.thang] || '')) lay[n.thang] = n.luc;
  // các dòng: việc mới (chưa có trong sổ) · mọi dòng sổ trừ đã huỷ · việc máy bỏ qua (gắn vào dòng sổ cùng họ nếu có)
  const dong = [...moi.map((v) => ({ v, s: null })), ...so.filter((s) => s.trang !== 'huy').map((s) => ({ v: s, s }))];
  for (const b of N?.bo || []) { const x = dong.find((z) => z.s && ho(z.s.k) === ho(b.k)); if (x) x.bo = b.vi; else dong.push({ v: b, s: null, bo: b.vi }); }
  dong.sort((a, b) => String(a.v.d).localeCompare(String(b.v.d)) || (CA_SO[a.v.ca] ?? 9) - (CA_SO[b.v.ca] ?? 9) || String(a.v.k).localeCompare(String(b.v.k), 'vi', { numeric: true }));
  const nP = moi.filter((v) => v.loai !== 'lich').length, nL = moi.filter((v) => v.loai === 'lich').length, nX = xoa.length;
  const nLoi = so.filter((s) => (s.trang === 'loi' || s.trang === 'loi_xoa') && !hanh.has(Number(s.id))).length;
  const nCho = so.filter((s) => (s.trang === 'cho' && !hanh.has(Number(s.id))) || s.trang === 'cho_xoa').length;
  const nLam = so.filter((s) => s.trang === 'da_lam' || s.trang === 'da_thay').length, nHoan = so.filter((s) => s.trang === 'da_hoan').length;
  const tong = nP + nL + nX + nLoi, qua = tong > MAX_VIEC;
  // rà soát I2: máy chỉ làm khi file HRM của tháng đã được Tính lại lương sau khi hết tuần (fileCu — như viecMay) → nói rõ để anh không chờ suông
  const thangViec = [...new Set([...moi, ...so.filter((s) => ['cho', 'loi'].includes(s.trang) && !hanh.has(Number(s.id)))].map((x) => String(x.d).slice(0, 7)))]
    .filter((m) => !(N?.daChot || []).includes(m)).sort();
  const cuF = qua ? [] : fileCu(S.nk_thang, tu, thangViec);
  const viecDy = [nP && `lập ${nP} phiếu`, nL && `thêm ${nL} lịch`, nX && `xoá ${nX}`, nLoi && `làm lại ${nLoi} việc lỗi`].filter(Boolean).join(' + ');
  const nhan = tong ? ['cho', `Chờ anh đồng ý · ${[nP && `${nP} phiếu`, nL && `${nL} lịch`, nX && `xoá ${nX}`, nLoi && `làm lại ${nLoi}`].filter(Boolean).join(' + ')}`]
    : nCho ? ['cho', `Chờ máy làm · ${nCho} việc`] : nLam || nHoan ? ['ok', `Đã làm ${nLam}${nHoan ? ` · hoàn lại ${nHoan}` : ''}`] : ['', 'Không có việc'];
  // phiếu trên HRM mà sổ đã có (máy lập) thì không gọi là "có sẵn"; phần nào bằng 0 thì không ghi
  const daSo = new Set(so.filter((s) => s.trang !== 'huy').map((s) => s.k));
  const K = N?.khop || [], kPhat = K.filter((x) => x.nguon === 'phat').length, kPhieu = K.filter((x) => (x.loai === 'cong' || x.loai === 'tru') && !daSo.has(x.k)).length, kBu = K.filter((x) => x.nguon === 'bu' && !x.loai).length;
  const lichCan = (N?.viec || []).filter((v) => v.loai === 'lich').length;
  const boCa = [kPhat && `HRM đã tự phạt ${kPhat} ca ✓`, lichCan && `${lichCan} ca HRM chưa có lịch → máy thêm lịch`].filter(Boolean).join(' · ');
  const tomTat = [boCa && `Bỏ ca: ${boCa}`, kPhieu && `HRM đã có sẵn ${kPhieu} phiếu ✓`,
    kBu && `${kBu} ca nghỉ nhờ quản lý tìm: HRM phạt đúng bằng tiền trừ ✓`].filter(Boolean).join(' · ');
  const nhat = [...(S.so || []).map((s) => { const [lop, chu2] = ttSo(soD(s), hanh.get(Number(s.id)), lay[String(s.ngay).slice(0, 7)]);
    const viec = s.loai === 'lich' ? `Thêm lịch ${s.ma} vào ${hangCa(s.ca)?.ten || s.ca} ${dm(s.ngay)} ${s.cs}` : `${tenViec(s)} ${s.loai === 'cong' ? '+' : '−'}${vnd(s.tien)}đ · ${s.ma} · ${dm(s.ngay)} ${s.ca} ${s.cs}`;
    return { luc: s.xoa_luc || s.thay_luc || s.lam_luc || s.dong_y_luc || s.tao_luc || '', viec: `${viec} · mã M${s.id}`, tt: chu2, lop: lop === 'ok' ? 'grn' : lop === 'chua' ? 'do' : '' }; }),
  ...(S.nk || []).map((n) => ({ luc: n.luc, viec: n.ghi || (n.loai === 'tinh_lai' ? 'Bấm Tính lại lương' : n.loai === 'lay_file' ? 'Lấy file HRM mới' : 'Lỗi'), tt: n.loai === 'loi' ? 'lỗi' : 'xong', lop: n.loai === 'loi' ? 'do' : 'grn' }))]
    .sort((a, b) => String(a.luc).localeCompare(String(b.luc)));
  el.innerHTML = str(html`<div class="tw-dong hm-dau"><b>Máy sửa trên HRM</b><span class="tw-tt ${nhan[0]}">${nhan[1]}</span></div>
    ${loiN ? html`<div class="do">Không tính được việc máy sửa: ${loiN}</div>` : ''}
    ${N?.chuaFile?.length ? html`<div class="do">Chưa có file Báo cáo lương HRM tháng ${N.chuaFile.map((m) => `${m.slice(5)}/${m.slice(0, 4)}`).join(', ')} — máy chưa tính được (máy ở quán tự lấy file mỗi sáng).</div>` : ''}
    ${dong.length ? html`<div class="hm-ds">${dong.map(({ v, s, bo }) => { const tt = s ? ttSo(s, hanh.get(Number(s.id)), lay[String(s.ngay).slice(0, 7)]) : null;
      return html`<div class="hm-ph" data-k="${v.k}" data-id="${s ? s.id : ''}"><span class="ai">${v.ma || ''} – ${v.ten || ''}</span>${s || !bo ? tienH(v) : html`<span class="tien">—</span>`}
        <span class="nho">${nhoH(v)}</span>
        <span class="tt">${tt ? html`<span class="tw-tt ${tt[0]}">${tt[1]}</span>` : bo ? '' : html`<span class="tw-tt cho">${chu ? 'Chờ anh đồng ý' : 'Chờ Chủ đồng ý'}</span>`}
          ${s && hanh.get(Number(s.id)) === 'cho_xoa' ? html`<span class="do">Không còn đúng — máy sẽ xoá khi anh Đồng ý</span>` : ''}
          ${bo ? html`<span class="tw-tt chua">Máy bỏ qua</span><span class="st-meta">${bo}${s ? '' : ' — anh tự lập như cũ'}</span>` : ''}
          ${chu && s && ['da_lam', 'da_thay', 'loi'].includes(s.trang) ? html`<button type="button" class="btn sm secondary" data-hoan="${s.id}">Hoàn lại</button>` : ''}</span></div>`; })}</div>` : ''}
    ${tomTat ? html`<div class="st-meta">${tomTat}</div>` : ''}
    ${cuF.length ? html`<div class="st-meta" data-cho-file>${cuF.map((m) => html`<div>Máy chờ file HRM tháng ${ml(m)} được Tính lại lương sau khi hết tuần rồi mới làm — ${tuLay(m) ? 'máy cài tiện ích tự lấy lúc 08:30 sáng' : 'tháng này máy không tự lấy nữa (tháng trước chỉ tới ngày 5)'}. Muốn làm ngay: trên máy cài tiện ích mở <a href="#/quan-ly/chot-thang/luong-ngay?thang=${m}">Bảng lương theo ngày tháng ${ml(m)}</a> → bấm "Lấy lại số liệu HRM".</div>`)}</div>` : ''}
    ${qua ? html`<div class="do">Quá ${MAX_VIEC} việc một lần (${tong} việc) — máy không làm; anh xem lại tuần này, làm bớt bằng tay.</div>`
      : tong ? (chu ? html`<div><button type="button" class="btn" data-dongy="${tu}">Đồng ý cho máy ${viecDy}</button></div>
          <div class="st-meta">Chỉ Chủ bấm được. Máy cài tiện ích (Chrome phải mở) làm ở lượt kế tiếp — 15 phút tới 1 giờ, khi file HRM của tháng đã được Tính lại lương sau khi hết tuần: lập phiếu, thêm lịch, bấm Tính lại lương, rồi lấy file HRM mới để kiểm. HRM báo đúng số dòng hợp lệ mới lưu; sai thì huỷ, không lưu gì.${S.tu_lap ? ' Đang bật tự lập: máy tự Đồng ý trong lượt tới.' : ''}</div>`
        : html`<div class="st-meta">Chờ Chủ đồng ý cho máy ${viecDy}.</div>`) : ''}
    ${nhat.length ? html`<details data-so="${tu}"><summary><b>Sổ các việc máy đã sửa trên HRM (${nhat.length} dòng)</b></summary>
      <div class="hm-cuon"><table class="hm-so">${nhat.map((x) => html`<tr><td>${luc(x.luc)}</td><td>${x.viec}</td><td class="${x.lop}">${x.tt}</td></tr>`)}</table></div></details>` : ''}`);
  el.onclick = async (e) => {
    const b = e.target.closest('[data-dongy],[data-hoan]'); if (!b || !chu) return;
    const dy = !!b.dataset.dongy;
    if (!confirm(dy ? `Cho máy ${viecDy} trên HRM — tuần ${dm(tu)}?` : 'Hoàn lại việc này? Máy ở quán sẽ xoá phiếu / gỡ lịch trên HRM rồi tính lại lương.')) return;
    b.disabled = true;
    try {
      if (dy) await rpc('app_hrm_so_dong_y', { p_tu: tu, p_moi: moi, p_xoa: xoa.map((x) => Number(x.id)) });
      else await rpc('app_hrm_so_hoan', { p_id: Number(b.dataset.hoan) });
      await veMay(el, tu);
    } catch (err) { b.disabled = false; alert(err?.message || err); }
  };
}

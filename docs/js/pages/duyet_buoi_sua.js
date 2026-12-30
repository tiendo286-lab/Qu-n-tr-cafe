// KHUNG SỬA của tab Duyệt theo buổi (anh Tiến duyệt 30/11/2026, tệp 229): mở ngay dưới tên, đủ Đi làm / Nghỉ làm / Đổi cơ sở + lý do, nhiều người thay, x2, giờ, Bỏ khỏi ca, Lưu, Lưu và duyệt.
// KHÔNG có đường lưu mới: nhân sự = saveStaff (app_ca_recon_save / _direct), lý do nghỉ = app_cv_save_one (ca đã duyệt: app_cv_approve đủ dòng), duyệt = app_cv_approve.
// Đổi cơ sở, vẫn đi làm = MỘT lần gọi app_cv_doi_lam (tệp 237): lưu cả hai quán, hỏng thì không đổi gì; máy chủ tự nhận là chuyển quán (tệp 228).
import { can } from '../app.js?v=2026.12.30.1';
import { rpc } from '../sb.js?v=2026.12.30.1';
import { loadHelpers, pickedId, pickerHtml, wirePicker } from '../chon_nguoi_ca.js?v=2026.12.30.1';
import { dmy } from '../tien.js?v=2026.12.30.1';
import { html, str } from '../ui.js?v=2026.12.30.1';
import { staffPayload } from '../doi_soat_moi_tinh.js?v=2026.12.30.1';
import { isW, saveStaff } from '../sua_nhan_su.js?v=2026.12.30.1';
import { cvKem } from '../nghi_thay.js?v=2026.12.30.1';
import { lyDoX2 } from '../x2_ly_do_tinh.js?v=2026.12.30.1';   // 30/12: x2 luôn có lý do (web tự ghi)

const LY = [['tu_tim', 'Tự tìm người thay'], ['nho_ql', 'Nhờ QL tìm (trừ cả ca)'], ['ma_chay', 'QL cho nghỉ'], ['bo_ca', 'Bỏ ca (phạt 200k)']];
// 30/12 (anh Tiến): "Nghỉ hẳn" chỉ ở chỗ chọn Nghỉ làm thường (không ở Đổi cơ sở / đổi lịch), cho người có quyền Quản lý nhân viên.
const LY_NH = (r0) => [...LY, ...(can('quan_ly_nhan_vien') || r0 === 'nghi_han' ? [['nghi_han', 'Nghỉ hẳn (nghỉ việc)']] : [])];
const hm = (x) => (x ? String(x).slice(0, 5) : '');
const ph = (t) => (/^\d\d:\d\d/.test(t || '') ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null);
// số phút làm; ca Tối về tới 02:00 là hợp lệ
const phut = (i, o, sh) => { const a = ph(i), b = ph(o); if (a == null || b == null) return 0; return b > a ? b - a : sh === 'Tối' && b <= 120 && b !== a ? b + 1440 - a : 0; };
const tron = (p) => Math.round(p / 60 * 100) / 100;
// giờ làm máy chủ đã tính (FULL TIME nằm hai phiếu thì đã chia, tệp 237)
const gioNg = (C, id) => [...(C?.people || []), ...(C?.workers || [])].find((x) => String(x.employee_id) === String(id))?.hours;
const keep = (x) => ({ absent_id: x.absent_id, reason: x.reason, helper_id: x.helper_id, helper_name: x.helper_name || null, hours: x.hours, x2: !!x.x2, note: x.note || null });

export const SUA_CSS = `.cv-a.dbs-an,.cv-e.dbs-an{display:none!important}.dbs{border:2px solid var(--primary);border-radius:12px;background:var(--card);color:var(--ink);padding:10px;display:flex;flex-direction:column;gap:10px;min-width:0;font-weight:400;font-size:14px}
.dbs h4{margin:0;font-size:15px}.dbs-hd{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:baseline}.dbs-hd [data-dong]{margin-left:auto}
.dbs-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.dbs-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.dbs-2 .input,.dbs .field .input{width:100%;min-width:0}
.dbs-b{border:2px solid var(--line);background:var(--card);border-radius:10px;min-height:46px;font:inherit;font-weight:700;cursor:pointer;padding:4px;color:var(--ink)}
.dbs-b.g[aria-pressed="true"]{background:#dcfce7;border-color:#166534;color:#166534}.dbs-b.r[aria-pressed="true"]{background:#fee2e2;border-color:#b91c1c;color:#b91c1c}.dbs-b.b[aria-pressed="true"]{background:#dbe7f3;border-color:#1e4468;color:#1e4468}
.dbs-l{display:flex;flex-wrap:wrap;gap:6px}.dbs-h{border:1px solid var(--line);border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px}.dbs-kq{background:var(--caramel-soft);border-radius:8px;padding:6px 10px}
.dbs-e{background:#fee2e2;color:#b91c1c;border-radius:8px;padding:6px 10px;font-weight:600;overflow-wrap:anywhere}.dbs-f{display:flex;flex-wrap:wrap;gap:8px}.dbs-f [data-luu=""]{margin-left:auto}.dbs .cv-x2{min-height:30px}`;

// ctx: list, stOpen(rid), flashNow, isOwner, bname, mvOf, hrs, dbx(rid, date), roster(date), xong(ids, date)
export function taoKhung(ctx) {
  let P = null, D = null, O = null;   // khung đang mở, dữ liệu đang điền, ô dưới tên đang ẩn (01/12: mở khung thì ẩn, đóng thì hiện lại, lựa chọn còn nguyên)
  const dong = () => { P?.remove(); P = null; D = null; O?.classList.remove('dbs-an'); O = null; };
  const ca = () => ({ i: hm(D.db?.ca_in), o: hm(D.db?.ca_out) });
  const ten = (z) => `${z.code ? z.code + ' – ' : ''}${z.name || 'NV ' + (z.employee_id ?? z.id)}`;
  const khac = () => ctx.roster(D.date).filter((x) => x.shift === D.R.shift && x.report_id !== D.rid);
  const nghiMoi = () => D.w === '0' && D.z && isW(D.z);
  // Tệp 231 — đổi lịch rồi nghỉ nhờ người thay: người đang nghỉ ở đây (A) đổi lịch với người có lịch quán kia nhưng đang làm ngoài lịch ở đây (C); A nghỉ ở quán kia, người thay là người đang làm ở quán kia.
  const laC = (x) => !!D.z && !isW(D.z) && x.source === 'lich' && !x.worked && (D.R.staff || []).some((s) => Number(s.employee_id) === x.employee_id && s.source === 'ho_tro' && isW(s));
  const voiC = () => (D.toi && D.voi ? khac().find((x) => x.branch_id === D.toi && String(x.employee_id) === D.voi && laC(x)) || null : null);
  // Tệp 232 — đổi cơ sở giữ nguyên trạng thái: A nghỉ ở phiếu ĐẾN. Mở từ quán đi (nút Đổi cơ sở), hoặc từ quán đến khi A đã bị ghi đổi cơ sở sang đây rồi bấm Nghỉ làm (vao).
  const vao = () => D.w === '0' && D.mv?.dir === 'vao';
  const phieuDi = () => khac().find((x) => x.employee_id === D.eid && x.source === 'lich' && !x.worked) || null;
  const ridDi = () => (vao() ? phieuDi()?.report_id || null : D.rid), ridKia = () => (vao() ? D.rid : khac().find((x) => x.branch_id === D.toi)?.report_id || null);
  const bDi = () => (vao() ? phieuDi()?.branch_id : D.R.branch_id), bDen = () => (vao() ? D.R.branch_id : D.toi);
  const lamKia = () => ctx.roster(D.date).filter((x) => x.shift === D.R.shift && x.report_id === ridKia() && x.worked && String(x.employee_id) !== D.voi && x.employee_id !== D.eid).sort((a, b) => (a.source === 'ho_tro' ? 0 : 1) - (b.source === 'ho_tro' ? 0 : 1));
  const dongCu = () => ((vao() ? D.caDi : D.C)?.rows || []).filter((x) => x.absent_id === D.eid);   // dòng nghỉ đang lưu ở quán đi
  // Ca quán kia: dòng đã lưu (giữ x2 đang có của người thay) và ai là người đổi cơ sở (máy chủ không cho x2). Chưa đọc được thì không cho lưu.
  const mvKia = (id) => !!D.caK && (D.caK.moved || []).map(Number).includes(Number(id));
  const x2Kia = (id) => !!D.caK && !mvKia(id) && (D.caK.rows || []).some((x) => Number(x.helper_id) === Number(id) && x.x2);
  const taiKia = async () => { const d = D, rid2 = ridKia(); if (!rid2 || d.ridK === rid2) return; d.caK = null; const C2 = await rpc('app_cv_get', { p_id: rid2 }).catch(() => null); if (D !== d || !C2 || ridKia() !== rid2) return; d.ridK = rid2; d.caK = C2; d.dx2 = x2Kia(d.dh); };
  const vaoNghi = async () => { const d = D; if (voiC() && !d.r) d.r = 'tu_tim'; if (!d.why.trim()) d.why = 'Quản lý sửa lịch';
    if (vao() && !d.caDi && ridDi()) { const c = await rpc('app_cv_get', { p_id: ridDi() }).catch(() => null); if (D !== d) return; d.caDi = c; const x = dongCu()[0]; if (!d.r && x && x.reason !== 'doi_ca') d.r = x.reason; }
    await taiKia(); if (D !== d) return;
    const L = lamKia(), ban = new Set((d.caK?.rows || []).filter((x) => x.absent_id && x.absent_id !== d.eid && x.helper_id).map((x) => Number(x.helper_id)));   // người đã làm thay cho người khác thì không chọn sẵn
    if (!L.some((x) => String(x.employee_id) === d.dh)) d.dh = String(L.find((x) => x.source === 'ho_tro' && !ban.has(x.employee_id) && !mvKia(x.employee_id))?.employee_id || '');
    d.dx2 = x2Kia(d.dh); };

  async function mo(rid, date, btn, f) {
    if (D?.busy) return;
    const cu = D?.key, key = `${rid}:${f.eid || '+'}`; dong(); if (cu === key && !f.opt) return;
    btn.disabled = true; const R = await ctx.stOpen(rid); let C = null, H = null;
    if (R) try { [C, H] = await Promise.all([rpc('app_cv_get', { p_id: rid }), loadHelpers().catch(() => null)]); } catch (e) { ctx.flashNow(e.message || String(e), 'error'); }
    if (btn.isConnected) btn.disabled = false;
    if (!R || !C || !btn.isConnected) return;
    if (!C.open) { ctx.flashNow('Tháng này đã chốt bảng công, chỉ xem. Chủ mở lại ở Chốt tháng › Đối soát lương HRM.', 'error'); return; }
    const z = f.eid ? (R.staff || []).find((x) => Number(x.employee_id) === f.eid) : null;
    if (f.eid && !z) { ctx.flashNow('Không thấy người này trong ca (tải lại trang).', 'error'); return; }
    const db = ctx.dbx(rid, date) || {}, ref = (R.staff || []).find((x) => isW(x) && x.time_in && x.time_out) || {}, i0 = hm(db.ca_in) || hm(ref.time_in), o0 = hm(db.ca_out) || hm(ref.time_out);
    const mine = C.rows.filter((x) => f.eid && x.absent_id === f.eid), lam = z ? C.rows.find((x) => x.helper_id === f.eid) : null, mv = f.eid ? ctx.mvOf(rid, f.eid, date) : null;
    D = { key, rid, eid: f.eid || null, date, R, C, H, z, db, i0, o0, mv, w: f.opt?.w || (!z || isW(z) ? '1' : mv?.dir === 'ra' ? '2' : '0'), toi: f.opt?.toi || null, voi: f.opt?.voi ? String(f.opt.voi) : '', kia: f.opt?.kia || '', dh: f.opt?.h ? String(f.opt.h) : '', dx2: false, hoi: false, caDi: null, i: f.opt?.i || hm(z?.time_in) || i0, o: f.opt?.o || hm(z?.time_out) || o0,   /* 10/12: opt.i / opt.o / opt.why = điền sẵn theo chấm công HRM (trang Đối soát lương HRM) */
      r: mine[0]?.reason && mine[0].reason !== 'doi_ca' ? mine[0].reason : '', hs: mine.filter((x) => x.helper_id || x.helper_name).map((x) => ({ v: x.helper_id ? String(x.helper_id) : 'ngoai', n: x.helper_id ? '' : x.helper_name || '', g: x.hours ?? '', i: i0, o: o0, x2: !!x.x2 })),
      cho: lam?.absent_id ? String(lam.absent_id) : '', x2: !!lam?.x2, abs: z?.absent_reason || '', note: z?.note || '', why: f.opt?.why || '', err: '', busy: false };
    if (!D.hs.length) D.hs.push({ v: '', n: '', g: '', i: i0, o: o0, x2: false });
    D.goc = JSON.stringify([D.r, D.hs, D.cho, D.x2]);
    D.r0 = D.r;
    // 01/12: ô dưới tên đang chọn dở thì điền sang khung (D.goc vẫn là bản đã lưu, nên bấm Lưu là lưu). Không chọn dở thì khung như cũ.
    if (f.dien && 'x' in f.dien) D.x2 = f.dien.x; else if (f.dien) { D.r = f.dien.r === 'doi_ca' ? '' : f.dien.r; D.hs = f.dien.hs.map((h) => ({ v: h.v, n: h.n, g: h.tu ? gioNg(C, h.v) ?? h.g : h.g, i: i0, o: o0, x2: h.x })); }
    if (D.w === '2' && D.toi) { if (!D.kia || (D.voi && !voiC())) { D.kia = isW(D.z) ? 'lam' : 'nghi'; if (!voiC()) D.voi = ''; } if (D.kia === 'nghi') { const d = D; await vaoNghi(); if (D !== d || !btn.isConnected) return; } }
    P = document.createElement('div'); P.className = 'dbs'; P.dataset.key = key;
    const row = f.eid ? btn.closest('.x2p-col')?.querySelector(`.x2p-pp[data-emp="${f.eid}"]`) : btn.closest('.x2p-colfoot');
    let sau = row || btn.closest('.x2p-col').lastElementChild; if (f.eid && sau.nextElementSibling?.matches('.cv-a, .cv-e')) sau = sau.nextElementSibling;   // ô xử lý của người đó vẫn đứng ngay dưới tên
    sau.after(P); if (f.eid && sau.matches('.cv-a, .cv-e')) { O = sau; O.classList.add('dbs-an'); }
    P.addEventListener('click', bam); P.addEventListener('input', go); P.addEventListener('change', doi);
    ve(); P.scrollIntoView({ block: 'nearest' });
  }

  function ve() {
    const { R, z } = D, them = !D.eid, w = D.w, lich = z && (z.source || 'lich') === 'lich', p = phut(D.i, D.o, R.shift), lam = (R.staff || []).filter((x) => isW(x) && Number(x.employee_id) !== D.eid);
    const opt = (v, t, cur) => html`<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${t}</option>`;
    const trong = new Set((R.staff || []).map((x) => Number(x.employee_id))), moi = (D.H?.active || []).filter((e) => !trong.has(Number(e.id)));
    const gioO = html`<div class="dbs-2"><label class="field"><span>Giờ đến</span><input class="input" type="time" data-k="i" value="${D.i}"></label><label class="field"><span>Giờ về</span><input class="input" type="time" data-k="o" value="${D.o}"></label></div>
      <div class="dbs-l" style="align-items:center">${ca().i ? html`<button type="button" class="x2p-chip" data-gc>Đúng giờ ca ${ca().i}–${ca().o}</button>` : ''}<span class="st-meta" data-gio>${p ? `${ctx.hrs(tron(p))} giờ` : 'Giờ về phải sau giờ đến'}</span></div>`;
    const nghiCa = D.C.people.filter((x) => x.kind === 'nghi' && x.employee_id !== D.eid);
    const thay = html`<label class="field"><span>Làm thay cho</span><select class="input" data-k="cho"><option value="">Không thay ai (làm hộ do quản lý yêu cầu)</option>${nghiCa.map((x) => opt(x.employee_id, `${x.code} – ${x.name}${D.C.rows.some((y) => y.absent_id === x.employee_id) ? '' : ' (chưa có lý do nghỉ)'}`, D.cho))}</select></label>
      <label class="cv-x2" data-x2ly="${(() => { const c = nghiCa.find((x) => String(x.employee_id) === String(D.cho)); return lyDoX2({ nghi: c?.name || '', ly: c ? D.C.rows.find((y) => y.absent_id === c.employee_id)?.reason || '' : '' }); })()}"><input type="checkbox" class="check" data-k="x2" ${D.x2 ? 'checked' : ''}> x2 ca này</label>`;
    const nguoiThay = html`${D.hs.map((h, k) => { const co = h.v && h.v !== 'ngoai' && trong.has(Number(h.v)), newH = h.v && h.v !== 'ngoai' && !co;
      return html`<div class="dbs-h"><label class="field"><span>Người làm thay${D.hs.length > 1 ? ` ${k + 1}` : ''}</span><select class="input" data-k="hv" data-i="${k}"><option value="">— Không có người làm thay —</option>
        <optgroup label="Đang làm ở ca này">${lam.map((x) => opt(x.employee_id, ten(x), h.v))}</optgroup>${moi.length ? html`<optgroup label="Thêm người vào ca">${moi.map((e) => opt(e.id, ten(e), h.v))}</optgroup>` : ''}${opt('ngoai', 'Người ngoài quán…', h.v)}</select></label>
        ${h.v === 'ngoai' ? html`<input class="input" data-k="hn" data-i="${k}" placeholder="Tên người ngoài quán" value="${h.n}" aria-label="Tên người ngoài quán">` : ''}
        ${newH ? html`<div class="dbs-2"><label class="field"><span>Từ</span><input class="input" type="time" data-k="hi" data-i="${k}" value="${h.i}"></label><label class="field"><span>Đến</span><input class="input" type="time" data-k="ho" data-i="${k}" value="${h.o}"></label></div>` : h.v ? html`<label class="field"><span>Số giờ làm thay</span><input class="input" type="number" min="0" max="24" step="0.25" data-k="hg" data-i="${k}" value="${h.g}"></label>` : ''}
        ${h.v ? html`<label class="cv-x2" data-x2ly="${lyDoX2({ nghi: z?.name || '', ly: D.r })}"><input type="checkbox" class="check" data-k="hx" data-i="${k}" ${h.x2 ? 'checked' : ''}> x2 cho người này</label>` : ''}${k ? html`<button type="button" class="btn sm secondary" data-hbo="${k}" style="align-self:flex-start">Bỏ người thay này</button>` : ''}</div>`; })}
      ${D.hs[D.hs.length - 1].v ? html`<div><button type="button" class="btn sm secondary" data-hthem>+ Thêm người thay</button></div>` : ''}`;
    const gioLich = D.C.gio_lich?.[D.eid] ?? (D.db.ca_in ? tron(phut(ca().i, ca().o, R.shift)) : null);
    const kq = { tu_tim: 'Không trừ giờ của người nghỉ.', nho_ql: `Trừ ${gioLich != null ? `${ctx.hrs(gioLich)} giờ, ` : ''}cả ca theo lịch, kể cả khi không có người thay.`, ma_chay: 'Không trừ lương.', bo_ca: 'Phạt 200.000đ người nghỉ. Người nhận ca vẫn chọn được x2.', nghi_han: `Nghỉ việc luôn: khi ca được duyệt, ${z?.name || 'người này'} thành Ngừng làm từ ${dmy(D.date)} (khoá tài khoản, không còn trong order / xếp lịch mới). Tiền ca này (phạt / trừ / không) Chủ chọn sau ở Đối soát lương HRM. Người nhận ca vẫn chọn được x2.` }[D.r];
    const quan = [...new Map(khac().map((x) => [x.branch_id, x.report_id])).entries()].sort((a, b) => a[0] - b[0]);
    const C0 = voiC(), B2 = D.toi ? ctx.bname(D.toi) : '';
    // Nghỉ ở quán đến: lý do + người làm thay đang làm ở đó + x2; nói rõ ai bị trừ, ai được x2, ở quán nào.
    const cuR = dongCu(), truCu = cuR.reduce((t, x) => t + Number(x.deduct_hours || 0), 0), phatCu = cuR.some((x) => Number(x.fine) > 0), lyTen = (k) => (LY.find(([x]) => x === k) || [])[1]?.replace(/ \(.*\)$/, '') || '';
    const nghiKia = () => { const L = lamKia(), B3 = ctx.bname(bDen()), A3 = bDi() ? ctx.bname(bDi()) : '', h = L.find((x) => String(x.employee_id) === D.dh), gl = D.db.ca_in ? tron(phut(ca().i, ca().o, R.shift)) : null;
      const giu = D.r === 'nho_ql' && cuR.length && cuR[0].reason === 'nho_ql' && (vao() ? D.caDi : D.C)?.ok_at && !C0, gT = giu ? truCu : gl, gh = h ? gioNg(D.caK, D.dh) ?? tron(phut(hm(h.time_in), hm(h.time_out), R.shift)) : 0;
      const kqA = { tu_tim: 'Không trừ giờ.', nho_ql: `Trừ ${gT != null ? `${ctx.hrs(gT)} giờ ` : ''}ở ${B3}${giu ? ' (giữ như đã duyệt).' : ', cả ca theo lịch, kể cả khi không có người thay.'}`, ma_chay: 'Không trừ lương.', bo_ca: 'Phạt 200.000đ người nghỉ.' }[D.r] || 'Chưa chọn lý do: lưu được, ca thành Cần xử lý.';
      const thayCu = cuR.filter((x) => (x.helper_id || x.helper_name) && !(C0 && x.helper_id === C0.employee_id));
      return html`<div class="st-meta">Lý do nghỉ</div><div class="dbs-l">${LY.map(([k, l]) => html`<button type="button" class="x2p-chip ${k === 'bo_ca' ? 'bad' : ''} ${D.r === k ? 'on' : ''}" data-ly="${k}">${l}</button>`)}</div>
        <label class="field"><span>Người làm thay (đang làm ở ${B3})</span><select class="input" data-k="dh">${L.map((x) => opt(x.employee_id, `${x.code} – ${x.name}${x.source === 'ho_tro' ? ' (ngoài lịch)' : ''}`, D.dh))}${opt('', '— Không có người làm thay —', D.dh)}</select></label>
        ${h && mvKia(h.employee_id) ? html`<div class="st-meta">${h.name} là người đổi cơ sở nên không x2.</div>` : h ? html`<label class="cv-x2" data-x2ly="${lyDoX2({ nghi: z?.name || '', ly: D.r })}"><input type="checkbox" class="check" data-k="dx2" ${D.dx2 ? 'checked' : ''}> x2 cho ${h.name}</label>` : ''}
        <div class="dbs-kq" data-kq><div><b>${ten(z)}:</b> lịch về ${B3}, ${isW(z) ? 'nghỉ' : 'vẫn nghỉ'}${D.r ? ` (${lyTen(D.r)})` : ''}. ${kqA}</div>${C0 ? html`<div><b>${ten(C0)}:</b> lịch về ${ctx.bname(R.branch_id)}, đi làm như bình thường. Không nghỉ, không trừ, không x2.</div>` : ''}
          ${thayCu.map((x) => html`<div><b>${x.helper || x.helper_name}</b> đang làm hộ ở ${A3}: thành làm hộ do quản lý yêu cầu, ${x.x2 ? `giữ x2 ${ctx.hrs(x.hours)} giờ` : 'lương thường'}.</div>`)}
          ${h ? (D.r ? html`<div><b>${ten(h)}:</b> nhận ca từ ${z.name || ten(z)} ở ${B3}, <b>${D.dx2 && !mvKia(h.employee_id) ? `x2 ${ctx.hrs(gh)} giờ` : 'lương thường'}</b>.</div>` : html`<div>Chưa chọn lý do nên chưa ghi người làm thay.</div>`) : ''}</div>`; };
    const nutKia = () => html`<div class="st-meta">Ở ${B2}, ${ten(z)}</div><div class="dbs-2"><button type="button" class="dbs-b g" data-o="lam" aria-pressed="${D.kia === 'lam'}">✓ ${isW(z) ? 'Vẫn đi làm' : 'Có đi làm'}</button><button type="button" class="dbs-b r" data-o="nghi" aria-pressed="${D.kia === 'nghi'}">✗ ${isW(z) ? 'Nghỉ, nhờ người làm thay' : 'Vẫn nghỉ'}</button></div>`;
    const doiCs = lich ? (D.mv?.dir === 'ra' && !D.toi ? html`<div class="dbs-kq">Đang là đổi cơ sở sang <b>${D.mv.other}</b>: không tính nghỉ, không trừ, khỏi duyệt. Muốn đổi lại thì sửa ở cột ${D.mv.other}.</div>`
      : !quan.length ? html`<div class="dbs-kq">Chưa có quán nào khác chốt ca này. Khi quán kia chốt và có tên người này, web tự nhận là đổi cơ sở.</div>` : html`<div class="st-meta">Đổi sang cơ sở nào</div><div class="dbs-l">${quan.map(([b]) => html`<button type="button" class="x2p-chip ${D.toi === b ? 'on' : ''}" data-toi="${b}">${ctx.bname(b)}</button>`)}</div>
        ${D.toi ? html`${nutKia()}
          ${D.voiMo || D.voi || khac().some((x) => x.branch_id === D.toi && laC(x)) ? html`<label class="field"><span>Đổi với ai ở ${B2} (nếu hai người đổi cho nhau)</span><select class="input" data-k="voi"><option value="">Không đổi với ai</option>${khac().filter((x) => x.branch_id === D.toi && x.source === 'lich' && x.employee_id !== D.eid && (laC(x) || (x.worked && D.kia !== 'nghi' && !ctx.mvOf(x.report_id, x.employee_id, D.date)))).map((x) => opt(x.employee_id, `${x.code} – ${x.name}${laC(x) ? ` (đang làm ở ${ctx.bname(R.branch_id)})` : ''}`, D.voi))}</select></label>` : html`<button type="button" class="btn sm secondary" data-voimo style="align-self:flex-start">Đổi cho nhau với một người ở ${B2}?</button>`}
          ${D.kia === 'nghi' ? (C0 ? nghiKia() : html`<div class="st-meta">${D.r && lyTen(D.r) ? `Giữ lý do ${lyTen(D.r)}. Lưu xong, chọn người làm thay, x2 (hoặc đổi lý do)` : 'Lưu xong, chọn lý do nghỉ, người làm thay, x2'} ngay dưới tên ở cột ${B2}.</div>`) : html`${gioO}<div class="dbs-kq">${ten(z)} sang ${B2} làm ${D.i}–${D.o}${D.voi ? `; người đổi sang ${ctx.bname(D.R.branch_id)} làm ${D.i0}–${D.o0}` : ''}. <b>Không tính nghỉ, không trừ giờ, không x2, khỏi duyệt.</b></div>`}` : ''}`) : '';
    if (D.hoi) { const q = D.mv?.other || 'quán cũ';
      P.innerHTML = str(html`<div class="dbs-hd"><h4>${ten(z)}</h4><span class="st-meta">${dmy(D.date)} · Ca ${R.shift} · ${ctx.bname(R.branch_id)}</span></div>
        <div class="dbs-kq"><b>Bỏ ${z.name || ten(z)} khỏi ${ctx.bname(R.branch_id)}?</b><div>Người này có lịch ở <b>${q}</b> và được đổi sang đây. Bỏ xong, ở ${q} sẽ hiện <b>nghỉ, chưa có lý do</b>, phải chọn lại.</div><div>Nếu là nghỉ và có người làm hộ thì bấm <b>Nghỉ làm</b>, không cần bỏ.</div></div>
        <label class="field"><span>Lý do sửa (bắt buộc khi đổi nhân sự)</span><input class="input" data-k="why" value="${D.why}" autocomplete="off"></label>
        <div class="dbs-e" role="alert" ${D.err ? '' : 'hidden'}>${D.err}</div>
        <div class="dbs-f"><button type="button" class="btn sm secondary" data-hoi="thoi">Thôi</button><button type="button" class="btn sm secondary danger" data-hoi="bo">Bỏ, rồi chọn lý do ở ${q}</button><button type="button" class="btn sm" data-hoi="nghi">Nghỉ làm, chọn người làm hộ</button></div>`);
      return; }
    const n = D.db.need != null ? (D.db.co || []).length : null, co0 = z && isW(z), n2 = n == null ? null : n + (them || (w === '1' && z && !co0) ? 1 : 0) - (w !== '1' && co0 ? 1 : 0) + (w === '0' ? D.hs.filter((h) => h.v && h.v !== 'ngoai' && !trong.has(Number(h.v))).length : 0) + (w === '2' && D.voi && D.toi && !C0 ? 1 : 0);
    const duoc = ctx.isOwner && ((w === '0' && (!vao() || !!D.r)) || (w === '1' && (them || !lich) && D.cho) || (w === '2' && D.kia === 'nghi' && !!C0));   // 30/12: không đổi cho nhau → lý do / người thay / x2 chọn ở bảng sau khi lưu (khung gọn), nên không có "Lưu và duyệt"
    P.innerHTML = str(html`<div class="dbs-hd"><h4>${them ? 'Thêm người vào ca' : ten(z)}</h4><span class="st-meta">${dmy(D.date)} · Ca ${R.shift} · ${ctx.bname(R.branch_id)}</span><button type="button" class="btn sm secondary" data-dong>Đóng</button></div>
      ${them ? html`<form class="stack" data-pick style="gap:8px">${pickerHtml()}</form>` : html`<div class="${lich ? 'dbs-3' : 'dbs-2'}"><button type="button" class="dbs-b g" data-w="1" aria-pressed="${w === '1'}">✓ Đi làm</button><button type="button" class="dbs-b r" data-w="0" aria-pressed="${w === '0'}">✗ Nghỉ làm</button>${lich ? html`<button type="button" class="dbs-b b" data-w="2" aria-pressed="${w === '2'}">⇄ Đổi cơ sở</button>` : ''}</div>`}
      ${w === '1' ? html`${gioO}${them || (!lich && D.mv?.dir !== 'vao') ? thay : ''}` : ''}
      ${w === '0' ? (vao() ? html`<div class="dbs-kq">Lịch đang ở <b>${D.mv.other}</b>. Chọn Nghỉ làm thì lịch đổi sang <b>${ctx.bname(R.branch_id)}</b> và nghỉ ở ${ctx.bname(R.branch_id)}.</div>${nghiKia()}` : !lich ? html`<div class="dbs-kq">Người này không có trong lịch của ca. Không làm thì bấm Bỏ khỏi ca.</div>` : D.mv?.dir === 'ra' ? html`<div class="dbs-kq">Người này đang làm ở ${D.mv.other} cùng buổi nên được tính là đổi cơ sở, không phải chọn lý do nghỉ.</div>`
        : html`<div class="st-meta">Lý do nghỉ</div><div class="dbs-l">${LY_NH(D.r).map(([k, l]) => html`<button type="button" class="x2p-chip ${k === 'bo_ca' ? 'bad' : k === 'nghi_han' ? 'nh' : ''} ${D.r === k ? 'on' : ''}" data-ly="${k}">${l}</button>`)}</div>${nguoiThay}${kq ? html`<div class="dbs-kq">${kq}</div>` : ''}`) : ''}
      ${w === '2' ? doiCs : ''}
      ${n2 != null && w !== '2' ? html`<div class="st-meta">Định biên ca này: ${n} / ${D.db.need} người${n2 !== n ? html` → sau khi lưu <b>${n2} / ${D.db.need}</b>${n2 < D.db.need ? `, thiếu ${D.db.need - n2}` : n2 > D.db.need ? `, thừa ${n2 - D.db.need}` : ''}` : ''}</div>` : ''}
      ${w === '2' || vao() ? '' : html`<label class="field"><span>Ghi chú</span><input class="input" data-k="${w === '0' ? 'abs' : 'note'}" value="${w === '0' ? D.abs : D.note}" autocomplete="off"></label>`}
      ${w === '2' ? '' : html`<label class="field"><span>Lý do sửa (bắt buộc khi đổi nhân sự)</span><input class="input" data-k="why" value="${D.why}" autocomplete="off"></label>`}
      ${R.direct ? html`<div class="st-meta">Ca đã Hoàn thành đối soát: sửa thẳng, ca vẫn Hoàn thành, nhật ký ghi lý do.</div>` : (R.checks || {}).nhan_su ? html`<div class="st-meta">Nhân sự của ca này đã được duyệt, sửa xong web tự duyệt lại phần Nhân sự.</div>` : ''}
      <div class="dbs-e" role="alert" ${D.err ? '' : 'hidden'}>${D.err}</div>
      <div class="dbs-f">${!them && !lich ? html`<button type="button" class="btn sm secondary danger" data-bo>Bỏ khỏi ca</button>` : ''}<button type="button" class="btn sm secondary" data-luu="">Lưu</button>${duoc ? html`<button type="button" class="btn sm" data-luu="duyet">Lưu và duyệt</button>` : ''}</div>`);
    if (them) { const f = P.querySelector('[data-pick]'); wirePicker(f, D.H || { active: [], former: [], outside: [] }, trong, R.branch_id); if (D.pick) { for (const [k, v] of Object.entries(D.pick)) if (f.elements[k]) { f.elements[k].value = v; f.elements[k].dispatchEvent(new Event('change')); } } f.addEventListener('submit', (e) => e.preventDefault()); }
  }
  const nhoPick = () => { const f = P?.querySelector('[data-pick]'); if (f) D.pick = { loai: f.elements.loai.value, emp: f.elements.emp.value, ngoai_ten: f.elements.ngoai_ten.value, ngoai_sdt: f.elements.ngoai_sdt.value }; };
  const loi = (t) => { D.err = t; const e = P.querySelector('.dbs-e'); if (e) { e.textContent = t; e.hidden = !t; } };
  function go(e) {
    const k = e.target.dataset.k; if (!k || !D) return; const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value, h = D.hs[Number(e.target.dataset.i)];
    if (k === 'hv') h.v = v; else if (k === 'hn') h.n = v; else if (k === 'hg') h.g = v; else if (k === 'hi') h.i = v; else if (k === 'ho') h.o = v; else if (k === 'hx') h.x2 = v; else D[k] = v;
    if (D.err) loi(''); const g = P.querySelector('[data-gio]'); if (g && (k === 'i' || k === 'o')) { const p = phut(D.i, D.o, D.R.shift); g.textContent = p ? `${ctx.hrs(tron(p))} giờ` : 'Giờ về phải sau giờ đến'; }
  }
  function doi(e) {
    e.stopPropagation(); const k = e.target.dataset.k; if (!D || !['hv', 'cho', 'voi', 'dh'].includes(k)) return;
    if (k === 'dh') D.dx2 = x2Kia(D.dh);
    if (k === 'hv') { const h = D.hs[Number(e.target.dataset.i)], x = (D.R.staff || []).find((y) => String(y.employee_id) === h.v); if (x) h.g = gioNg(D.C, h.v) ?? tron(phut(hm(x.time_in), hm(x.time_out), D.R.shift)); else if (h.v === 'ngoai') h.g = tron(phut(D.i0, D.o0, D.R.shift)); }
    nhoPick(); if (k === 'voi' && D.kia === 'nghi') { const d = D; vaoNghi().then(() => { if (D === d) ve(); }); } ve();
  }
  async function bam(e) {
    const b = e.target.closest('button'); if (!b || !D || D.busy) return; e.stopPropagation(); const s = b.dataset;
    if ('dong' in s) { dong(); return; }
    if ('bo' in s && D.mv?.dir === 'vao') { D.hoi = true; D.err = ''; ve(); return; }   // người đã đổi cơ sở sang đây: hỏi lại, chưa ghi gì
    if (s.hoi === 'bo') { await luu('bo'); return; }
    if ('luu' in s || 'bo' in s) { await luu('bo' in s ? 'bo' : s.luu); return; }
    const cho = async () => { const d = D; b.disabled = true; await vaoNghi(); return D === d; };
    if (s.hoi) { D.hoi = false; if (s.hoi === 'nghi') { D.w = '0'; if (!(await cho())) return; } }
    else if (s.w) { D.w = s.w; if (vao() && !(await cho())) return; } else if (s.ly) D.r = D.r === s.ly ? '' : s.ly;
    else if (s.toi) { D.toi = D.toi === Number(s.toi) ? null : Number(s.toi); D.voi = ''; D.dh = ''; D.kia = D.toi ? (isW(D.z) ? 'lam' : 'nghi') : ''; if (D.kia === 'nghi' && !(await cho())) return; }
    else if (s.o) { D.kia = s.o; if (s.o === 'nghi') { if (D.voi && !voiC()) D.voi = ''; if (!(await cho())) return; } } else if ('gc' in s) { D.i = ca().i; D.o = ca().o; }
    else if ('voimo' in s) D.voiMo = true;
    else if ('hthem' in s) D.hs.push({ v: '', n: '', g: '', i: D.i0, o: D.o0, x2: false }); else if (s.hbo) D.hs.splice(Number(s.hbo), 1); else return;
    D.err = ''; nhoPick(); ve();
  }

  // Người này có làm ở quán KHÁC cùng ngày mà chồng giờ không (cùng quán: FULL TIME nằm hai phiếu nên để máy chủ xét)
  const trung = (eid, i, o, bo = []) => { const a = ph(i), b = a + phut(i, o, D.R.shift); const x = ctx.roster(D.date).find((y) => y.worked && y.employee_id === eid && y.branch_id !== D.R.branch_id && !bo.includes(y.report_id) && ph(y.time_in) != null && Math.min(b, ph(y.time_in) + phut(hm(y.time_in), hm(y.time_out), y.shift)) > Math.max(a, ph(y.time_in)));
    return x ? `${x.code} – ${x.name} đang ghi làm ở ${ctx.bname(x.branch_id)} ca ${x.shift} (${hm(x.time_in)}–${hm(x.time_out)}). Trùng giờ nên chưa lưu được, sửa bên đó trước.` : ''; };
  const ghi = (d) => { D.busy = d; P?.querySelectorAll('button').forEach((x) => { x.disabled = d; }); };

  async function luu(mode) {
    nhoPick(); loi(''); const d = D; let buoc = ''; const ids = [d.rid]; ghi(true);
    if (d.w === '2' && mode !== 'bo' && !d.why.trim()) d.why = 'Quản lý sửa lịch';   // anh Tiến 30/12: khung Đổi cơ sở gọn — không còn ô lý do sửa
    try {
      if (mode !== 'bo' && (vao() || (d.w === '2' && d.kia === 'nghi' && !voiC()))) { await doiNghi(d, ids, mode); return; }
      if (d.w === '2' && mode !== 'bo') {
        if (voiC()) { if (!d.kia) throw new Error(`Chọn ${ten(d.z)} có đi làm hay nghỉ ở ${ctx.bname(d.toi)}.`); if (d.kia === 'nghi') { await doiLich(d, ids, mode, (t) => { buoc = t; }); return; } }
        await doiCoSo(d, ids); return; }
      const them = !d.eid, lich = d.z && (d.z.source || 'lich') === 'lich', L0 = (d.R.staff || []).map(staffPayload), N = L0.map((x) => ({ ...x })), k = d.eid ? N.findIndex((x) => x.employee_id === d.eid) : -1;
      let eid = d.eid, why = d.why.trim();
      if (mode === 'bo') N.splice(k, 1);
      else if (d.w === '1') {
        if (!phut(d.i, d.o, d.R.shift)) throw new Error('Giờ về phải sau giờ đến.');
        if (them) { const f = P.querySelector('[data-pick]'); if (!f.elements.emp.value) throw new Error('Chọn người làm.'); if (!why) throw new Error('Ghi lý do sửa.');
          eid = await pickedId(f, new Set(N.map((x) => x.employee_id))); const t = trung(eid, d.i, d.o); if (t) throw new Error(t); N.push(staffPayload({ employee_id: eid, source: 'ho_tro', worked: 1, time_in: d.i, time_out: d.o, note: d.note })); }
        else { if (!isW(d.z) || hm(d.z.time_in) !== d.i || hm(d.z.time_out) !== d.o) { const t = trung(eid, d.i, d.o); if (t) throw new Error(t); Object.assign(N[k], { worked: true, time_in: d.i, time_out: d.o, absent_reason: null }); }
          N[k].note = d.note.trim() || null; }
        if (d.cho && !d.C.rows.some((y) => String(y.absent_id) === d.cho)) throw new Error('Người nghỉ này chưa có lý do. Chọn lý do nghỉ ở dòng người đó trước, rồi chọn người thay.');
      } else if (lich && d.mv?.dir !== 'ra') {
        if (!d.r) throw new Error('Chọn lý do nghỉ.');
        const hs = d.hs.filter((h) => h.v);
        if (new Set(hs.filter((h) => h.v !== 'ngoai').map((h) => h.v)).size < hs.filter((h) => h.v !== 'ngoai').length) throw new Error('Một người được chọn làm thay hai lần.');
        if (d.hs.some((h) => h.v === 'ngoai' && !h.n.trim())) throw new Error('Ghi tên người ngoài quán.');
        if (isW(d.z)) Object.assign(N[k], { worked: false, time_in: null, time_out: null, cash_paid: null, absent_reason: d.abs.trim() || (LY.find(([x]) => x === d.r) || [])[1] });
        else if (d.abs.trim() && d.abs.trim() !== (d.z.absent_reason || '')) N[k].absent_reason = d.abs.trim();
        for (const h of hs) if (h.v !== 'ngoai' && !N.some((x) => x.employee_id === Number(h.v))) { if (!phut(h.i, h.o, d.R.shift)) throw new Error('Giờ của người làm thay chưa đúng.'); const t = trung(Number(h.v), h.i, h.o); if (t) throw new Error(t); N.push(staffPayload({ employee_id: Number(h.v), source: 'ho_tro', worked: 1, time_in: h.i, time_out: h.o })); }
      } else throw new Error(lich ? 'Người này là đổi cơ sở, không có gì để lưu.' : 'Người ngoài lịch không làm thì bấm Bỏ khỏi ca.');
      const doiNs = JSON.stringify(L0) !== JSON.stringify(N), doiLd = them || d.goc !== JSON.stringify([d.r, d.hs, d.cho, d.x2]);
      if (doiNs && !why) throw new Error('Ghi lý do sửa.');
      if (!doiNs && !doiLd && mode !== 'duyet') throw new Error('Chưa đổi gì.');
      if (d.C?.ver && mode !== 'bo') { const C1 = await rpc('app_cv_get', { p_id: d.rid }); if (C1.ver && C1.ver !== d.C.ver) throw new Error(`Có người vừa sửa lúc ${String([C1.ok_at, C1.set_at].filter(Boolean).sort().pop() || '').slice(11, 16) || 'mới đây'} — tải lại trang rồi sửa tiếp.`); }   // tệp 254
      let kq = { msg: '', kind: 'info' };
      const boVao = mode === 'bo' && d.mv?.dir === 'vao' ? phieuDi() : null, R1 = boVao ? await ctx.stOpen(boVao.report_id) : null;   // bỏ người đã đổi cơ sở sang đây: quán cũ hiện Nghỉ, chưa có lý do
      if (boVao && !R1) throw new Error(`Chưa mở được ca của ${ctx.bname(boVao.branch_id)} nên chưa bỏ. Chưa đổi gì.`);
      if (doiNs) { kq = await saveStaff(d.R, N, why); buoc = 'Đã lưu nhân sự. '; }
      if (boVao) { const N1 = (R1.staff || []).map(staffPayload), x = N1.find((y) => y.employee_id === d.eid); ids.push(boVao.report_id);
        if (x && /^Đổi cơ sở/.test(x.absent_reason || '')) { x.absent_reason = 'Nghỉ'; await saveStaff(R1, N1, why); buoc += `Đã sửa ${ctx.bname(boVao.branch_id)}. `; } }
      if (mode !== 'bo' && (doiLd || doiNs)) { const t = await luuLyDo(d, eid); if (t) buoc += t; }
      let cuoi = '';
      if (mode === 'duyet') { const C = await rpc('app_cv_get', { p_id: d.rid });
        if (C.state === 'cho_duyet') { await rpc('app_cv_approve', { p_id: d.rid, p_items: cvKem(C.rows.map(keep), C.ver), p_note: '' }); cuoi = ' Đã duyệt ca, người nghỉ và người làm thay đã được báo.'; }
        else if (C.state === 'da_duyet') cuoi = doiNs || doiLd ? ' Đã duyệt ca.' : ' Không có gì thay đổi, ca đã duyệt từ trước.'; else cuoi = ' CHƯA duyệt: ca còn người chưa chọn lý do.'; }
      const loiNs = kq.kind === 'warn'; dong(); await ctx.xong(ids, d.date);
      if (boVao) cuoi = ` Ở ${ctx.bname(boVao.branch_id)} người này đang là nghỉ, chưa có lý do: chọn lý do ở đó.`;
      ctx.flashNow(`${kq.msg || (doiLd ? 'Đã lưu.' : '')}${cuoi}`.trim(), boVao || loiNs || cuoi.includes('CHƯA') ? 'warn' : 'info');
      if (boVao) ctx.moSua?.(boVao.report_id, d.eid, d.date, { w: '0' });
    } catch (e) { const t = e.message || String(e);
      if (buoc) { dong(); await ctx.xong(ids, d.date); ctx.flashNow(`${buoc}PHẦN CÒN LẠI CHƯA LƯU: ${t}`, 'error'); }
      else if (P) { ghi(false); loi(t); } else ctx.flashNow(t, 'error'); }
    finally { if (D === d) D.busy = false; }
  }

  // Lý do nghỉ + người thay (nghỉ), hoặc thay ai + x2 (người ngoài lịch). Ca đang duyệt thì duyệt lại với đủ các dòng.
  async function luuLyDo(d, eid) {
    const C = await rpc('app_cv_get', { p_id: d.rid }); let items = [], bo = (x) => false;   // eslint-disable-line no-unused-vars
    if (d.w === '0') {
      if (!C.people.some((x) => x.kind === 'nghi' && x.employee_id === eid)) return '';   // máy chủ nhận là đổi cơ sở
      if (d.r === 'nghi_han' && !confirm(`Nghỉ hẳn: khi ca được duyệt, người này sẽ NGỪNG LÀM từ ${dmy(d.date)}:\n\n• Tài khoản bị khoá ngay, không đăng nhập được nữa.\n• Không còn hiện trong order và xếp lịch mới; ca đã xếp sau ngày này hiện đỏ để thay người.\n• Tiền ca này (phạt / trừ / không) Chủ chọn sau ở Đối soát lương HRM.\n\nTiếp tục?`)) throw new Error('Chưa lưu — đã huỷ Nghỉ hẳn.');
      const hs = d.hs.filter((h) => h.v), mk = (h) => ({ absent_id: eid, reason: d.r, helper_id: h && h.v !== 'ngoai' ? Number(h.v) : null, helper_name: h?.v === 'ngoai' ? h.n.trim() : null,
        hours: h ? (h.v !== 'ngoai' && !(d.R.staff || []).some((x) => String(x.employee_id) === h.v) ? tron(phut(h.i, h.o, d.R.shift)) : h.g === '' ? null : h.g) : null, x2: !!h?.x2 });
      items = hs.length ? hs.map(mk) : [mk(null)]; const hid = items.map((i) => i.helper_id).filter(Boolean); bo = (x) => x.absent_id === eid || (x.absent_id === null && hid.includes(x.helper_id));
    } else {
      if (!C.people.some((x) => x.kind === 'ho_tro' && x.employee_id === eid)) return '';
      const cu = C.rows.find((x) => x.helper_id === eid), a = d.cho ? Number(d.cho) : null; if (cu && (cu.absent_id ?? null) === a && !!cu.x2 === d.x2) return '';
      const g = tron(phut(d.i, d.o, d.R.shift)), ly = a ? C.rows.find((x) => x.absent_id === a) : null;
      const nhom = (id) => C.rows.filter((x) => x.absent_id === id && x.helper_id !== eid && (x.helper_id || x.helper_name)).map(keep);
      if (cu?.absent_id && cu.absent_id !== a) { const con = nhom(cu.absent_id), L = con.length ? con : [{ ...keep(cu), helper_id: null, helper_name: null, hours: null, x2: false }]; if (C.state !== 'da_duyet') await rpc('app_cv_save_one', { p_id: d.rid, p_item: L }); else items.push(...L); }
      items.push(...(a ? [...nhom(a), { absent_id: a, reason: ly.reason, helper_id: eid, helper_name: null, hours: g, x2: d.x2 }] : [{ absent_id: null, reason: 'thieu_lich', helper_id: eid, helper_name: null, hours: g, x2: d.x2 }]));
      const ab = [a, cu?.absent_id].filter(Boolean); bo = (x) => ab.includes(x.absent_id) || x.helper_id === eid;
    }
    const qua = items.map((i) => Number(String(i.hours ?? '').replace(',', '.'))).filter((g) => g > 12);   // a6.21 (tệp 266): giờ làm thay quá 12 giờ → hỏi lại
    if (qua.length && !confirm(`Giờ làm thay ${qua.join(', ')} giờ — nhiều hơn 12 giờ một ca. Kiểm tra lại số giờ.\n\nVẫn lưu?`)) throw new Error('Chưa lưu lý do nghỉ — kiểm tra lại số giờ làm thay.');
    if (C.state === 'da_duyet') { if (!ctx.isOwner) throw new Error('Ca đã duyệt — chỉ Chủ / Quản lý tổng sửa.'); await rpc('app_cv_approve', { p_id: d.rid, p_items: cvKem([...C.rows.filter((x) => !bo(x)).map(keep), ...items], C.ver), p_note: C.ok_note && !String(C.ok_note).startsWith('Đổi ca') ? C.ok_note : '' }); }
    else await rpc('app_cv_save_one', { p_id: d.rid, p_item: items.length === 1 ? items[0] : items });
    return 'Đã lưu lý do nghỉ. ';
  }

  // Đổi cơ sở: lưu hai quán trong một lần (tệp 237); dòng nghỉ ĐÃ DUYỆT của người đó được bỏ (không còn tính nghỉ, trừ, phạt).
  async function doiCoSo(d, ids) {
    if (!d.toi) throw new Error('Chọn cơ sở.'); if (!phut(d.i, d.o, d.R.shift)) throw new Error('Giờ về phải sau giờ đến.'); const why = d.why.trim(); if (!why) throw new Error('Ghi lý do sửa.');
    const rows = khac().filter((x) => x.branch_id === d.toi), rid2 = rows[0]?.report_id; if (!rid2) throw new Error('Quán đó chưa chốt ca này.');
    const voi = Number(d.voi) || null, A = ctx.bname(d.R.branch_id), B = ctx.bname(d.toi); let t = trung(d.eid, d.i, d.o, [rid2]); if (t) throw new Error(t);
    const R2 = await ctx.stOpen(rid2); if (!R2) throw new Error(`Chưa mở được ca của ${B}.`);
    const daNhan = (R, e) => Number((R.staff || []).find((x) => Number(x.employee_id) === e)?.cash_paid) > 0; if (daNhan(d.R, d.eid) || (voi && daNhan(R2, voi))) throw new Error('Người này đã nhận lương tiền mặt trong ca. Vào trang của ca bấm Mở lại rồi sửa.');
    const den = (L, e, i, o) => { const k = L.findIndex((x) => x.employee_id === e); if (k < 0) L.push(staffPayload({ employee_id: e, source: 'ho_tro', worked: 1, time_in: i, time_out: o, note: null })); else Object.assign(L[k], { worked: true, time_in: i, time_out: o, absent_reason: null }); };
    const di = (L, e, sang) => { const k = L.findIndex((x) => x.employee_id === e); if (k < 0) throw new Error('Danh sách ca vừa đổi, tải lại trang.'); Object.assign(L[k], { worked: false, time_in: null, time_out: null, cash_paid: null, absent_reason: `Đổi cơ sở sang ${sang}` }); };
    const L2 = (R2.staff || []).map(staffPayload), L1 = (d.R.staff || []).map(staffPayload), s2 = JSON.stringify(L2), s1 = JSON.stringify(L1);
    den(L2, d.eid, d.i, d.o); if (voi) di(L2, voi, A); di(L1, d.eid, B); if (voi) den(L1, voi, d.i0, d.o0);
    ids.push(rid2); const ca = [[R2, L2, s2], [d.R, L1, s1]].filter(([, L, g]) => JSON.stringify(L) !== g).map(([R, L]) => ({ id: R.id, staff: L, ...(R.recon_ver ? { _ver: R.recon_ver } : {}) }));
    const kq = await rpc('app_cv_doi_lam', { p_ca: ca, p_di: [{ id: d.rid, employee_id: d.eid }, ...(voi ? [{ id: rid2, employee_id: voi }] : [])], p_reason: why }), canh = (kq?.canh || []).map((x) => ` ${x}`).join('');
    dong(); await ctx.xong(ids, d.date); ctx.flashNow(`Đã đổi cơ sở, xong ở cả ${A} và ${B}.${canh}`, canh ? 'warn' : 'info');
  }

  // Tệp 232: MỘT người đổi sang quán kia và nghỉ ở đó — một lần gọi máy chủ (hỏng thì không đổi gì). Quán kia đã duyệt thì máy chủ duyệt lại luôn; "Lưu và duyệt" duyệt ngay khi đủ lý do.
  async function doiNghi(d, ids, mode) {
    const why = d.why.trim(); if (!why) throw new Error('Ghi lý do sửa.'); const di = ridDi(), den = ridKia();
    if (!di) throw new Error('Không thấy phiếu của quán có lịch. Tải lại trang.'); if (!den) throw new Error('Quán đó chưa chốt ca này.');
    if (d.ridK !== den || !d.caK) throw new Error('Chưa đọc được ca của quán kia. Đóng khung rồi mở lại.'); if (mode === 'duyet' && !d.r) throw new Error('Chọn lý do nghỉ.');
    const A = ctx.bname(bDi()), B = ctx.bname(bDen());
    // 30/12: khung Đổi cơ sở gọn (w = 2) không hiện ô người làm thay → không gửi người thay / x2 tự chọn ngầm; chỉ giữ lý do cũ (tệp 232: giữ trạng thái)
    const thay = d.w !== '2' && d.dh ? [{ helper_id: Number(d.dh), x2: !!d.dx2 }] : [], ly = d.w === '2' && !LY.some(([k]) => k === d.r) ? '' : d.r;   // Nghỉ hẳn không đi theo khi đổi cơ sở
    const kq = await rpc('app_cv_doi_co_so', { p_report_a: di, p_a: d.eid, p_report_c: den, p_nghi: ly ? { reason: ly, helpers: thay } : null, p_reason: why, p_duyet: mode === 'duyet' });
    for (const x of [di, den]) if (!ids.includes(x)) ids.push(x);
    const cuoi = kq?.state_c === 'da_duyet' ? ` Ca ${B} đã duyệt.` : kq?.state_c === 'cho_duyet' ? ` Ca ${B} chờ duyệt.` : ` Ca ${B} còn người chưa chọn lý do${mode === 'duyet' ? ' nên CHƯA duyệt' : ''}.`;
    dong(); await ctx.xong(ids, d.date); ctx.flashNow(`Đã đổi lịch từ ${A} sang ${B}, nghỉ ở ${B}.${cuoi}${(kq?.canh || []).map((t) => ` ${t}`).join('')}`, cuoi.includes('CHƯA') || (kq?.canh || []).length ? 'warn' : 'info');
  }

  // Tệp 231: đổi lịch A ⇄ C rồi ghi A nghỉ ở quán kia — MỘT lần gọi máy chủ (hỏng thì không đổi gì). "Lưu và duyệt" duyệt tiếp ca quán kia.
  async function doiLich(d, ids, mode, dat) {
    const why = d.why.trim(); if (!why) throw new Error('Ghi lý do sửa.'); if (!d.r) throw new Error('Chọn lý do nghỉ.');
    const rid2 = khac().find((x) => x.branch_id === d.toi)?.report_id; if (!rid2) throw new Error('Quán đó chưa chốt ca này.');
    if (d.ridK !== rid2 || !d.caK) throw new Error('Chưa đọc được ca của quán kia. Đóng khung rồi mở lại.');
    const A = ctx.bname(d.R.branch_id), B = ctx.bname(d.toi);
    const kq = await rpc('app_cv_doi_lich', { p_report_a: d.rid, p_a: d.eid, p_report_c: rid2, p_c: Number(d.voi), p_nghi: { reason: d.r, helpers: d.dh ? [{ helper_id: Number(d.dh), x2: !!d.dx2 }] : [] }, p_reason: why });
    ids.push(rid2); dat(`Đã đổi lịch ở cả ${A} và ${B}. `); let cuoi = ` Ca ${B} chờ duyệt.`;
    if (mode === 'duyet') { if (kq?.state_c === 'cho_duyet') { const C = await rpc('app_cv_get', { p_id: rid2 }); await rpc('app_cv_approve', { p_id: rid2, p_items: C.rows.map(keep), p_note: '' }); cuoi = ` Đã duyệt ca ${B}, người nghỉ và người làm thay đã được báo.`; }
      else cuoi = kq?.state_c === 'da_duyet' ? ` Đã duyệt ca ${B}.` : ` CHƯA duyệt: ca ${B} còn người chưa chọn lý do.`; }
    else if (kq?.state_c === 'da_duyet') cuoi = ` Ca ${B} vẫn đã duyệt.`; else if (kq?.state_c !== 'cho_duyet') cuoi = ` Ca ${B} còn người chưa chọn lý do.`;
    dong(); await ctx.xong(ids, d.date); ctx.flashNow(`Đã đổi lịch, xong ở cả ${A} và ${B}.${cuoi}${(kq?.canh || []).map((t) => ` ${t}`).join('')}`, cuoi.includes('CHƯA') || (kq?.canh || []).length ? 'warn' : 'info');
  }

  return { dong, sua: (rid, eid, date, btn, opt, dien) => mo(rid, date, btn, { eid, opt, dien }), them: (rid, date, btn) => mo(rid, date, btn, {}) };
}

// QUẢN LÝ TỔNG TRẢ NGOÀI (tệp 367, anh Tiến chốt 30/12/2026) — ở thẻ Trả tiền mặt của Duyệt theo buổi.
// Quản lý tổng chuyển khoản bằng TIỀN RIÊNG trả lương ca trả ngoài, anh tự trả lại bên ngoài: ảnh hoá đơn chuyển khoản (bắt buộc) + số tiền từng ca.
// Không đụng sổ thu chi / két / đối soát ca. Chỉ Chủ / Quản lý tổng (máy chủ kiểm lại). Ảnh ở kho riêng 'tra-luong'.
import { rpc, sb } from '../sb.js?v=2026.12.30.4';
import { dialog, html, str } from '../ui.js?v=2026.12.30.4';
import { bindMoneyInputs, compressImage, dmy, dt, fmt, parseMoney } from '../tien.js?v=2026.12.30.4';
import { chia, kiemQlt, tongQlt } from '../tien_mat_tinh.js?v=2026.12.30.4';

export const QLT_BUCKET = 'tra-luong';
const d5 = (d) => dmy(d).slice(0, 5);
const hrs = (h) => (Number(h) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const ten = (n) => `${n.code ? n.code + ' – ' : ''}${n.name}`;
const cung = (a, b) => Number(a.report_id) === Number(b.report_id) && Number(a.employee_id) === Number(b.employee_id);

export const QLT_CSS = `.tmq-anh{display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap}.tmq-anh img{width:120px;height:160px;object-fit:cover;border:1px solid var(--line);border-radius:8px;background:var(--card);cursor:zoom-in}
.tmq-anh>div{display:flex;flex-direction:column;gap:6px;align-items:flex-start}.tmq-o{display:flex;gap:12px;flex-wrap:wrap}.tmq-o .field{flex:1 1 180px;min-width:0}
#tmq-tong{border:2px solid var(--primary)}.tmq-sum{margin-top:6px;padding:8px 10px;border-radius:8px;background:var(--caramel-soft)}
dialog.tmq-view{max-width:min(720px,96vw);padding:0}dialog.tmq-view img{display:block;max-width:100%;max-height:78vh;margin:0 auto}.tmq-vh{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid var(--line)}
@media(min-width:641px){#tm-page .tm-r .tm-n{max-width:440px}}`;

// Mở ảnh hoá đơn chuyển khoản bằng đường dẫn tạm (1 giờ)
export async function xemAnh(path, title) {
  const { data, error } = await sb.storage.from(QLT_BUCKET).createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) throw new Error('Không mở được ảnh hoá đơn chuyển khoản.');
  const d = dialog(html`<div class="tmq-vh"><b>${title}</b><button type="button" class="btn sm secondary" data-x aria-label="Đóng">✕</button></div><img src="${data.signedUrl}" alt="${title}">`);
  d.classList.add('tmq-view');
  d.addEventListener('click', (e) => { if (e.target.closest('[data-x]') || e.target === d) d.close(); });
  return d;
}
const goTep = async (path) => { if (!path) return; try { await sb.storage.from(QLT_BUCKET).remove([path]); } catch (_) { /* tệp mồ côi không chặn việc chính */ } };

// Khung tổng "Quản lý tổng trả ngoài" của tháng đang xem (không có lần nào thì không hiện)
export function veTongQlt(T, cs) {
  const S = tongQlt(T.qlt, cs); if (!S.lan.length) return '';
  return html`<section class="card" id="tmq-tong"><h2 style="margin:0">Quản lý tổng trả ngoài (${S.lan.length} lần · ${S.ca} ca)</h2>
    <div class="dbs-kq tmq-sum">Quản lý tổng đã ứng tháng này: <b>${fmt(S.tong)}đ</b> — anh trả lại cho Quản lý tổng.<div class="st-meta">${S.theoQuan.map((q) => `${q.branch} ${fmt(q.tong)}đ`).join(' · ')} · Sổ thu chi của quán không đổi.</div></div>
    ${S.lan.map((q) => html`<div class="tm-r" data-q="${q.id}"><div class="tm-d"><b>${d5(q.ngay)}</b>chuyển khoản</div><div><div><b>${fmt(q.amount)}đ</b> · ${(q.dong || []).length} ca</div>
      ${(q.dong || []).map((x) => html`<div class="tm-chi">${ten(x)}: ${d5(x.date)} ${x.shift} ${x.branch} <b>${fmt(x.amount)}</b></div>`)}<div class="tm-chi">Ghi: ${q.by || ''} · ${dt(q.at)}${q.sua_at ? ` · sửa: ${q.sua_by || ''} ${dt(q.sua_at)}` : ''}</div></div>
      <div class="tm-n"><button type="button" class="btn sm secondary" data-qanh>Xem ảnh</button>${T.open ? html`<button type="button" class="btn sm secondary" data-qsua>Sửa</button>` : ''}</div></div>`)}</section>`;
}

// Khung ghi / sửa một lần chuyển. ctx: T() (dữ liệu tháng), hom (YYYY-MM-DD), nhanX2(n), flashNow(chữ, kiểu), xong() — đọc lại sau khi lưu / xoá.
export function taoQlt(ctx) {
  let P = null, Q = null;
  const nguoi = () => ctx.T().nguoi || [];
  const dong = () => { if (Q && !Q.xong && Q.anh && Q.anh !== Q.anhGoc) goTep(Q.anh); P?.remove(); P = null; Q = null; };
  const loi = (t) => { if (!Q) return; Q.err = t; const e = P?.querySelector('.dbs-e'); if (e) { e.textContent = t; e.hidden = !t; } };
  const hang = (n, so) => ({ report_id: n.report_id, employee_id: n.employee_id, so, name: n.name, code: n.code, date: n.date, shift: n.shift, branch: n.branch, gio: Number(n.gio) || 0 });
  const chiaLai = () => { if (Q.tay || !Q.ds.length) return; const s = chia(parseMoney(Q.amount) || 0, Q.ds.map((x) => x.gio)); Q.ds.forEach((x, i) => { x.so = s[i] ? fmt(s[i]) : ''; }); };
  const tongNhap = () => Q.ds.reduce((t, x) => t + (parseMoney(x.so) || 0), 0);

  function mo(o, btn, sau) {   // o: { n } lần mới từ một ca · { lan } sửa lần đã ghi
    if (Q?.busy) return; const key = o.lan ? `q${o.lan.id}` : `n${o.n.report_id}:${o.n.employee_id}`, cu = Q?.key; dong(); if (cu === key) return;
    if (o.lan) {
      const ds = (o.lan.dong || []).map((x) => { const n = nguoi().find((y) => cung(y, x)); return hang(n || x, fmt(x.amount)); });
      Q = { key, id: o.lan.id, ngay: o.lan.ngay, amount: fmt(o.lan.amount), anh: o.lan.anh, anhGoc: o.lan.anh, url: '', ds, tay: true, them: false, err: '', busy: false,
        cu: (o.lan.dong || []).map((x) => ({ report_id: x.report_id, employee_id: x.employee_id, amount: Number(x.amount) })), tieuDe: `Lần chuyển ${dmy(o.lan.ngay)}` };
      sb.storage.from(QLT_BUCKET).createSignedUrl(o.lan.anh, 3600).then(({ data }) => { if (Q?.key === key && data?.signedUrl) { Q.url = data.signedUrl; ve(); } }).catch(() => {});
    } else {
      const n = o.n; Q = { key, id: null, ngay: ctx.hom, amount: '', anh: '', anhGoc: '', url: '', ds: [hang(n, '')], tay: false, them: false, err: '', busy: false, cu: [], tieuDe: `${ten(n)} · ${d5(n.date)} · Ca ${n.shift} · ${n.branch} · ${hrs(n.gio)} giờ`, n };
    }
    P = document.createElement('div'); P.className = 'dbs tmk tmq'; P.dataset.tmq = key; let s = sau || btn; if (s.nextElementSibling?.matches('.cv-a, .cv-e')) s = s.nextElementSibling; s.after(P);
    P.addEventListener('click', bam); P.addEventListener('input', go); P.addEventListener('change', doi); ve(); P.scrollIntoView({ block: 'nearest' });
  }

  const tongChu = () => { const t = tongNhap(), a = parseMoney(Q.amount) || 0, du = a - t;
    return html`Đã chia <b>${fmt(t)} / ${fmt(a)}đ</b>. ${du > 0 ? html`Còn <b>${fmt(du)}đ</b> chưa chia.` : du < 0 ? html`<b class="tm-kt">Quá ${fmt(-du)}đ.</b>` : ''}${Q.tay ? '' : Q.ds.length > 1 ? ' Web chia sẵn theo giờ làm, sửa được.' : ''} Phải chia đủ đúng số tiền chuyển mới Lưu được.`; };
  function ve() {
    if (!P || !Q) return; const L = nguoi().filter((x) => ['chua', 'doi', 'da'].includes(x.st) && !Q.ds.some((y) => cung(x, y)));
    P.innerHTML = str(html`<div class="dbs-hd"><h4>Quản lý trả ngoài</h4><span class="st-meta">${Q.tieuDe}</span>${Q.n ? ctx.nhanX2(Q.n) : ''}<button type="button" class="btn sm secondary" data-qdong>Đóng</button></div>
      <div class="dbs-kq">Quản lý tổng chuyển khoản bằng <b>tiền riêng</b>, anh trả lại sau. Sổ thu chi của quán không đổi.</div>
      <div class="field"><span>Ảnh hoá đơn chuyển khoản (bắt buộc)</span><div class="tmq-anh">${Q.url ? html`<img src="${Q.url}" alt="Ảnh hoá đơn chuyển khoản" data-qxem>` : ''}<div><button type="button" class="x2p-chip" data-qanh>📷 ${Q.anh ? 'Chụp / chọn ảnh khác' : 'Chụp / chọn ảnh'}</button><span class="st-meta">${Q.dangTai ? 'Đang tải ảnh…' : 'Ảnh phải rõ số tiền, ngày giờ, người nhận.'}</span></div></div><input type="file" accept="image/*" hidden data-qfile></div>
      <div class="tmq-o"><label class="field"><span>Ngày chuyển khoản</span><input class="input" type="date" data-qngay value="${Q.ngay}" max="${ctx.hom}"></label><label class="field"><span>Số tiền chuyển (đúng như trên ảnh)</span><input class="input money" inputmode="numeric" data-qtien value="${Q.amount}" autocomplete="off"></label></div>
      ${Q.ds.map((x, i) => { const n = nguoi().find((y) => cung(y, x)); return html`<div class="dbs-h"><div class="tmk-d"><b>${ten(x)}</b>${n ? ctx.nhanX2(n) : ''} <span class="st-meta">${d5(x.date)} ${x.shift} ${x.branch}${x.gio ? ` · ${hrs(x.gio)} giờ` : ''}${n && n.st === 'da' && !Q.cu.some((z) => cung(z, x)) ? ` · đã trả ${fmt(n.tien)} ở chỗ khác` : ''}</span>${Q.ds.length > 1 ? html`<button type="button" class="x2p-ed" data-qbo="${i}" aria-label="Bỏ dòng này">✕ Bỏ</button>` : ''}</div>
        <label class="field"><span>Số tiền trả cho ca này</span><input class="input money" inputmode="numeric" data-qso="${i}" value="${x.so}" autocomplete="off"></label><div class="tmk-d"><span class="st-meta" data-qdg="${i}">${x.gio && parseMoney(x.so) ? `${fmt(parseMoney(x.so) / x.gio)}đ / giờ` : ''}</span></div></div>`; })}
      ${Q.them ? html`<label class="field"><span>Thêm ca / người vào lần chuyển này</span><select class="input" data-qthem><option value="">— Chọn —</option>${L.map((x) => html`<option value="${x.report_id}:${x.employee_id}">${d5(x.date)} ${x.shift} ${x.branch} · ${ten(x)} · ${hrs(x.gio)} giờ${x.st === 'da' ? ` (đã trả ${fmt(x.tien)})` : ''}</option>`)}</select></label>` : ''}
      <div class="dbs-l">${Q.them || !L.length ? '' : html`<button type="button" class="x2p-chip" data-qthemmo>+ Thêm ca / người vào lần chuyển này</button>`}</div>
      <div class="dbs-kq" data-qtong>${tongChu()}</div><div class="dbs-e" role="alert" ${Q.err ? '' : 'hidden'}>${Q.err}</div>
      <div class="dbs-f">${Q.id ? html`<button type="button" class="btn sm secondary danger" data-qxoa>Xoá lần chuyển</button>` : ''}<button type="button" class="btn sm" data-qluu style="margin-left:auto">Lưu</button></div>`);
    bindMoneyInputs(P);
  }
  const veSo = () => { Q.ds.forEach((x, i) => { const inp = P.querySelector(`[data-qso="${i}"]`); if (inp && document.activeElement !== inp) inp.value = x.so; const g = P.querySelector(`[data-qdg="${i}"]`); if (g) g.textContent = x.gio && parseMoney(x.so) ? `${fmt(parseMoney(x.so) / x.gio)}đ / giờ` : ''; });
    P.querySelector('[data-qtong]').innerHTML = str(tongChu()); };
  function go(e) { const t = e.target; if (!Q) return;
    if ('qngay' in t.dataset) { Q.ngay = t.value; return; }
    if ('qtien' in t.dataset) { setTimeout(() => { if (!Q) return; Q.amount = t.value; chiaLai(); veSo(); }, 0); if (Q.err) loi(''); return; }
    if ('qso' in t.dataset) { const i = Number(t.dataset.qso); setTimeout(() => { if (!Q || !Q.ds[i]) return; Q.ds[i].so = t.value; Q.tay = true; veSo(); }, 0); if (Q.err) loi(''); } }
  async function doi(e) { const t = e.target; if (!Q) return; e.stopPropagation();
    if ('qthem' in t.dataset && t.value) { const n = nguoi().find((x) => `${x.report_id}:${x.employee_id}` === t.value); if (!n) return;
      const du = Math.max(0, (parseMoney(Q.amount) || 0) - tongNhap()); Q.ds.push(hang(n, Q.tay ? (du ? fmt(du) : '') : '')); Q.them = false; chiaLai(); ve(); return; }
    if ('qfile' in t.dataset && t.files?.[0]) { const f = t.files[0]; t.value = '';
      if (!/^image\//.test(f.type || '')) { loi('Chỉ nhận tệp ảnh (chụp hoặc chọn ảnh hoá đơn chuyển khoản).'); return; }
      const q = Q; q.dangTai = true; ve();
      try { const blob = await compressImage(f), path = `qlt/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const { error } = await sb.storage.from(QLT_BUCKET).upload(path, blob, { contentType: 'image/jpeg' });
        if (error) throw new Error('Không tải được ảnh: ' + error.message);
        if (Q !== q) { goTep(path); return; }
        if (q.anh && q.anh !== q.anhGoc) goTep(q.anh);   // ảnh mới chọn trước đó, chưa lưu
        q.anh = path; q.url = URL.createObjectURL(blob); q.err = '';
      } catch (er) { if (Q === q) q.err = er.message || String(er); }
      if (Q === q) { q.dangTai = false; ve(); } } }
  const khoa = (b) => { Q.busy = b; P?.querySelectorAll('button, input, select').forEach((x) => { x.disabled = b; }); };
  async function bam(e) {
    const b = e.target.closest('button, img[data-qxem]'); if (!b || !Q || Q.busy) return; e.stopPropagation(); const s = b.dataset;
    if ('qdong' in s) { dong(); return; }
    if ('qxem' in s) { const d = dialog(html`<div class="tmq-vh"><b>Ảnh hoá đơn chuyển khoản</b><button type="button" class="btn sm secondary" data-x aria-label="Đóng">✕</button></div><img src="${Q.url}" alt="Ảnh hoá đơn chuyển khoản">`); d.classList.add('tmq-view'); d.addEventListener('click', (ev) => { if (ev.target.closest('[data-x]') || ev.target === d) d.close(); }); return; }
    if ('qanh' in s) { P.querySelector('[data-qfile]').click(); return; }
    if ('qthemmo' in s) { Q.them = true; ve(); return; }
    if ('qbo' in s) { Q.ds.splice(Number(s.qbo), 1); chiaLai(); ve(); return; }
    if ('qxoa' in s) {
      if (!confirm(`Xoá lần Quản lý tổng chuyển khoản ${dmy(Q.ngay)} ${Q.amount}đ (${Q.cu.length} ca)? Các ca này quay về "Người chưa có phiếu chi".`)) return;
      const q = Q; khoa(true); loi('');
      try { const anh = await rpc('app_tm_qlt_xoa', { p_id: q.id, p_da_thay: q.cu }); q.xong = true; await goTep(anh); if (q.anh !== q.anhGoc) await goTep(q.anh); dong(); await ctx.xong(); ctx.flashNow('Đã xoá lần Quản lý tổng trả ngoài.', 'info'); }
      catch (er) { if (Q === q) { khoa(false); loi(er.message || String(er)); } else ctx.flashNow(er.message || String(er), 'error'); }
      return; }
    if ('qluu' in s) {
      P.querySelectorAll('[data-qso]').forEach((i) => { Q.ds[Number(i.dataset.qso)].so = i.value; }); Q.amount = P.querySelector('[data-qtien]').value; Q.ngay = P.querySelector('[data-qngay]').value;
      const amount = parseMoney(Q.amount) || 0, ds = Q.ds.map((x) => ({ ...x, so: parseMoney(x.so) || 0 }));
      const t = kiemQlt({ anh: Q.anh, ngay: Q.ngay, amount, ds, hom: ctx.hom }); if (t) { loi(t); return; }
      const q = Q; khoa(true); loi('');
      try { await rpc('app_tm_qlt_luu', { p_id: q.id, p_ngay: q.ngay, p_amount: amount, p_anh: q.anh, p_dong: ds.map((x) => ({ report_id: x.report_id, employee_id: x.employee_id, amount: x.so })), p_da_thay: q.cu });
        q.xong = true; if (q.anhGoc && q.anhGoc !== q.anh) await goTep(q.anhGoc); dong(); await ctx.xong();
        ctx.flashNow(`Đã ghi Quản lý tổng chuyển khoản ${dmy(q.ngay)}: ${ds.length} ca, ${fmt(amount)}đ.`, 'info'); }
      catch (er) { if (Q === q) { khoa(false); loi(er.message || String(er)); } else ctx.flashNow(er.message || String(er), 'error'); }
    }
  }
  return { mo, dong, dangMo: () => !!Q };
}

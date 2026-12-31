// GHÉP PHIẾU CHI TRẢ LƯƠNG TIỀN MẶT (tệp 233, anh Tiến duyệt 30/11/2026) — nhãn ở dòng tên, khung Ghép phiếu chi, nút "Trả tiền mặt" của tab Duyệt theo buổi.
// Ghép chỉ NỐI người + ca với phiếu chi và chia số tiền; không thêm / sửa khoản thu chi, không đụng két. Web chỉ gợi ý, luôn phải bấm Ghép. Chỉ Chủ / Quản lý tổng (máy chủ kiểm lại).
import { rpc } from '../sb.js?v=2026.12.31.1';
import { html, str } from '../ui.js?v=2026.12.31.1';
import { bindMoneyInputs, dmy, dt, fmt, parseMoney } from '../tien.js?v=2026.12.31.1';
import { chiaPhieu, conLai, cungCa, dongMacDinh, goiYPhieu, haiDanhSach, khongDau, khopTen, laLuong, laQlt, nhacPhieu, phieuChung, soGhi, trongHan } from '../tien_mat_tinh.js?v=2026.12.31.1';
import { vnToday } from '../data.js?v=2026.12.31.1';
import { QLT_CSS, taoQlt, veTongQlt, xemAnh } from './duyet_buoi_qlt.js?v=2026.12.31.1';

const hrs = (h) => (Number(h) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const d5 = (d) => dmy(d).slice(0, 5);
const ten = (n) => `${n.code ? n.code + ' – ' : ''}${n.name}`;
const noi = (p) => (laQlt(p) ? `Quản lý tổng chuyển khoản ${d5(p.date)}` : `${d5(p.date)} ${p.shift ? `ca ${p.shift} ` : 'ngoài ca '}${p.branch}`);
const khoa = (p) => `${p.pay_report_id}|${p.mkey}`;
// tệp 285 (anh Tiến 04/12): "chi ở đâu" viết rõ + nhãn x2 / không x2. Chỉ hiển thị — x2 KHÔNG dùng để chia tiền (anh chọn "chỉ hiện nhãn").
const choO = (p, n) => `${p.shift ? `phiếu chốt ca ${p.shift} ${d5(p.date)}` : `Sổ thu chi, ngoài ca, ${d5(p.date)}`} · ${p.branch} · ${p.kind === 'chuyen_khoan' ? 'chuyển khoản' : 'tiền mặt'}${n && cungCa(n, p) ? ' (cùng ca)' : ''}`;
const nhanX2 = (n) => (n.x2 === undefined ? '' : n.x2 ? html`<span class="tm-x2" title="${n.ho ? `Làm hộ ${n.ho}` : ''}">x2${Number(n.x2_gio) && Number(n.x2_gio) !== Number(n.gio) ? ` ${hrs(n.x2_gio)} giờ` : ''}${n.ho ? ` · làm hộ ${n.ho}` : ''}${n.duyet ? '' : ' · chờ duyệt'}</span>` : html`<span class="tm-x2 khong">không x2${n.ho ? ` · làm hộ ${n.ho}` : ''}</span>`);

export const TIEN_CSS = `.x2p-nhan.tm{border-color:#92400e;background:#fef3c7;color:#92400e}.x2p-nhan.tm.ok{border-color:#166534;background:#dcfce7;color:#166534}.x2p-nhan.tm.do{border-color:#b91c1c;background:#fee2e2;color:#b91c1c}.x2p-nhan.tm.mo{border-color:var(--line-strong);background:var(--card);color:var(--muted)}
.tmk .x2p-chip,#tm-page .x2p-chip{border:1px solid var(--line);background:var(--card);border-radius:999px;padding:5px 10px;font:inherit;font-size:13px;font-weight:600;color:var(--ink);cursor:pointer}.tmk .x2p-ed{border:0;background:none;padding:0 2px;font:inherit;font-size:12px;text-decoration:underline;color:inherit;cursor:pointer;font-weight:400;margin-left:auto}
.tmk .dbs-h{gap:4px}.tmk-d{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.tmk-d .x2p-ed{margin-left:auto}.tmk-l{display:flex;flex-direction:column;gap:4px;max-height:340px;overflow:auto}.tmk-p{border:1px solid var(--line);background:var(--card);border-radius:8px;padding:6px 10px;font:inherit;text-align:left;cursor:pointer;color:var(--ink);overflow-wrap:anywhere}.tmk-p.on{border-color:var(--primary);background:var(--caramel-soft)}
#tm-page{display:flex;flex-direction:column;gap:12px}.tm-r{display:grid;grid-template-columns:minmax(120px,160px) minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}.tm-r>div{min-width:0;overflow-wrap:anywhere}.tm-r .tm-n{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}.tm-r+.dbs{margin-bottom:8px}.tm-kt{color:#b91c1c;font-weight:700}.tm-x2{display:inline-block;border:1px solid #c2410c;background:#ffedd5;color:#9a3412;border-radius:999px;padding:0 8px;font-size:12px;font-weight:700;margin-left:4px;white-space:nowrap}.tm-x2.khong{border-color:var(--line);background:var(--card);color:var(--muted);font-weight:600}.tm-chi{font-size:13px;color:var(--muted);margin-top:2px}.tm-chi b{color:var(--ink)}.tm-r .tm-d b{display:block}
#tm-page details>summary{cursor:pointer;font-weight:600;padding:4px 0}@media(max-width:640px){.tm-r{grid-template-columns:minmax(0,1fr)}.tm-r .tm-n{justify-content:flex-start}}
` + QLT_CSS;

// Nhãn ở dòng tên. n = một dòng của app_tm_ngay
export const nhanTien = (n, d) => { if (!n) return '';
  const [c, t] = { chua: ['', 'CHƯA GHÉP PHIẾU'], da: ['ok', `ĐÃ TRẢ ${fmt(n.tien)}`], cu: ['ok', `ĐÃ TRẢ ${fmt(n.tien)}`], doi: ['do', 'PHIẾU ĐÃ ĐỔI, GHÉP LẠI'], hrm: ['mo', 'TÍNH LƯƠNG HRM'] }[n.st] || ['', ''];
  return html`<button type="button" class="x2p-nhan tm ${c}" data-tm="${n.report_id}:${n.employee_id}" data-d="${d}">💵 ${t}</button>`; };

// Khung ghép. ctx: flashNow(chữ, kiểu), xong(ngày[]) — gọi sau khi lưu để đọc lại nhãn / danh sách.
export function taoTien(ctx) {
  let P = null, D = null;
  const dong = () => { P?.remove(); P = null; D = null; };
  const loi = (t) => { if (!D) return; D.err = t; const e = P?.querySelector('.dbs-e'); if (e) { e.textContent = t; e.hidden = !t; } };
  const cung = (a, b) => a.report_id === b.report_id && a.employee_id === b.employee_id;
  const nOf = (x) => D.K.nguoi.find((n) => cung(n, x));
  const songP = (p) => (p.dong || []).filter((x) => !x.mat);   // dòng còn hiệu lực (người vẫn làm ca đó)
  const tongNhap = () => D.ds.reduce((t, x) => t + (parseMoney(x.so) || 0), 0);

  // chọn một phiếu → dòng đang có của phiếu, hoặc dòng chọn sẵn + số ghi trong nội dung (không có thì chia theo giờ)
  function chonPhieu(p) {
    D.p = p; D.chon = false; D.them = false; D.tay = false; D.ghi = false; const co = songP(p);
    D.ds = co.map((x) => ({ report_id: x.report_id, employee_id: x.employee_id, so: fmt(x.amount) }));
    if (D.n && !D.ds.some((x) => cung(x, D.n))) {
      if (co.length) { D.tay = true; D.ds.push({ report_id: D.n.report_id, employee_id: D.n.employee_id, so: fmt(Math.min(conLai(p), soGhi(D.n, p)?.so ?? conLai(p))) }); }
      else D.ds = dongMacDinh(D.n, p, D.K.nguoi, D.K.phieu).map((x) => ({ report_id: x.report_id, employee_id: x.employee_id, so: '' }));
    } else if (co.length) D.tay = true;
    chiaLai();
  }
  const chiaLai = () => { if (D.tay || !D.p || !D.ds.length) return; const k = chiaPhieu(D.p, D.ds.map(nOf)); D.ghi = k.ghi; D.ds.forEach((x, i) => { x.so = fmt(k.so[i]); }); };

  async function mo(o, btn, sau) {   // o: { rid, eid, date } mở từ người · { pay, mkey, date } mở từ phiếu
    if (D?.busy) return; const key = o.rid ? `${o.rid}:${o.eid}` : `${o.pay}|${o.mkey}`, cu = D?.key; dong(); if (cu === key && !o.p) return;
    btn.disabled = true; let K = null; try { K = await rpc('app_tm_khung', { p_report: o.rid || null, p_emp: o.eid || null, p_pay_report: o.rid ? null : o.pay, p_mkey: o.rid ? null : o.mkey }); } catch (e) { ctx.flashNow(e.message || String(e), 'error'); }
    if (btn.isConnected) btn.disabled = false; if (!K || !btn.isConnected) return;
    const n = o.rid ? K.nguoi.find((x) => x.report_id === o.rid && x.employee_id === o.eid) : null;
    if (o.rid && !n) { ctx.flashNow('Người này không còn là ca trả tiền mặt ở ca này. Tải lại trang.', 'warn'); return; }
    if (!o.rid && !K.phieu.length) { ctx.flashNow('Phiếu chi này vừa bị sửa hoặc xoá. Tải lại trang.', 'warn'); return; }
    D = { key, n, K, p: null, ds: [], chon: false, them: false, tay: false, ghi: false, tatCa: false, tim: '', xem: !!n && ['da', 'cu', 'hrm'].includes(n.st), err: '', busy: false };
    if (!n) chonPhieu(K.phieu[0]);
    else if (!D.xem) { const p = (o.p && K.phieu.find((x) => khoa(x) === o.p)) || goiYPhieu(n, K.phieu, K.nguoi); if (p) chonPhieu(p); else D.chon = true; }
    P = document.createElement('div'); P.className = 'dbs tmk'; P.dataset.tmk = key; let s = sau || btn; if (s.nextElementSibling?.matches('.cv-a, .cv-e')) s = s.nextElementSibling; s.after(P);
    P.addEventListener('click', bam); P.addEventListener('input', go); P.addEventListener('change', doi); ve(); P.scrollIntoView({ block: 'nearest' });
  }

  const tieuDe = () => (D.n ? html`<span class="st-meta">${ten(D.n)} · ${d5(D.n.date)} · Ca ${D.n.shift} · ${D.n.branch} · ${hrs(D.n.gio)} giờ</span>${nhanX2(D.n)}` : html`<span class="st-meta">${noi(D.p)}</span>`);
  const dau = (t) => html`<div class="dbs-hd"><h4>${t}</h4>${tieuDe()}<button type="button" class="btn sm secondary" data-dong>Đóng</button></div>`;
  const khoaThang = () => (D.K.open ? '' : html`<div class="dbs-kq">Tháng này đã chốt bảng công, chỉ xem. Chủ mở lại ở Chốt tháng › Đối soát lương HRM.</div>`);

  function veXem() {   // đã ghép / ô lương cũ / tính HRM
    const n = D.n;
    if (n.st === 'hrm') return html`${dau('Trả lương ca này')}<div class="dbs-kq">Ca này đang <b>tính lương HRM</b>, không ghép phiếu chi.</div>${khoaThang()}<div class="dbs-e" role="alert" ${D.err ? '' : 'hidden'}>${D.err}</div>${D.K.open ? html`<div class="dbs-f"><button type="button" class="btn sm secondary" data-hrm="0">Trả tiền mặt ca này</button></div>` : ''}`;
    if (n.st === 'cu') return html`${dau('Trả lương ca này')}<div class="dbs-kq">Đã ghi <b>${fmt(n.tien)}đ</b> ở ô lương tiền mặt của phiếu chốt ca, không phải ghép.</div>`;
    return html`${dau('Đã ghép phiếu chi')}${n.phieu.map((x) => { if (laQlt(x)) return html`<div class="dbs-kq"><div><b>Quản lý tổng chuyển khoản</b> ${d5(x.date)}: trả ca này <b>${fmt(x.amount)}đ</b>${Number(n.gio) ? html` <span class="st-meta">(${fmt(x.amount / n.gio)}đ / giờ)</span>` : ''}.</div><div class="st-meta">Ghi: ${x.by || ''} · ${dt(x.at)}. Sửa / xoá ở khung "Quản lý tổng trả ngoài" của tháng.</div></div>`;
      const p = D.K.phieu.find((y) => khoa(y) === khoa(x)), ai = (p ? songP(p) : []).map((z) => { const q = nOf(z); return `${q ? q.name : 'Người khác'} ${fmt(z.amount)}`; }).join(' · ');
      return html`<div class="dbs-kq"><div>Phiếu chi ${noi(x)} <b>"${x.note}"</b> ${fmt(x.pay_amount)}đ. Trả ca này <b>${fmt(x.amount)}đ</b>${Number(n.gio) ? html` <span class="st-meta">(${fmt(x.amount / n.gio)}đ / giờ)</span>` : ''}.</div>${ai ? html`<div class="st-meta">Chia: ${ai}</div>` : ''}<div class="st-meta">Ghép: ${x.by || ''} · ${dt(x.at)}</div>
        ${D.K.open ? html`<div class="dbs-l" style="margin-top:4px">${p ? html`<button type="button" class="x2p-chip" data-sua="${khoa(x)}">Sửa</button>` : ''}<button type="button" class="x2p-chip" data-bog="${khoa(x)}">Bỏ ghép cả phiếu</button></div>` : ''}</div>`; })}${khoaThang()}
      <div class="dbs-e" role="alert" ${D.err ? '' : 'hidden'}>${D.err}</div>${D.K.open ? html`<div class="dbs-f"><button type="button" class="btn sm secondary" data-khac>+ Ghép thêm phiếu khác</button></div>` : ''}`;
  }
  const moTaPhieu = (p) => html`<div><b>"${p.note || '(không ghi nội dung)'}"</b> · phiếu chi <b>${fmt(p.amount)}đ</b></div><div class="tm-chi">Chi ở: <b>${choO(p, D.n)}</b></div>`;
  function veChon() {   // chọn phiếu
    const n = D.n, han = D.K.phieu.filter((p) => trongHan(n, p) && conLai(p) > 0), q = khongDau(D.tim), g = goiYPhieu(n, D.K.phieu, D.K.nguoi), ch = g ? null : phieuChung(n, D.K.phieu);
    const L = han.filter((p) => (q ? khongDau(`${p.note} ${p.amount} ${fmt(p.amount)}`).includes(q) : D.tatCa || cungCa(n, p) || laLuong(p.note) || khopTen(p.note, n.name, n.ngoai))).sort((a, b) => (b === g) - (a === g) || cungCa(n, b) - cungCa(n, a) || laLuong(b.note) - laLuong(a.note) || a.date.localeCompare(b.date));
    return html`${dau('Chọn phiếu chi')}${n.st === 'doi' ? html`<div class="dbs-kq">${n.phieu.filter((x) => !x.con).map((x) => html`<div>Phiếu chi ${noi(x)} <b>"${x.note}"</b> ${fmt(x.pay_amount)}đ <b>đã bị sửa hoặc xoá</b> sau khi ghép. Số đã ghép không còn được tính. Chọn lại phiếu đúng.</div>`)}</div>` : !g ? html`<div class="dbs-kq">Không thấy phiếu chi nào ghi tên ${n.name} cho ca này.${ch ? ` Cùng ngày có phiếu "${ch.note}" ${fmt(ch.amount)}đ ở ${noi(ch)}, có thể đã trả chung.` : ''} Phiếu ghi tên khác thì chọn trong danh sách dưới.</div>` : ''}
      <input class="input" data-tim placeholder="Tìm nội dung hoặc số tiền" value="${D.tim}" aria-label="Tìm phiếu chi" autocomplete="off"><div class="tmk-l">${L.slice(0, 60).map((p) => html`<button type="button" class="tmk-p ${p === g ? 'on' : ''}" data-phieu="${khoa(p)}"><b>${fmt(p.amount)}đ</b> · "${p.note || ''}"<div class="st-meta">Chi ở: ${choO(p, n)}${Number(p.da_chia) ? ` · còn ${fmt(conLai(p))}đ` : ''}${p.khong_phai ? ' · đã ghi không phải trả ca' : ''}</div></button>`)}${L.length ? '' : html`<div class="st-meta">Không có phiếu nào.</div>`}</div>
      ${D.tatCa || q ? '' : html`<div><button type="button" class="x2p-chip" data-tatca>Hiện mọi phiếu chi trong 7 ngày (${han.length})</button></div>`}${khoaThang()}<div class="dbs-e" role="alert" ${D.err ? '' : 'hidden'}>${D.err}</div>
      <div class="dbs-f">${n.ngoai || !D.K.open ? '' : html`<button type="button" class="btn sm secondary" data-hrm="1">Ca này tính lương HRM</button>`}${n.st === 'doi' && D.K.open ? html`<button type="button" class="btn sm secondary danger" data-boc>Bỏ dòng ghép cũ</button>` : ''}</div>`;
  }
  function veGhep() {   // chia tiền
    const p = D.p, t = tongNhap(), du = Number(p.amount) - t, them = D.K.nguoi.filter((x) => trongHan(x, p) && ['chua', 'doi', 'da'].includes(x.st) && !D.ds.some((y) => cung(x, y)));
    return html`${dau('Ghép phiếu chi')}<div class="dbs-kq">${moTaPhieu(p)}</div>
      ${D.ds.map((x, i) => { const n = nOf(x), so = parseMoney(x.so) || 0; return html`<div class="dbs-h" data-dg="${x.report_id}:${x.employee_id}"><div class="tmk-d"><b>${n ? ten(n) : 'Người không còn trong ca'}</b>${n ? nhanX2(n) : ''} <span class="st-meta">${n ? `${d5(n.date)} ${n.shift} ${n.branch} · ${hrs(n.gio)} giờ${n.st === 'da' && !songP(p).some((z) => cung(z, x)) ? ` · đã trả ${fmt(n.tien)} ở phiếu khác` : ''}` : ''}</span>${D.ds.length > 1 ? html`<button type="button" class="x2p-ed" data-bodong="${i}" aria-label="Bỏ dòng này">✕ Bỏ</button>` : ''}</div>
          <label class="field"><span>Số tiền trả cho ca này</span><input class="input money" inputmode="numeric" data-so="${i}" value="${x.so}" autocomplete="off"></label><div class="tmk-d"><span class="st-meta" data-dg1="${i}">${n && Number(n.gio) ? `${fmt(so / n.gio)}đ / giờ` : ''}</span>${n && !n.ngoai && n.st !== 'da' && D.K.open ? html`<button type="button" class="x2p-ed" data-hrm1="${i}">Ca này tính lương HRM</button>` : ''}</div></div>`; })}
      ${D.them ? html`<label class="field"><span>Thêm ca / người vào phiếu này</span><select class="input" data-themvao><option value="">— Chọn —</option>${them.map((x) => html`<option value="${x.report_id}:${x.employee_id}">${d5(x.date)} ${x.shift} ${x.branch} · ${ten(x)} · ${hrs(x.gio)} giờ${x.st === 'da' ? ` (đã trả ${fmt(x.tien)})` : ''}</option>`)}</select></label>` : ''}
      <div class="dbs-l">${D.them || !them.length ? '' : html`<button type="button" class="x2p-chip" data-them>+ Thêm ca / người vào phiếu này</button>`}${D.n ? html`<button type="button" class="x2p-chip" data-khac>Chọn phiếu khác</button>` : ''}</div>
      <div class="dbs-kq" data-tong>${tongChu(t, du)}</div>${khoaThang()}<div class="dbs-e" role="alert" ${D.err ? '' : 'hidden'}>${D.err}</div>
      <div class="dbs-f">${songP(p).length && D.K.open ? html`<button type="button" class="btn sm secondary danger" data-bog="${khoa(p)}">Bỏ ghép cả phiếu</button>` : ''}${D.n || !D.K.open ? '' : html`<button type="button" class="btn sm secondary" data-kp>Không phải trả ca</button>`}${D.K.open ? html`<button type="button" class="btn sm" data-ghep style="margin-left:auto" ${D.ds.length ? '' : 'disabled'}>Ghép</button>` : ''}</div>`;
  }
  const tongChu = (t, du) => html`Đã chia <b>${fmt(t)} / ${fmt(D.p.amount)}đ</b>. ${du > 0 ? html`Còn <b>${fmt(du)}đ</b> không phải lương.` : du < 0 ? html`<b class="tm-kt">Quá ${fmt(-du)}đ.</b>` : ''}${D.tay ? '' : D.ghi ? ' Web lấy số ghi trong nội dung phiếu, sửa được.' : D.ds.length > 1 ? ' Web chia sẵn theo giờ làm, sửa được.' : ''}`;
  function ve() { P.innerHTML = str(D.xem ? veXem() : D.chon ? veChon() : veGhep()); bindMoneyInputs(P); }
  function go(e) { const t = e.target; if (!D) return;
    if ('tim' in t.dataset) { D.tim = t.value; const p = t.selectionStart; ve(); const i = P.querySelector('[data-tim]'); i.focus(); try { i.setSelectionRange(p, p); } catch (_) { /* bỏ qua */ } return; }
    if ('so' in t.dataset) { const i = Number(t.dataset.so); setTimeout(() => { if (!D || !D.ds[i]) return; D.ds[i].so = t.value; D.tay = true; const n = nOf(D.ds[i]), s = parseMoney(t.value) || 0, x = P.querySelector(`[data-dg1="${i}"]`); if (x) x.textContent = n && Number(n.gio) ? `${fmt(s / n.gio)}đ / giờ` : ''; const tg = tongNhap(); P.querySelector('[data-tong]').innerHTML = str(tongChu(tg, Number(D.p.amount) - tg)); }, 0); if (D.err) loi(''); } }
  function doi(e) { e.stopPropagation(); if (!D || !('themvao' in e.target.dataset) || !e.target.value) return; const [r, m] = e.target.value.split(':').map(Number);
    const du = Math.max(0, Number(D.p.amount) - tongNhap()), moi = { report_id: r, employee_id: m, so: '' };
    if (D.ghi && !chiaPhieu(D.p, [...D.ds, moi].map(nOf)).ghi) D.tay = true;   // đang theo số ghi trong phiếu mà người mới không có khoản: giữ số cũ, người mới nhận phần còn lại
    if (D.tay) moi.so = fmt(du); D.ds.push(moi); D.them = false; chiaLai(); ve(); }
  const ghi = (b) => { D.busy = b; P?.querySelectorAll('button').forEach((x) => { x.disabled = b; }); };
  // một lần gọi máy chủ; hỏng thì khung ở lại, báo đỏ
  async function goi(fn, args, chu, ngay) { loi(''); const d = D; ghi(true);
    try { await rpc(fn, args); dong(); await ctx.xong([...new Set(ngay)]); ctx.flashNow(chu, 'info'); }
    catch (e) { if (D === d) { ghi(false); loi(e.message || String(e)); } else ctx.flashNow(e.message || String(e), 'error'); } finally { d.busy = false; } }
  const daThay = (p) => (p.dong || []).map((x) => ({ report_id: x.report_id, employee_id: x.employee_id, amount: Number(x.amount) }));
  const ngayCua = (L) => L.map((x) => nOf(x)?.date).filter(Boolean);
  async function bam(e) {
    const b = e.target.closest('button'); if (!b || !D || D.busy) return; e.stopPropagation(); const s = b.dataset, n = D.n;
    if ('dong' in s) { dong(); return; }
    if ('sua' in s) { const p = D.K.phieu.find((x) => khoa(x) === s.sua); D.xem = false; chonPhieu(p); ve(); return; }
    if ('khac' in s) { D.xem = false; D.chon = true; D.tim = ''; ve(); return; }
    if ('tatca' in s) { D.tatCa = true; ve(); return; }
    if ('phieu' in s) { chonPhieu(D.K.phieu.find((x) => khoa(x) === s.phieu)); D.err = ''; ve(); return; }
    if ('them' in s) { D.them = true; ve(); return; }
    if ('bodong' in s) { D.ds.splice(Number(s.bodong), 1); chiaLai(); ve(); return; }
    if ('hrm' in s) { await goi('app_tm_bo', { p_kind: 'hrm', p_report: n.report_id, p_emp: n.employee_id, p_pay_report: null, p_mkey: null, p_on: s.hrm === '1' }, s.hrm === '1' ? `${n.name}: ca này tính lương HRM.` : `${n.name}: ca này trả tiền mặt, chưa ghép phiếu.`, [n.date]); return; }
    if ('hrm1' in s) { const q = nOf(D.ds[Number(s.hrm1)]); await goi('app_tm_bo', { p_kind: 'hrm', p_report: q.report_id, p_emp: q.employee_id, p_pay_report: null, p_mkey: null, p_on: true }, `${q.name}: ca này tính lương HRM.`, [q.date]); return; }
    if ('kp' in s) { await goi('app_tm_bo', { p_kind: 'khong_phai', p_report: null, p_emp: null, p_pay_report: D.p.pay_report_id, p_mkey: D.p.mkey, p_on: true }, 'Đã ghi: phiếu này không phải trả ca.', [D.p.date]); return; }
    if ('bog' in s) { const p = D.K.phieu.find((x) => khoa(x) === s.bog), x = n?.phieu.find((y) => khoa(y) === s.bog), g = daThay(p || x);
      if (!confirm(`Bỏ ghép cả phiếu "${(p || x).note}" ${fmt(p ? p.amount : x.pay_amount)}đ${g.length > 1 ? ` (${g.length} dòng)` : ''}? Phiếu chi vẫn còn nguyên trong thu chi.`)) return;
      const [pay, ...mk] = s.bog.split('|'); await goi('app_tm_ghep', { p_pay_report: Number(pay), p_mkey: mk.join('|'), p_dong: [], p_da_thay: g }, 'Đã bỏ ghép.', [...ngayCua(g), ...(n ? [n.date] : [])]); return; }
    if ('boc' in s) { const cu = n.phieu.filter((x) => !x.con), khac = cu.reduce((t, x) => t + (x.dong || []).length - 1, 0);
      if (khac > 0 && !confirm(`Phiếu cũ còn ghép cho ${khac} ca / người khác, bỏ cả các dòng đó?`)) return; loi(''); const d = D, ds = [n.date, ...cu.flatMap((x) => ngayCua(x.dong || []))]; ghi(true);
      try { for (const x of cu) await rpc('app_tm_ghep', { p_pay_report: x.pay_report_id, p_mkey: x.mkey, p_dong: [], p_da_thay: daThay(x) }); dong(); await ctx.xong([...new Set(ds)]); ctx.flashNow('Đã bỏ dòng ghép của phiếu cũ.', 'info'); }
      catch (er) { if (D === d) { ghi(false); loi(er.message || String(er)); } else ctx.flashNow(er.message || String(er), 'error'); } return; }
    if ('ghep' in s) { P.querySelectorAll('[data-so]').forEach((i) => { D.ds[Number(i.dataset.so)].so = i.value; });
      const g = D.ds.map((x) => ({ report_id: x.report_id, employee_id: x.employee_id, amount: parseMoney(x.so) || 0 })), k = g.find((x) => !(x.amount > 0)), t = g.reduce((a, x) => a + x.amount, 0);
      if (k) { loi(`Ghi số tiền trả cho ${nOf(k)?.name || 'người này'} (không trả ở phiếu này thì bấm ✕ Bỏ).`); return; }
      if (t > Number(D.p.amount)) { loi(`Chia quá số tiền của phiếu (${fmt(t)} trên ${fmt(D.p.amount)}đ).`); return; }
      await goi('app_tm_ghep', { p_pay_report: D.p.pay_report_id, p_mkey: D.p.mkey, p_dong: g, p_da_thay: daThay(D.p) }, `Đã ghép phiếu "${D.p.note}": ${g.length} ca, ${fmt(t)}đ.`, [...ngayCua(g), ...ngayCua(daThay(D.p))]); }
  }
  return { dong, mo, dangMo: () => !!D };
}

// ---- nút "Trả tiền mặt": hai danh sách của tháng
export async function veTienMat(host, V, { mo, dem }) {
  let T = null, H = null; const F = { het: 40 };
  const tai = async () => { T = await rpc('app_tm_thang', { p_month: V.thang }); H = haiDanhSach(T.nguoi, T.phieu, V.cs); dem?.(T); };
  const flashNow = (m, kind) => { let n = host.querySelector('#tm-msg'); if (!n) { n = document.createElement('div'); n.id = 'tm-msg'; host.prepend(n); } n.className = `alert ${kind === 'error' ? 'error' : kind === 'warn' ? 'warn' : 'info'}`; n.setAttribute('role', 'alert'); n.textContent = m; n.scrollIntoView({ block: 'nearest' }); };
  const khung = taoTien({ flashNow, xong: async () => { await tai(); ve(); } });
  const qk = taoQlt({ T: () => T, hom: vnToday(), nhanX2, flashNow, xong: async () => { await tai(); ve(); } });   // tệp 367: Quản lý tổng trả ngoài
  const ngayCa = (n) => html`<div class="tm-d"><b>${d5(n.date)} · Ca ${n.shift}</b>${n.branch}</div>`;
  const hang = (n) => html`<div class="tm-r" data-n="${n.report_id}:${n.employee_id}">${ngayCa(n)}<div><div><b>${ten(n)}</b> · ${hrs(n.gio)} giờ${nhanX2(n)}</div><div class="tm-chi">${n.st === 'doi' ? html`<span class="tm-kt">Phiếu đã ghép bị sửa / xoá, ghép lại</span>` : n.goi_y ? html`Chi ở: <b>${choO(n.goi_y, n)}</b> · "${n.goi_y.note}" <b>${fmt(n.goi_y.amount)}đ</b>` : html`<span class="tm-kt">Chưa thấy phiếu chi</span>${n.chung ? html` · cùng ngày có "${n.chung.note}" ${fmt(n.chung.amount)}đ ở ${choO(n.chung)}` : ''}`}</div></div>
      <div class="tm-n">${T.open ? html`${n.goi_y && n.st !== 'doi' ? html`<button type="button" class="btn sm" data-mon>Ghép</button>` : ''}<button type="button" class="btn sm secondary" data-mon="chon">${n.goi_y && n.st !== 'doi' ? 'Phiếu khác' : 'Chọn phiếu'}</button><button type="button" class="btn sm secondary" data-qlt>Quản lý trả ngoài</button>${n.ngoai ? '' : html`<button type="button" class="btn sm secondary" data-hrmn>Tính lương HRM</button>`}` : ''}<button type="button" class="btn sm secondary" data-buoi="${n.date}|${n.shift}">Mở buổi</button></div></div>`;
  const nhac = (p) => { const t = nhacPhieu(p, T.nguoi, T.phieu); return t ? html`<span class="st-meta"> · ${t}</span>` : ''; };
  const hangP = (p) => html`<div class="tm-r" data-p="${khoa(p)}"><div class="tm-d"><b>${d5(p.date)}${p.shift ? ` · Ca ${p.shift}` : ' · ngoài ca'}</b>${p.branch}</div><div><div><b>"${p.note}"</b> · <b>${fmt(p.amount)}đ</b>${nhac(p)}</div><div class="tm-chi">Chi ở: <b>${choO(p)}</b></div></div><div class="tm-n">${T.open ? html`<button type="button" class="btn sm secondary" data-mop>Chọn người</button><button type="button" class="btn sm secondary" data-kpp>Không phải trả ca</button>` : ''}</div></div>`;
  function ve() { khung.dong(); qk.dong(); const loc = (L) => L.filter((x) => !V.cs || x.branch_id === V.cs), da = loc(T.nguoi.filter((n) => n.st === 'da' || n.st === 'cu')), hr = loc(T.nguoi.filter((n) => n.st === 'hrm')), kp = loc(T.phieu.filter((p) => p.khong_phai)), tien = da.reduce((t, n) => t + Number(n.tien), 0);
    const cu = host.querySelector('#tm-msg')?.outerHTML || '';
    host.innerHTML = cu + str(html`<div id="tm-page"><div class="st-meta">Người ngoài, người có hồ sơ "trả lương tiền mặt", và nhân viên đã ngừng làm trước ngày của ca mà làm ngoài lịch. Ca nào cũng phải có nơi trả: ghép phiếu chi của quán (chỉ nối người với phiếu chi đã có, không thêm hay sửa thu chi), hoặc Quản lý tổng trả ngoài (ảnh chuyển khoản + số tiền). Còn ca chưa có nơi trả thì chưa Chốt tháng và chưa Chốt bảng công tháng được.${T.open ? '' : ' Tháng này đã khoá, chỉ xem.'}</div>
      ${veTongQlt(T, V.cs)}
      <section class="card" id="tm-chua"><h2 style="margin:0">Người chưa có phiếu chi (${H.nguoi.length})</h2><div class="st-meta">${H.nguoi.length ? `${H.khongThay} lượt web không tìm thấy phiếu nào` : 'Không còn ai.'}</div>${H.nguoi.slice(0, F.het).map(hang)}${H.nguoi.length > F.het ? html`<div><button type="button" class="x2p-chip" data-het>Hiện hết (${H.nguoi.length})</button></div>` : ''}</section>
      <section class="card"><h2 style="margin:0">Phiếu chi lương chưa có người (${H.phieu.length})</h2><div class="st-meta">Phiếu có chữ "lương", không khớp tên ai làm ca trả tiền mặt.</div>${H.phieu.map(hangP)}</section>
      <section class="card"><details><summary>Đã trả (${da.length} ca · ${fmt(tien)}đ)</summary>${da.map((n) => html`<div class="tm-r" data-n="${n.report_id}:${n.employee_id}">${ngayCa(n)}<div><div><b>${ten(n)}</b> · ${hrs(n.gio)} giờ · <b>${fmt(n.tien)}đ</b>${nhanX2(n)}</div>${n.phieu.filter((x) => x.con).map((x) => (laQlt(x) ? html`<div class="tm-chi">Trả: <b>${noi(x)}</b> · ${fmt(x.amount)}đ</div>` : html`<div class="tm-chi">Chi ở: <b>${noi(x)}</b> · "${x.note}"</div>`))}</div><div class="tm-n">${n.st === 'da' ? html`<button type="button" class="btn sm secondary" data-mon>Xem</button>` : ''}</div></div>`)}</details>
        ${hr.length ? html`<details><summary>Ca tính lương HRM (${hr.length})</summary>${hr.map((n) => html`<div class="tm-r" data-n="${n.report_id}:${n.employee_id}">${ngayCa(n)}<div><b>${ten(n)}</b> · ${hrs(n.gio)} giờ${nhanX2(n)}</div><div class="tm-n">${T.open ? html`<button type="button" class="btn sm secondary" data-mon>Xem</button>` : ''}</div></div>`)}</details>` : ''}
        ${kp.length ? html`<details><summary>Phiếu không phải trả ca (${kp.length})</summary>${kp.map((p) => html`<div class="tm-r" data-p="${khoa(p)}"><div>${noi(p)}</div><div>"${p.note}" · ${fmt(p.amount)}đ</div><div class="tm-n">${T.open ? html`<button type="button" class="btn sm secondary" data-kpp="0">Bỏ ghi này</button>` : ''}</div></div>`)}</details>` : ''}</section></div>`); }
  host.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b || b.closest('.dbs') || b.disabled) return; const r = b.closest('.tm-r'), s = b.dataset;
    if ('het' in s) { F.het = 1e9; ve(); return; }
    if ('buoi' in s) { mo.ca(s.buoi); return; }
    if (!r) return;
    if (r.dataset.q) { const q = (T.qlt || []).find((x) => String(x.id) === r.dataset.q); if (!q) return;
      if ('qanh' in s) { b.disabled = true; try { await xemAnh(q.anh, `Quản lý tổng chuyển khoản ${dmy(q.ngay)} · ${fmt(q.amount)}đ`); } catch (er) { flashNow(er.message || String(er), 'error'); } b.disabled = false; return; }
      if ('qsua' in s) { khung.dong(); qk.mo({ lan: q }, b, r); } return; }
    const n = r.dataset.n && T.nguoi.find((x) => `${x.report_id}:${x.employee_id}` === r.dataset.n), p = r.dataset.p && T.phieu.find((x) => khoa(x) === r.dataset.p);
    if ('qlt' in s) { khung.dong(); qk.mo({ n }, b, r); return; }
    if ('mon' in s) { qk.dong(); const g = H.nguoi.find((x) => `${x.report_id}:${x.employee_id}` === r.dataset.n)?.goi_y; await khung.mo({ rid: n.report_id, eid: n.employee_id, date: n.date, p: s.mon === 'chon' ? '' : g ? khoa(g) : '' }, b, r); if (s.mon === 'chon') r.nextElementSibling?.querySelector('[data-khac]')?.click(); return; }
    if ('mop' in s) { qk.dong(); await khung.mo({ pay: p.pay_report_id, mkey: p.mkey, date: p.date }, b, r); return; }
    const goi = async (a, chu) => { b.disabled = true; try { await rpc('app_tm_bo', a); await tai(); ve(); flashNow(chu, 'info'); } catch (er) { b.disabled = false; flashNow(er.message || String(er), 'error'); } };
    if ('hrmn' in s) { await goi({ p_kind: 'hrm', p_report: n.report_id, p_emp: n.employee_id, p_pay_report: null, p_mkey: null, p_on: true }, `${n.name}: ca này tính lương HRM.`); return; }
    if ('kpp' in s) await goi({ p_kind: 'khong_phai', p_report: null, p_emp: null, p_pay_report: p.pay_report_id, p_mkey: p.mkey, p_on: s.kpp !== '0' }, s.kpp === '0' ? 'Đã bỏ ghi "không phải trả ca".' : 'Đã ghi: phiếu này không phải trả ca.'); });
  await tai(); ve();
}

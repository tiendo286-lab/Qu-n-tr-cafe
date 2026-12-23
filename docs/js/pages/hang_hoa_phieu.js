// Hàng hoá — phiếu giao không hoá đơn, danh sách hàng hoá, mang trước một phần (anh Tiến chốt & duyệt mẫu 03/12/2026, máy chủ tệp 271).
//  * ?ds=1 — Danh sách hàng hoá (giống Nhóm món Fabi): máy tự lấy món từ hoá đơn kho. Chủ / QLT / Kế toán: Ngừng dùng, thêm tay; Quản lý quán chỉ xem.
//  * ?tao=1&cn=<cơ sở> — tạo phiếu giao không hoá đơn TRƯỚC khi kho giao (Chủ / QLT / QL quán mình / Kế toán); ?sua=<id> — sửa khi nhân viên chưa nhận.
//    Món chọn từ danh sách, ghi số lượng, không ghi giá. Nhân viên nhận theo phiếu như hàng có hoá đơn; kế toán ghép hoá đơn kho sau.
//    Tệp 289 (anh Tiến 08/12): khung "Quản lý tạo phiếu giao cho mọi cơ sở" — chỉ Chủ thấy, bật / tắt từng quản lý (luật tệp 288).
//  * ?truoc=<id> — hàng đã có hoá đơn kho, bên giao chưa đi: chọn món + số lượng nhân viên mang trước (nhận 2 lần trên cùng phiếu).
import { catalog, vnToday } from '../data.js?v=2026.12.23.15';
import { rpc } from '../sb.js?v=2026.12.23.15';
import { dmy } from '../tien.js?v=2026.12.23.15';
import { $, $$, flash, html, norm, showSaved, str } from '../ui.js?v=2026.12.23.15';
import { render as rerender } from '../app.js?v=2026.12.23.15';
import { numOf, q3, qs } from './giao_hang.js?v=2026.12.23.15';

export const perm = ['doi_soat', 'ke_toan'];
const HH = '#/hang-hoa'; const PG = '#/hang-hoa/phieu-giao';
export const PHIEU = PG;

export async function render({ params, can }) {
  if (params.truoc) return truocPage(Number(params.truoc), can);
  if (params.tao || params.sua) return planPage(params, can);
  return itemsPage();
}

const head = (t, sub, back = HH) => html`<div class="page-head"><div><a href="${back}" class="st-meta">‹ Nhận hàng hoá</a><h1>${t}</h1>${sub ? html`<div class="sub">${sub}</div>` : ''}</div><div id="saved-indicator" class="saved" role="status" hidden></div></div>`;

// ---------------------------------------------------------------- danh sách hàng hoá
async function itemsPage() {
  const [D, KP] = await Promise.all([rpc('app_hh_items'), rpc('app_hh_khd_people').catch(() => null)]);   // KP: null khi không phải Chủ
  const items = D.items || []; const ed = !!D.can_edit;
  const nNew = items.filter((x) => x.new && !x.off).length;
  const row = (x) => html`<div class="pg-it" data-tim="${norm(x.name + ' ' + (x.code || ''))}"><div><b>${x.name}</b>${x.tay ? html` <span class="pill info">thêm tay</span>` : x.new ? html` <span class="pill warn">mới</span>` : ''}${x.off ? html` <span class="pill off">Ngừng dùng</span>` : ''}
      <div class="st-meta">${x.code ? `Mã ${x.code}` : 'Chưa có mã kho'} · ${x.unit || 'chưa có đơn vị'} · ${x.tay ? 'chưa có hoá đơn kho' : `có trong ${x.n} hoá đơn kho`}</div></div>
    ${ed ? html`<button type="button" class="btn sm secondary pg-off" data-key="${x.key}" data-off="${x.off ? '' : '1'}">${x.off ? 'Dùng lại' : 'Ngừng dùng'}</button>` : ''}</div>`;
  const khd = Array.isArray(KP) ? html`<section class="card stack" style="gap:8px" id="pg-khd"><b>Quản lý tạo phiếu giao cho mọi cơ sở</b>
      <div class="st-meta">Bật: quản lý đó tạo / sửa / huỷ được phiếu giao không hoá đơn cho <b>mọi cơ sở</b> (Sổ thu chi, đối soát hàng của cơ sở khác vẫn không vào được). Tắt: chỉ tạo được cho cơ sở mình quản lý. Chỉ Chủ thấy khung này.</div>
      ${KP.length ? KP.map((p) => html`<label class="pg-khd-r"><input type="checkbox" class="pg-khd-c" data-acc="${p.account_id}" data-ten="${p.name}" ${p.on ? 'checked' : ''}><span><b>${p.name}</b><span class="st-meta"> · ${(p.branches || []).length ? 'quản lý ' + p.branches.join(', ') : 'chưa giao cơ sở'}</span></span><span class="pill ${p.on ? 'ok' : 'off'} pg-khd-st">${p.on ? 'Mọi cơ sở' : 'Cơ sở mình'}</span></label>`)
        : html`<div class="st-meta">Chưa có tài khoản Quản lý nào.</div>`}</section>` : '';
  return {
    title: 'Danh sách hàng hoá',
    html: html`${PG_CSS}<div class="pg-wrap">${head('Danh sách hàng hoá', 'Giống trang Nhóm món Fabi: máy tự lấy món từ các tệp hoá đơn kho đã tải lên. Có hoá đơn kho mới, món chưa có tự thêm vào. Tên, mã, đơn vị giữ đúng như kho ghi để lúc ghép hoá đơn khớp ngay.')}
      <section class="card stack" style="gap:8px"><div class="pg-bar"><input class="input" id="pg-tim" type="search" autocomplete="off" placeholder="Tìm tên hoặc mã món (không cần dấu)" aria-label="Tìm món"><span class="pill info">${items.length} món${nNew ? ` · ${nNew} mới` : ''}</span></div>
        <div id="pg-list">${items.length ? items.map(row) : html`<div class="st-meta">Chưa có món nào — kế toán tải hoá đơn kho ở Phiếu xuất trước.</div>`}</div>
        <div class="st-meta" id="pg-0" hidden>Không thấy món nào.</div></section>
      ${ed ? html`<section class="card stack" style="gap:8px" id="pg-add"><b>Thêm món tay</b><div class="st-meta">Cho món kho chưa từng có trên hoá đơn nào mà cần giao. Mã kho không biết thì để trống. Khi hoá đơn kho đầu tiên có món này, lúc ghép kế toán chọn "là món này" một lần, máy lấy đúng tên và mã của kho.</div>
        <div class="pg-add"><input class="input" id="pg-an" placeholder="Tên món, vd: SIRO VẢI" aria-label="Tên món" autocomplete="off"><input class="input" id="pg-ac" placeholder="Mã kho" aria-label="Mã kho" autocomplete="off"><input class="input" id="pg-au" placeholder="Đơn vị" aria-label="Đơn vị" autocomplete="off"><button type="button" class="btn" id="pg-aok">Thêm món</button></div>
        <div class="alert error" id="pg-aerr" hidden></div></section>`
        : html`<div class="st-meta">Chỉ Chủ, Quản lý tổng, Kế toán sửa được danh sách này.</div>`}
      <div class="st-meta">Món <b>Ngừng dùng</b> không hiện khi tạo phiếu nữa. Không xoá món để phiếu cũ vẫn xem được.</div>${khd}</div>`,
    mount() {
      const tim = $('#pg-tim');
      tim?.addEventListener('input', () => { const k = norm(tim.value).trim(); let n = 0;
        $$('#pg-list .pg-it').forEach((r) => { const ok = !k || r.dataset.tim.includes(k); r.hidden = !ok; if (ok) n += 1; }); $('#pg-0').hidden = n > 0 || !items.length; });
      $$('.pg-off').forEach((b) => b.addEventListener('click', async () => { b.disabled = true;
        try { await rpc('app_hh_item_off', { p_key: b.dataset.key, p_off: !!b.dataset.off }); flash(b.dataset.off ? 'Đã ngừng dùng món này.' : 'Đã dùng lại món này.', 'ok'); rerender(); }
        catch (e) { b.disabled = false; showSaved(e.message, true); } }));
      $$('.pg-khd-c').forEach((c) => c.addEventListener('change', async () => { c.disabled = true; const on = c.checked; const st = c.closest('.pg-khd-r').querySelector('.pg-khd-st');
        try { await rpc('app_hh_khd_people_set', { p_account: Number(c.dataset.acc), p_on: on });
          st.textContent = on ? 'Mọi cơ sở' : 'Cơ sở mình'; st.className = `pill ${on ? 'ok' : 'off'} pg-khd-st`;
          flash(on ? `Đã bật: ${c.dataset.ten} tạo phiếu giao cho mọi cơ sở.` : `Đã tắt: ${c.dataset.ten} chỉ tạo phiếu cho cơ sở mình.`, 'ok'); }
        catch (e) { c.checked = !on; showSaved(e.message, true); }
        c.disabled = false; }));
      $('#pg-aok')?.addEventListener('click', async (ev) => { const e = $('#pg-aerr'); e.hidden = true; ev.target.disabled = true;
        try { await rpc('app_hh_item_add', { p_name: $('#pg-an').value, p_code: $('#pg-ac').value, p_unit: $('#pg-au').value }); flash(`Đã thêm ${$('#pg-an').value.trim().toUpperCase()}.`, 'ok'); rerender(); }
        catch (x) { ev.target.disabled = false; e.textContent = x.message; e.hidden = false; } });
    },
  };
}

// ---------------------------------------------------------------- tạo / sửa phiếu giao không hoá đơn
async function planPage(params, can) {
  const today = vnToday();
  // tệp 338 (rà soát 19/12 mục 12): lấy đúng phiếu theo số — trước tìm trong danh sách nhận hàng (chỉ phiếu tới hôm nay) nên phiếu hẹn ngày sau báo "không tìm thấy"
  const [D, cat, G] = await Promise.all([rpc('app_hh_items'), catalog().catch(() => ({ activeBranches: [] })),
    params.sua ? rpc('app_hh_khd_get', { p_id: Number(params.sua) }).catch((e) => ({ loi: e.message })) : Promise.resolve(null)]);
  const brs = (cat.activeBranches || []).map((b) => ({ id: b.id, code: b.display_code || b.code }));
  const all = D.items || []; const items = all.filter((x) => !x.off);
  let old = null;
  if (params.sua) {
    old = G && !G.loi ? G : null;
    const why = G && G.loi ? G.loi : !old || !old.plan_at ? 'Không tìm thấy phiếu giao này (có thể đã huỷ).' : old.state !== 'dang_chuyen' || (old.photos || []).length ? 'Nhân viên đã bắt đầu nhận hàng theo phiếu này nên không sửa được nữa.' : '';
    if (why) return { title: 'Sửa phiếu giao', html: html`${PG_CSS}<div class="pg-wrap">${head('Sửa phiếu giao không hoá đơn')}<div class="alert warn">${why}</div></div>` };
  }
  // tệp 338: món đã có trên phiếu giữ nguyên (gửi line_id) — kể cả món nay Ngừng dùng / tên kho đã đổi; trước: món không khớp danh sách đang dùng bị bỏ mất khi lưu
  const dvOf = (it) => (it && Array.isArray(it.units) && it.units.length > 1 ? it.units.map((u) => u.unit) : null);   // tệp 355: món có hai đơn vị (quy đổi)
  const keyOf = (l) => all.find((x) => (l.code && x.code && x.code.toUpperCase() === l.code.toUpperCase()) || norm(x.name) === norm(l.name)) || null;
  let P = old ? old.lines.map((l) => { const it = keyOf(l); return { line_id: l.id, key: it ? it.key : null, off: !!(it && it.off), name: l.name, unit: l.unit, units: dvOf(it), code: l.code, qty: Number(l.qty_plan) }; }) : [];
  const br0 = old ? old.branch_id : brs.some((b) => String(b.id) === String(params.cn)) ? Number(params.cn) : null;
  const back = old ? qs(HH, { id: old.id }) : qs(HH, { cn: br0 ?? '' });
  return {
    title: old ? 'Sửa phiếu giao' : 'Tạo phiếu giao',
    html: html`${PG_CSS}<div class="pg-wrap">${head(old ? 'Sửa phiếu giao không hoá đơn' : 'Tạo phiếu giao không hoá đơn', 'Tạo trước khi kho giao hàng. Chọn món trong danh sách hàng hoá, ghi số lượng — không ghi giá, giá lấy từ hoá đơn kho lúc kế toán ghép. Nhân viên nhận theo phiếu như hàng có hoá đơn.', back)}
      <section class="card stack" style="gap:10px" id="pg-form">
        <div class="pg-2"><label class="field"><span>Giao tới cơ sở</span><select class="input" id="pg-cs" ${old ? 'disabled' : ''}><option value="">— Chọn cơ sở —</option>${brs.map((b) => html`<option value="${b.id}" ${b.id === br0 ? 'selected' : ''}>${b.code}</option>`)}</select></label>
          <label class="field"><span>Ngày kho giao</span><input class="input" id="pg-ngay" type="date" min="${today}" value="${old ? old.work_date : today}"></label></div>
        <label class="field"><span>Thêm món</span><input class="input" id="pg-q" type="search" autocomplete="off" placeholder="Gõ vài chữ để tìm món, vd: sa, sua, duong"></label>
        <div id="pg-pick" class="pg-pick" hidden></div>
        <b>Món trong phiếu <span class="pill info" id="pg-n"></span></b>
        <div id="pg-lines"></div>
        <label class="field"><span>Ghi chú cho quán (không bắt buộc)</span><input class="input" id="pg-note" value="${old ? old.plan_note || '' : ''}" autocomplete="off"></label>
        <div class="alert error" id="pg-err" hidden></div>
        <div class="toolbar"><button type="button" class="btn" id="pg-save">${old ? 'Lưu phiếu' : 'Tạo phiếu'}</button>${old ? html` <button type="button" class="btn secondary danger" id="pg-huy">Huỷ phiếu</button>` : ''}</div></section>
      ${items.length ? '' : html`<div class="alert warn">Danh sách hàng hoá chưa có món nào đang dùng — kế toán tải hoá đơn kho trước, hoặc Chủ / Quản lý tổng / Kế toán thêm tay ở <a href="${qs(PG, { ds: 1 })}">Danh sách hàng hoá</a>.</div>`}
      <div class="st-meta">Không thấy món cần giao? Xem <a href="${qs(PG, { ds: 1 })}">Danh sách hàng hoá ›</a></div></div>`,
    mount() {
      const err = (m) => { const e = $('#pg-err'); e.textContent = m; e.hidden = !m; };
      const drawLines = () => {
        $('#pg-n').textContent = `${P.length} món`;
        $('#pg-lines').innerHTML = P.length ? str(html`${P.map((p, i) => html`<div class="pg-it"><div><b>${p.name}</b>${p.off ? html` <span class="pill off">Ngừng dùng</span>` : ''}<div class="st-meta">${p.code || 'chưa có mã'}${p.units ? '' : ` · ${p.unit || ''}`}${p.off ? ' · đã có trong phiếu, vẫn giữ' : ''}</div></div>
          <span class="pg-qr">${p.units ? html`<select class="input pg-dv" data-i="${i}" aria-label="Đơn vị ${p.name}">${p.units.map((u) => html`<option value="${u}" ${u.toLowerCase() === String(p.unit || '').toLowerCase() ? 'selected' : ''}>${u}</option>`)}</select>` : ''}<input class="input pg-qty" inputmode="decimal" value="${p.qty ? String(p.qty).replace('.', ',') : ''}" data-i="${i}" aria-label="Số lượng ${p.name}" placeholder="SL"><button type="button" class="btn sm secondary pg-rm" data-i="${i}" aria-label="Bỏ ${p.name}">Bỏ</button></span></div>`)}`)
          : '<div class="st-meta">Chưa có món. Gõ tên ở ô "Thêm món" để chọn.</div>';
        $$('.pg-qty').forEach((x) => x.addEventListener('input', () => { P[Number(x.dataset.i)].qty = numOf(x.value); }));
        $$('.pg-dv').forEach((x) => x.addEventListener('change', () => { P[Number(x.dataset.i)].unit = x.value; }));
        $$('.pg-rm').forEach((b) => b.addEventListener('click', () => { P.splice(Number(b.dataset.i), 1); drawLines(); }));
      };
      const drawPick = () => {
        const k = norm($('#pg-q').value).trim(); const box = $('#pg-pick');
        if (!k) { box.hidden = true; box.innerHTML = ''; return; }
        const L = items.filter((x) => !P.some((p) => p.key === x.key) && norm(x.name + ' ' + (x.code || '')).includes(k)).slice(0, 8);
        box.hidden = false;
        box.innerHTML = L.length ? str(html`${L.map((x) => html`<div class="pg-it"><div><b>${x.name}</b><div class="st-meta">${x.code || 'chưa có mã'} · ${dvOf(x) ? dvOf(x).join(' / ') : x.unit || ''}</div></div><button type="button" class="btn sm pg-add1" data-key="${x.key}">Thêm</button></div>`)}`)
          : '<div class="st-meta">Không có món này trong danh sách (món ngừng dùng không hiện).</div>';
        $$('.pg-add1', box).forEach((b) => b.addEventListener('click', () => { const x = items.find((y) => y.key === b.dataset.key); P.push({ key: x.key, name: x.name, unit: x.unit, units: dvOf(x), code: x.code, qty: null });
          $('#pg-q').value = ''; drawPick(); drawLines(); $$('.pg-qty').at(-1)?.focus(); }));
      };
      $('#pg-q').addEventListener('input', drawPick);
      drawLines();
      $('#pg-save').addEventListener('click', async (ev) => {
        const cs = old ? old.branch_id : Number($('#pg-cs').value) || null;
        if (!cs) { err('Chọn cơ sở nhận hàng.'); return; }
        if (!P.length) { err('Chọn ít nhất 1 món.'); return; }
        const bad = P.find((p) => !(p.qty > 0)); if (bad) { err(`Ghi số lượng cho ${bad.name} (số lẻ gõ dấu phẩy, vd 1,5).`); return; }
        err(''); ev.target.disabled = true;
        try {
          const id = await rpc('app_hh_khd_save', { p_id: old ? old.id : null, p: { branch_id: cs, work_date: $('#pg-ngay').value, note: $('#pg-note').value, lines: P.map((p) => (p.line_id ? { line_id: p.line_id, name: p.name, qty: p.qty, unit: p.unit } : { key: p.key, qty: p.qty, unit: p.unit })) } });
          flash(old ? 'Đã lưu phiếu giao.' : `Đã tạo phiếu giao ${P.length} món — nhân viên nhận theo phiếu khi hàng tới.`, 'ok');
          location.hash = qs(HH, { id: Number(id) || (old && old.id) });
        } catch (e) { ev.target.disabled = false; err(e.message); }
      });
      $('#pg-huy')?.addEventListener('click', async (ev) => {
        const rs = prompt('Lý do huỷ phiếu giao này?'); if (rs === null) return;
        if (!rs.trim()) { err('Ghi lý do huỷ phiếu.'); return; }
        ev.target.disabled = true;
        try { await rpc('app_hh_khd_cancel', { p_id: old.id, p_reason: rs.trim() }); flash('Đã huỷ phiếu giao.', 'ok'); location.hash = qs(HH, { cn: old.branch_id }); }
        catch (e) { ev.target.disabled = false; err(e.message); }
      });
    },
  };
}

// ---------------------------------------------------------------- mang trước một phần
async function truocPage(id, can) {
  const G = await rpc('app_gh_inbox', { p_branch: null }).catch(() => ({ rows: [] }));
  const d = (G.rows || []).find((r) => r.id === id);
  const back = qs(HH, { id });
  const why = !d ? 'Không tìm thấy lần giao này.' : d.kind !== 'hoa_don' || !d.doc_no ? 'Chỉ chọn mang trước cho hàng đã có hoá đơn kho.'
    : d.state !== 'dang_chuyen' ? 'Nhân viên đã nhận hàng này rồi.' : d.truoc_recv_at ? 'Nhân viên đã nhận phần mang trước nên không đổi được nữa.' : '';
  if (why) return { title: 'Mang trước một phần', html: html`${PG_CSS}<div class="pg-wrap">${head('Mang trước một phần hàng', '', back)}<div class="alert warn">${why}</div></div>` };
  const L = d.lines.filter((l) => l.qty_invoice != null);
  return {
    title: 'Mang trước một phần',
    html: html`${PG_CSS}<div class="pg-wrap">${head(`Mang trước một phần · ${d.branch_code} · ${d.doc_no}`, 'Kế toán đã soạn đồ nhưng bên giao chưa đi được: ghi số nhân viên mang trước cho từng món, để 0 là bên giao mang sau. Nhân viên nhận phần mang trước, rồi nhận nốt phần còn lại trên cùng phiếu; quản lý đối soát một lần khi đủ.', back)}
      <section class="card stack" style="gap:6px" id="pg-truoc">${L.map((l) => html`<div class="pg-it"><div><b>${l.name}</b><div class="st-meta" id="pg-con-${l.id}">Hoá đơn ${q3(l.qty_invoice)} ${l.unit || ''} · còn lại giao sau ${q3(Number(l.qty_invoice) - Number(l.qty_truoc || 0))}</div></div>
          <input class="input pg-qty" inputmode="decimal" data-l="${l.id}" value="${l.qty_truoc ? String(l.qty_truoc).replace('.', ',') : '0'}" aria-label="Mang trước ${l.name}"></div>`)}
        <div class="alert error" id="pg-err" hidden></div>
        <div class="toolbar"><button type="button" class="btn" id="pg-tsave">Lưu phần mang trước</button>${d.truoc_at ? html` <button type="button" class="btn secondary" id="pg-tbo">Bỏ mang trước</button>` : ''}</div></section>
      <div class="st-meta">Tiền hàng vẫn tính theo hoá đơn kho như cũ.</div></div>`,
    mount() {
      const err = (m) => { const e = $('#pg-err'); e.textContent = m; e.hidden = !m; };
      $$('#pg-truoc .pg-qty').forEach((x) => x.addEventListener('input', () => { const l = L.find((y) => y.id === Number(x.dataset.l)); const v = numOf(x.value) || 0;
        $('#pg-con-' + l.id).textContent = `Hoá đơn ${q3(l.qty_invoice)} ${l.unit || ''} · còn lại giao sau ${q3(Math.max(0, Number(l.qty_invoice) - v))}`; }));
      const save = async (ev, zero) => {
        const lines = $$('#pg-truoc .pg-qty').map((x) => ({ id: Number(x.dataset.l), qty: zero ? 0 : numOf(x.value) ?? 0 }));
        if (!zero) {
          const bad = lines.find((x) => x.qty < 0 || x.qty > Number(L.find((l) => l.id === x.id).qty_invoice));
          if (bad) { err(`${L.find((l) => l.id === bad.id).name}: số mang trước từ 0 tới số trên hoá đơn.`); return; }
          if (!lines.some((x) => x.qty > 0)) { err('Chưa chọn món nào mang trước.'); return; }
        }
        err(''); ev.target.disabled = true;
        try { await rpc('app_hh_truoc_set', { p_id: id, p_lines: lines }); flash(zero ? 'Đã bỏ mang trước.' : 'Đã lưu phần mang trước — nhân viên nhận phần này trước.', 'ok'); location.hash = back; }
        catch (e) { ev.target.disabled = false; err(e.message); }
      };
      $('#pg-tsave').addEventListener('click', (ev) => save(ev, false));
      $('#pg-tbo')?.addEventListener('click', (ev) => save(ev, true));
    },
  };
}

export const planInfo = (d) => (d.plan_at ? `Phiếu giao không hoá đơn${d.plan_by ? ` · ${d.plan_by} tạo ${dmy(String(d.plan_at).slice(0, 10)).slice(0, 5)}` : ''}${d.plan_note ? ` · ${d.plan_note}` : ''}` : '');

const PG_CSS = html`<style>
  .pg-wrap { max-width: 860px; display: flex; flex-direction: column; gap: 12px; }
  .pg-wrap [hidden] { display: none !important; }
  .pg-it { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: center; padding: 8px 0; border-top: 1px solid var(--line-soft); }
  .pg-it:first-child { border-top: 0; } .pg-it > div { min-width: 0; overflow-wrap: anywhere; } .pg-it .btn { width: auto; }
  .pg-bar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; } .pg-bar .input { flex: 1 1 220px; min-width: 0; }
  .pg-add { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) auto; gap: 8px; } .pg-add .btn { width: auto; }
  .pg-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .pg-2 .input { width: 100%; }
  .pg-pick { border: 1px solid var(--line); border-radius: 10px; padding: 0 12px; max-height: 320px; overflow: auto; }
  .pg-qr { display: flex; gap: 6px; align-items: center; } .pg-qty { width: 90px; text-align: right; } .pg-dv { width: 76px; padding-left: 6px; padding-right: 2px; }
  .pg-khd-r { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 10px 0; border-top: 1px solid var(--line-soft); cursor: pointer; }
  .pg-khd-r > span { min-width: 0; overflow-wrap: anywhere; } .pg-khd-c { width: 20px; height: 20px; margin: 0; }
  @media (max-width: 600px) { .pg-add, .pg-2 { grid-template-columns: minmax(0, 1fr); } .pg-qty { width: 76px; } }
</style>`;

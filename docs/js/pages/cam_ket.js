// Trang Cam kết (tệp 207, anh Tiến chốt 29/11/2026): Kế toán / người quản lý nhân viên xem ai đã ký, ai chưa, ai quá hạn,
// tiến trình đọc nội quy của từng người; đánh dấu người ký bản giấy, lưu ảnh bản giấy (tệp 189), xem chữ ký người ký trên web.
// Nhân viên tự ký ở trang Nội quy sau khi đọc đủ; trang này tự cập nhật.
import { render as rerender } from '../app.js?v=2026.12.23.17';
import { rpc } from '../sb.js?v=2026.12.23.17';
import { dmy } from '../tien.js?v=2026.12.23.17';
import { $, $$, flash, html, norm, showSaved } from '../ui.js?v=2026.12.23.17';
import { CK_CSS, ckDrop, ckUpload, ckView } from '../cam_ket_anh.js?v=2026.12.23.17';
import { kyView } from '../ky_tay.js?v=2026.12.23.17';

export const perm = ['ke_toan', 'quan_ly_nhan_vien'];
const PHAT = '50.000đ';        // mức phạt anh Tiến chốt 29/11/2026 — web chỉ nhắc, không tự trừ tiền
const MOC = '2026-12-11';      // hạn của người đang làm trước ngày lên web (29/11 + 12)
const LOC = { chua_ky: 'Chưa ký', qua_han: 'Quá hạn', chua_doc: 'Chưa đọc đủ', thieu_anh: 'Thiếu ảnh', da_ky: 'Đã ký', tat_ca: 'Tất cả' };

export async function render({ params }) {
  const loc = Object.hasOwn(LOC, params.loc || '') ? params.loc : 'chua_ky';
  const D = await rpc('app_tl_follow');
  const total = D.docs.length;
  const title = new Map(D.docs.map((d) => [d.id, d.title]));
  const done = (r) => r.commit === 'da_ky_nop';
  const late = (r) => !done(r) && String(r.commit_due || '') < D.today;
  // Hạn đọc nội quy (tệp 209): mỗi bài = mốc muộn nhất trong (hạn của bài, hạn 12 ngày của người đó); lấy bài đến hạn sớm nhất.
  const docDue = new Map(D.docs.map((d) => [d.id, String(d.due || '')]));
  const readDue = (r) => (r.unread.length && r.commit_due ? r.unread.map((id) => (docDue.get(id) > String(r.commit_due) ? docDue.get(id) : String(r.commit_due))).sort()[0] : '');
  const lateRead = (r) => !!readDue(r) && readDue(r) < D.today;
  const fine = (r) => late(r) || lateRead(r);   // quá hạn chưa ký hoặc quá hạn chưa đọc đủ → phạt (anh Tiến 29/11)
  const fineWhy = (r) => [late(r) ? 'chưa ký' : '', lateRead(r) ? 'chưa đọc đủ nội quy' : ''].filter(Boolean).join(', ');
  const docDueAll = (d) => (String(d.due || '') > MOC ? String(d.due) : MOC);
  const full = (r) => total > 0 && !r.unread.length;
  // tệp 218: ai ký GIẤY thì Kế toán phải tải ảnh bản đã ký; ký trên web không cần ảnh (anh Tiến 30/11)
  const noPhoto = (r) => done(r) && r.commit_via !== 'web' && !r.commit_photo;
  const F = { thieu_anh: noPhoto, chua_ky: (r) => !done(r), qua_han: fine, chua_doc: (r) => r.unread.length > 0, da_ky: done, tat_ca: () => true };
  const n = (k) => D.rows.filter(F[k]).length;
  const rows = D.rows.filter(F[loc]).sort((a, b) => (fine(b) - fine(a)) || (done(a) - done(b))
    || String(a.commit_due || '').localeCompare(String(b.commit_due || '')) || String(a.code).localeCompare(String(b.code)));
  const photo = (r) => html`<div class="ck-ph" data-path="${r.commit_photo || ''}">${r.commit_photo
    ? html`<span class="pill ok">Có ảnh bản giấy</span><button type="button" class="btn sm secondary ck-xem">Xem ảnh</button><button type="button" class="btn sm secondary ck-tai">Đổi ảnh</button><button type="button" class="btn sm secondary ck-xoa">Xoá ảnh</button>
      <span class="st-meta">${r.commit_photo_by ? r.commit_photo_by + ' · ' : ''}${r.commit_photo_at || ''}</span>`
    : html`${noPhoto(r) ? html`<span class="pill warn ckq-noph">Thiếu ảnh bản giấy</span>` : ''}<button type="button" class="btn sm secondary ck-tai">＋ Ảnh bản giấy đã ký</button>`}
    <input type="file" class="ck-file" accept="image/*" hidden aria-label="Ảnh bản cam kết của ${r.name}"></div>`;
  const card = (r) => {
    const read = total - r.unread.length;
    return html`<article class="card ckq-r" data-id="${r.employee_id}" data-via="${r.commit_via || ''}" data-search="${norm(`${r.code} ${r.name}`)}">
      <div class="ckq-h"><strong>${r.code} – ${r.name}</strong><span class="st-meta">${r.rank || ''}${r.start_date ? ' · vào làm ' + dmy(String(r.start_date).slice(0, 10)) : ''}</span></div>
      <div class="ckq-b"><div class="ckq-st"><span class="pill ${done(r) ? 'ok' : late(r) ? 'off' : 'warn'}">${done(r) ? 'Đã ký' : 'Chưa ký'}</span>
          ${done(r) ? html`<span class="st-meta">${r.commit_via === 'web' ? 'Ký trên web' : 'Ký giấy' + (r.commit_by ? ' · ' + r.commit_by : '')}${r.commit_at ? ' · ' + r.commit_at : ''}</span>`
            : html`<span class="st-meta ${late(r) ? 'ckq-late' : ''}">Hạn ${dmy(r.commit_due)}${late(r) ? ' · quá hạn' : ''}</span>${r.commit === 'da_ky_chua_nop' ? html`<span class="st-meta">đã ký giấy, chưa nộp</span>` : ''}`}</div>
        <div class="ckq-acts">${done(r)
          ? html`${r.commit_via === 'web' ? html`<button type="button" class="btn sm secondary ckq-xemky">Xem chữ ký</button>` : ''}<button type="button" class="btn sm secondary ckq-sua">Sửa</button>
              <button type="button" class="btn sm secondary ckq-ve" hidden>Về Chưa ký</button><button type="button" class="btn sm secondary ckq-thoi" hidden>Thôi</button>`
          : html`<button type="button" class="btn sm ckq-giay">Đã ký bản giấy</button>`}</div></div>
      ${done(r) && !r.unread.length ? '' : html`<div class="ckq-prog ${full(r) ? 'full' : ''}"><span>Đã đọc ${read}/${total} bài</span><div class="ckq-track"><i style="width:${total ? Math.round(read * 100 / total) : 0}%"></i></div></div>
        ${done(r) ? '' : html`<div class="ckq-steps"><span class="${full(r) ? 'y' : ''}">${full(r) ? '✓' : '○'} Đọc đủ nội quy</span><span>○ Ký cam kết${full(r) ? ' · đang chờ ký' : ''}</span></div>`}
        ${r.unread.length ? html`<div class="st-meta ckq-u">Chưa đọc: ${r.unread.map((id) => title.get(id)).join(' · ')}${readDue(r) ? html` · <span class="${lateRead(r) ? 'ckq-late' : ''}">hạn đọc ${dmy(readDue(r))}${lateRead(r) ? ' · quá hạn' : ''}</span>` : ''}</div>` : ''}`}
      ${fine(r) ? html`<div class="ckq-fine"><b>Phạt ${PHAT}</b> · quá hạn ${fineWhy(r)} · <a href="#/cong-viec/qua-han">Chủ xác nhận ở Quá hạn &amp; phạt</a></div>` : ''}
      ${done(r) && r.commit_via === 'web' ? '' : photo(r)}
      <div class="ckq-ask" hidden><div>Đổi <b>${r.name}</b> về <b>Chưa ký</b>?${r.commit_via === 'web' ? ' Chữ ký trên web sẽ bị gỡ, người này phải ký lại.' : ''}</div>
        <div class="ckq-acts"><button type="button" class="btn sm ckq-yes">Đổi</button><button type="button" class="btn sm secondary ckq-no">Không đổi</button></div></div>
    </article>`;
  };
  return {
    title: 'Cam kết',
    html: html`${CK_CSS}<style>
        .ckq-r { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; }
        .ckq-h { display: flex; gap: 8px; flex-wrap: wrap; align-items: baseline; } .ckq-h strong { overflow-wrap: anywhere; }
        .ckq-b { display: flex; gap: 8px 12px; flex-wrap: wrap; align-items: center; justify-content: space-between; }
        .ckq-st, .ckq-acts { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; min-width: 0; }
        .ckq-late { color: #b91c1c; font-weight: 600; }
        .ckq-sum { display: flex; gap: 6px 18px; flex-wrap: wrap; padding: 12px 14px; font-variant-numeric: tabular-nums; } .ckq-sum .late { color: #b91c1c; font-weight: 700; }
        .ckq-seg { display: flex; flex-wrap: wrap; } .ckq-seg a { padding: 9px 12px; white-space: nowrap; font-variant-numeric: tabular-nums; }
        .ckq-prog { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--ink-2); font-variant-numeric: tabular-nums; }
        .ckq-track { flex: 1 1 auto; min-width: 60px; max-width: 220px; height: 8px; background: var(--line); border-radius: 99px; overflow: hidden; }
        .ckq-track i { display: block; height: 100%; background: #9a3412; border-radius: 99px; } .ckq-prog.full .ckq-track i { background: var(--ok-ink); }
        .ckq-steps { display: flex; gap: 4px 14px; flex-wrap: wrap; font-size: 13px; color: var(--muted); } .ckq-steps .y { color: var(--ok-ink); font-weight: 600; }
        .ckq-u { overflow-wrap: anywhere; }
        .ckq-dt { flex: 1 1 100%; } .ckq-dt summary { cursor: pointer; font-size: 13px; color: var(--ink-2); } .ckq-docs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; } .ckq-docs .pill { white-space: normal; overflow-wrap: anywhere; }
        .ckq-r [hidden] { display: none !important; }
        .ckq-note { margin: 6px 0 0; padding-left: 18px; display: grid; gap: 2px; }
        .ckq-fine a { color: inherit; text-decoration: underline; } .ckq-fine { background: #fee2e2; color: #991b1b; border-radius: 10px; padding: 8px 12px; font-size: 14px; }
        .ckq-ask { background: var(--warn-bg); color: var(--warn-ink); border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; font-size: 14px; }
      </style>
      <div class="page-head"><div><h1>Cam kết</h1>
        <div class="sub">Nhân viên đọc đủ nội quy rồi ký trên web ở trang Nội quy. Trang này tự cập nhật.
          <ul class="ckq-note"><li><b>Hạn:</b> 12 ngày từ ngày vào làm (người cũ: hết 11/12/2026; bài đăng mới: 12 ngày từ ngày đăng).</li>
            <li><b>Quá hạn</b> chưa ký hoặc chưa đọc đủ: tự vào mục <b>Quá hạn &amp; phạt</b> để Chủ xác nhận phạt 50.000đ hoặc bỏ qua.</li>
            <li><b>Ký bản giấy:</b> bấm <b>Đã ký bản giấy</b>, rồi Kế toán tải ảnh bản đã ký (nút <b>Thiếu ảnh</b>). Ký trên web không cần ảnh.</li></ul></div></div>
        <div id="saved-indicator" class="saved" role="status" hidden></div></div>
      <div id="ckq" class="stack" style="max-width:900px;gap:12px">
        <div class="card ckq-sum" id="ckq-sum"><span>Đã đọc đủ nội quy <b>${D.rows.filter(full).length}/${D.rows.length}</b></span><span>Đọc đủ, chờ ký <b>${D.rows.filter((r) => full(r) && !done(r)).length}</b></span>
          <span>Đã ký <b>${n('da_ky')}/${D.rows.length}</b></span><span>Chưa ký <b>${n('chua_ky')}</b></span><span id="ckq-noph-sum">Ký giấy thiếu ảnh <b>${n('thieu_anh')}</b></span><span class="${n('qua_han') ? 'late' : ''}" id="ckq-fine-sum">Quá hạn, phạt ${PHAT}/người <b>${n('qua_han')}</b></span>
          <details class="ckq-dt"><summary>Từng bài nội quy: ${D.docs.filter((d) => D.rows.some((r) => r.unread.includes(d.id))).length}/${total} bài còn người chưa đọc</summary>
          <div class="ckq-docs" id="ckq-docs">${D.docs.map((d) => { const c = D.rows.filter((r) => r.unread.includes(d.id)).length;
            return html`<span class="pill ${c ? (docDueAll(d) < D.today ? 'off' : 'warn') : 'ok'}">${d.title} · bản ${d.version} · ${c ? `${c} chưa đọc · hạn ${dmy(docDueAll(d))}` : 'đủ'}</span>`; })}</div></details></div>
        <div class="toolbar" style="gap:8px">
          <nav class="seg ckq-seg" aria-label="Lọc">${Object.entries(LOC).map(([k, l]) => html`<a class="${k === loc ? 'on' : ''}" data-loc="${k}" href="#/cam-ket?loc=${k}">${l} ${n(k)}</a>`)}</nav>
          <input class="input" id="ckq-q" type="search" placeholder="Tìm mã hoặc tên" aria-label="Tìm mã hoặc tên" style="max-width:240px"></div>
        <div class="st-meta" id="ckq-count">${rows.length} nhân viên</div>
        ${rows.length ? rows.map(card) : html`<div class="card">Không có nhân viên nào trong mục này.</div>`}
      </div>`,
    mount(root) {
      $('#ckq-q', root).addEventListener('input', (ev) => {
        const q = norm(ev.target.value.trim()); let c = 0;
        $$('.ckq-r', root).forEach((el) => { el.hidden = !!q && !el.dataset.search.includes(q); if (!el.hidden) c++; });
        $('#ckq-count', root).textContent = `${c} nhân viên`;
      });
      const box0 = $('#ckq', root);
      const cardOf = (el) => el.closest('.ckq-r');
      const empOf = (el) => Number(cardOf(el).dataset.id);
      const nameOf = (el) => cardOf(el).querySelector('.ckq-h strong').textContent;
      const set = async (b, status, msg) => {
        b.disabled = true;
        try { await rpc('app_tl_set_commit', { p_employee: empOf(b), p_status: status, p_note: null }); flash(msg); rerender(); }
        catch (e) { showSaved(e.message, true); b.disabled = false; }
      };
      box0.addEventListener('click', async (ev) => {
        const b = ev.target.closest('button'); if (!b || !cardOf(b)) return;
        const card = cardOf(b), show = (sel, on) => { const el = card.querySelector(sel); if (el) el.hidden = !on; };
        if (b.classList.contains('ckq-giay')) return set(b, 'da_ky_nop', 'Đã lưu cam kết.');
        if (b.classList.contains('ckq-sua')) { show('.ckq-sua', false); show('.ckq-ve', true); show('.ckq-thoi', true); return; }
        if (b.classList.contains('ckq-thoi') || b.classList.contains('ckq-no')) { show('.ckq-sua', true); show('.ckq-ve', false); show('.ckq-thoi', false); show('.ckq-ask', false); return; }
        if (b.classList.contains('ckq-ve')) { show('.ckq-ask', true); return; }
        if (b.classList.contains('ckq-yes')) return set(b, 'chua_ky', 'Đã đổi về Chưa ký.');
        if (b.classList.contains('ckq-xemky')) { try { kyView(await rpc('app_tl_signed', { p_employee: empOf(b) })); } catch (e) { showSaved(e.message, true); } return; }
        // tệp 189: ảnh bản giấy đã ký — tải / đổi / xem / xoá
        const box = b.closest('.ck-ph'); if (!box) return;
        if (b.classList.contains('ck-tai')) { box.querySelector('.ck-file').click(); return; }
        if (b.classList.contains('ck-xem')) { try { await ckView(box.dataset.path, 'Bản cam kết · ' + nameOf(b)); } catch (e) { showSaved(e.message, true); } return; }
        if (b.classList.contains('ck-xoa')) {
          if (!confirm('Xoá ảnh bản cam kết của ' + nameOf(b) + '? Trạng thái cam kết giữ nguyên.')) return;
          b.disabled = true;
          try { const old = await rpc('app_tl_commit_photo', { p_employee: empOf(b), p_path: null }); await ckDrop(old); flash('Đã xoá ảnh.'); rerender(); }
          catch (e) { showSaved(e.message, true); b.disabled = false; }
        }
      });
      box0.addEventListener('change', async (ev) => {
        const f = ev.target.closest('.ck-file'); if (!f || !f.files || !f.files[0]) return;
        const box = f.closest('.ck-ph'); const btn = box.querySelector('.ck-tai'); btn.disabled = true; btn.textContent = 'Đang tải…';
        let path = null;
        try {
          path = await ckUpload(empOf(f), f.files[0]);
          const old = await rpc('app_tl_commit_photo', { p_employee: empOf(f), p_path: path });
          await ckDrop(old); flash('Đã lưu ảnh bản cam kết.'); rerender();
        } catch (e) { await ckDrop(path); showSaved(e.message, true); btn.disabled = false; btn.textContent = box.dataset.path ? 'Đổi ảnh' : '＋ Ảnh bản giấy đã ký'; f.value = ''; }
      });
    },
  };
}

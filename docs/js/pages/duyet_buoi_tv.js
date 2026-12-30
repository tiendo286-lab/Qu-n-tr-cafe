// Người thử việc chưa có tài khoản (anh Tiến 30/12/2026): người được gõ tên lúc chốt ca (nhóm "Người ngoài / thử việc", hồ sơ gọn mã NG)
// hiện ở đầu Duyệt theo buổi kèm tổng số buổi đã làm. Nút "Tạo tài khoản cho người này" biến hồ sơ gọn thành nhân viên thật (giữ nguyên các ca đã làm),
// nút "Đã nghỉ việc" khi người đó bỏ ngang (ẩn khỏi danh sách này và danh sách chọn người; buổi đã làm giữ nguyên). Không đổi tiền, giờ công, x2.
// Máy chủ: tệp 365 (app_tv_ds / app_tv_tao / app_tv_nghi) — chỉ Chủ / Quản lý tổng có quyền Quản lý nhân viên. Tạo xong web cấp ngay mật khẩu tạm
// bằng hàm admin (temp_password, như nút Cấp mật khẩu tạm ở trang Nhân viên); cấp hỏng thì vẫn báo đã tạo tài khoản và chỉ chỗ cấp lại.
import { can } from '../app.js?v=2026.12.30.2';
import { adminFn, rpc } from '../sb.js?v=2026.12.30.2';
import { html, str } from '../ui.js?v=2026.12.30.2';
import { dmy } from '../tien.js?v=2026.12.30.2';

export const TV_CSS = `#db-tv .card{border:2px solid #6b3fa0;background:#fbf8ff;display:flex;flex-direction:column;gap:6px}#db-tv h3{margin:0;font-size:16px;color:#6b3fa0}.tv-r{border-top-color:#e6dcf5!important}
.tv-r{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding:8px 0}.tv-r:first-of-type{border-top:0}
.tv-w{min-width:0;overflow-wrap:anywhere}.tv-b{font-size:13px;color:var(--ink-2);margin-top:2px}.tv-n{font-weight:700;color:var(--primary-dark)}.tv-a{display:flex;gap:8px;flex-wrap:wrap}
.tv-f{flex-basis:100%;display:flex;flex-direction:column;gap:8px;background:var(--card);border:1px solid var(--line-strong);border-radius:10px;padding:10px}
.tv-cs{display:flex;flex-wrap:wrap;gap:6px 14px}.tv-ok{flex-basis:100%;background:var(--ok-soft,#e6f4ea);border-radius:8px;padding:8px 10px}.tv-ok.tv-mk{background:var(--warn-bg)}.tv-loi{color:var(--warn-ink);font-weight:600}`;

const boTV = (n) => String(n || '').replace(/\s*\(\s*th[uử]\s*vi[eệ]c\s*\)\s*/i, ' ').trim();

export async function veThuViec(box, { quan = [], onDoi } = {}) {
  if (!box) return;
  if (!can('quan_ly_nhan_vien')) { box.innerHTML = ''; return; }   // tệp 365: máy chủ chỉ cho người có quyền Quản lý nhân viên (như nút Cấp mật khẩu tạm)
  let L, mo = null, xong = null, loi = '';
  const tai = async () => { try { L = await rpc('app_tv_ds'); } catch (e) { L = null; loi = e.message || String(e); } };
  const ve = () => {
    if (!L) { box.innerHTML = loi ? str(html`<div class="alert off">Chưa đọc được danh sách người thử việc: ${loi}</div>`) : ''; return; }
    if (!L.length && !xong) { box.innerHTML = ''; return; }
    box.innerHTML = str(html`<div class="card"><h3>🆕 Người thử việc chưa có tài khoản <span class="pill warn">${L.length} người</span></h3>
      <div class="st-meta">Gõ tên lúc chốt ca. Đủ 2 buổi thử việc thì tạo tài khoản; bỏ ngang thì bấm Đã nghỉ việc.</div>
      ${xong ? html`<div class="${xong.mat_khau ? 'tv-ok' : 'tv-ok tv-mk'}" role="status">Đã tạo tài khoản cho <b>${xong.code} – ${xong.name}</b>. Tên đăng nhập <b>${xong.login}</b>${xong.mat_khau
        ? html` · mật khẩu tạm <b>${xong.mat_khau}</b> (đăng nhập lần đầu phải đổi).`
        : html`. <span class="tv-loi">Chưa cấp được mật khẩu tạm: ${xong.loi_mk}. Vào Nhân viên › Tài khoản của người này, bấm Cấp mật khẩu tạm.</span>`} Các buổi đã làm giữ nguyên.</div>` : ''}
      ${L.map((p) => html`<div class="tv-r" data-tv="${p.id}">
        <div class="tv-w"><b>${p.name}</b> <span class="pill warn">Người ngoài / thử việc</span>${p.n >= 2 ? html` <span class="pill ok">Đủ 2 buổi</span>` : ''}
          <div class="tv-b">Đã làm <span class="tv-n">${p.n} buổi</span> chưa có tài khoản${p.buoi.length ? ' · ' : ''}${p.buoi.map((b) => `${dmy(b.date).slice(0, 5)} ${b.branch} Ca ${b.shift}`).join(' · ')}</div></div>
        <div class="tv-a"><button type="button" class="btn sm" data-tao="${p.id}">Tạo tài khoản cho người này</button><button type="button" class="btn sm secondary danger" data-nghi="${p.id}">Đã nghỉ việc</button></div>
        ${mo === p.id ? html`<form class="tv-f" data-f="${p.id}">
          <label class="field"><span>Mã nhân viên (mã trên HRM)</span><input class="input" name="code" required maxlength="20" autocomplete="off" inputmode="numeric"></label>
          <label class="field"><span>Họ tên</span><input class="input" name="name" required maxlength="60" value="${boTV(p.name)}" autocomplete="off"></label>
          <div class="field"><span>Cơ sở làm việc</span><div class="tv-cs">${quan.map((q) => html`<label><input type="checkbox" class="check" name="cs" value="${q.id}" ${p.buoi.some((b) => b.branch_id === q.id) ? 'checked' : ''}> ${q.name}</label>`)}</div></div>
          <label class="field"><span>Số điện thoại (không bắt buộc)</span><input class="input" name="phone" inputmode="tel" maxlength="20" autocomplete="off" value="${p.phone || ''}"></label>
          <div class="dbs-e" role="alert" hidden></div>
          <div class="tv-a"><button type="button" class="btn sm secondary" data-thoi>Thôi</button><button type="submit" class="btn sm">Tạo tài khoản</button></div></form>` : ''}
      </div>`)}</div>`);
  };
  box.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tao) { mo = mo === Number(d.tao) ? null : Number(d.tao); xong = null; ve(); box.querySelector('[data-f] [name=code]')?.focus(); return; }
    if ('thoi' in d) { mo = null; ve(); return; }
    if (d.nghi) { const p = L.find((x) => x.id === Number(d.nghi));
      if (!confirm(`${p.name} đã nghỉ việc?\n\nNgười này sẽ không hiện ở đây và ở danh sách chọn người lúc chốt ca nữa. ${p.n} buổi đã làm giữ nguyên.`)) return;
      b.disabled = true; try { await rpc('app_tv_nghi', { p_id: p.id }); mo = null; xong = null; await tai(); ve(); onDoi?.(); } catch (er) { b.disabled = false; alert(er.message || er); } }
  };
  box.onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, id = Number(f.dataset.f), err = f.querySelector('.dbs-e'), sb = f.querySelector('[type=submit]');
    const p = { p_id: id, p_code: f.elements.code.value.trim(), p_name: f.elements.name.value.trim().replace(/\s+/g, ' '), p_branch_ids: [...f.querySelectorAll('[name=cs]:checked')].map((x) => Number(x.value)), p_phone: f.elements.phone.value.trim() || null };
    const bao = (t) => { err.textContent = t; err.hidden = false; };
    if (!p.p_code) return bao('Ghi mã nhân viên.'); if (p.p_name.length < 2) return bao('Ghi họ tên.'); if (!p.p_branch_ids.length) return bao('Chọn ít nhất một cơ sở.');
    sb.disabled = true; let r; try { r = await rpc('app_tv_tao', p); } catch (er) { sb.disabled = false; return bao(er.message || String(er)); }
    // tài khoản đã tạo: cấp mật khẩu tạm ngay (hàm admin đòi quyền Quản lý nhân viên, người đang làm); hỏng thì vẫn báo đã tạo + chỉ chỗ cấp lại
    let mat_khau = null, loi_mk = '';
    try { const k = await adminFn('temp_password', { account_id: r.account_id }); mat_khau = k?.password || null; if (!mat_khau) loi_mk = k?.message || 'máy chủ không trả mật khẩu'; }
    catch (er) { loi_mk = er.message || String(er); }
    xong = { ...r, mat_khau, loi_mk: String(loi_mk).replace(/[\s.]+$/, '') }; mo = null; await tai(); ve();
  };
  await tai(); ve();
}

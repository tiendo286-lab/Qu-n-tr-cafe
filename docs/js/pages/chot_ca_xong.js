// Trang "Chốt ca thành công" (anh Tiến duyệt bản vẽ 23/12/2026): hiện ngay sau khi gửi phiếu chốt ca, đủ cả phiếu,
// nút "Tải ảnh phiếu xuống" (một ảnh dài để gửi HRM, không phải chụp màn hình). Mở lại được từ phiếu đã gửi (#/ca/xong?id=).
// Chỉ xem — không ghi gì lên máy chủ. Nội dung dựng bằng chot_ca_xong_tinh.js (dùng chung với ảnh).
import { rpc } from '../sb.js?v=2026.12.23.20';
import { catalog } from '../data.js?v=2026.12.23.20';
import { $, html, showSaved } from '../ui.js?v=2026.12.23.20';
import { fmtSo, ketQuaChu, soDong, tenTep, xongModel } from '../chot_ca_xong_tinh.js?v=2026.12.23.20';
import { taiAnh, veAnh } from '../chot_ca_xong_anh.js?v=2026.12.23.20';

export const perm = 'chot_ca';

const CSS = html`<style>
.cx { max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
.cx-ok { text-align: center; padding: 4px 8px 2px; } .cx-ok .i { width: 58px; height: 58px; border-radius: 50%; background: #2f7d46; color: #fff; font-size: 34px; line-height: 58px; margin: 0 auto 6px; }
.cx-ok h1 { font-size: 22px; margin: 0; } .cx-ok .s { color: var(--ink-2); font-size: 14.5px; overflow-wrap: anywhere; }
.cx .btn.w { width: 100%; font-size: 16px; } .cx .h { text-align: center; color: var(--muted); font-size: 13px; }
.cx .card { padding: 12px 14px; margin: 0; } .cx h2 { font-size: 14px; margin: 0 0 4px; display: flex; justify-content: space-between; align-items: center; gap: 8px; text-transform: uppercase; letter-spacing: .02em; }
.cx h2 .pill { text-transform: none; }
.cx-r { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; padding: 6px 0; font-size: 14px; border-top: 1px solid var(--line-soft); }
.cx-r:first-of-type { border-top: 0; } .cx-r > div, .cx-r > span:first-child { min-width: 0; overflow-wrap: anywhere; } .cx-r > b { white-space: nowrap; }
.cx .m { font-size: 12.5px; color: var(--muted); margin-top: 2px; } .cx .e { color: var(--muted); font-size: 14px; padding: 4px 0; }
.cx-hop { border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; margin-top: 8px; } .cx-hop > b { display: block; font-size: 13.5px; margin-bottom: 2px; }
.cx-hop .cx-r { font-size: 13px; padding: 3px 0; border: 0; } .cx-hop .cx-r.dam { font-weight: 700; }
.cx-r .pill { flex: none; }
body.cx-chup .tabbar { display: none !important; }
</style>`;

const dong = (trai, phai, phu) => html`<div class="cx-r"><div>${trai}${phu ? html`<div class="m">${phu}</div>` : ''}</div>${phai}</div>`;

function trang(M, R) {
  const d = M.dau;
  const kq = M.ketQua || {};
  const kqDong = (lab, x) => (!kq.coSo || !x ? dong(lab, html`<span class="m" style="margin:0">Quản lý sẽ đối soát</span>`)
    : ((q) => dong(lab, html`<span class="pill ${q.ok ? 'ok' : 'warn'}">${q.chu}</span>`))(ketQuaChu(x.left)));
  const hop = (tieuDe, rows) => html`<div class="cx-hop"><b>${tieuDe}</b>${rows.map((r) => html`<div class="cx-r ${r.dam ? 'dam' : ''}"><span>${r.k}</span><span>${soDong(r)}</span></div>`)}</div>`;
  const tongNo = M.noMoi.reduce((s, x) => s + x.amount, 0);
  return html`
    <div class="cx-ok" id="cx-ok"><div class="i">✓</div><h1>Chốt ca thành công</h1>
      <div class="s">${d.quan} · Ca ${d.ca} · ${d.ngay}${d.gio ? ' · ' + d.gio : ''}</div>
      ${d.guiLuc || d.nguoiGui ? html`<div class="s">Gửi phiếu lúc <b>${d.guiLuc || '—'}</b> · người gửi <b>${d.nguoiGui || '—'}</b></div>` : ''}</div>
    <button type="button" class="btn w" id="cx-tai">⤓ Tải ảnh phiếu xuống</button>
    <div class="h">Lưu ảnh rồi gửi vào HRM — không cần chụp màn hình.</div>
    ${M.anTien ? html`<div class="alert info" data-an-tien>Bạn không có ca ở quán này ngày này nên phần tiền được ẩn.</div>` : html`
      <div class="card" id="cx-kq"><h2>Kết quả tiền</h2>${kqDong('Tiền mặt', kq.tm)}${kqDong('Chuyển khoản', kq.ck)}<div class="m">Quản lý sẽ đối soát lại.</div></div>
      <div class="card" id="cx-tien"><h2>Tiền trong ca</h2>${hop('Tiền mặt', M.tien.tm)}${hop('Chuyển khoản', M.tien.ck)}
        ${M.tien.tongFabi !== null ? html`<div class="cx-r" style="margin-top:6px"><span>Tổng doanh thu Fabi</span><b>${fmtSo(M.tien.tongFabi)}</b></div>` : ''}</div>
      <div class="card" id="cx-tc"><h2>Thu chi trong ca <span class="pill mute">${M.thuChi.length}</span></h2>
        ${M.thuChi.length ? M.thuChi.map((x) => dong(x.nd, html`<b>${x.amount > 0 ? '+' : ''}${fmtSo(x.amount)}</b>`, x.pm)) : html`<div class="e">Không có khoản thu chi nào.</div>`}
        ${M.luanChuyen ? dong('Luân chuyển tiền mặt → chuyển khoản', html`<b>${M.luanChuyen > 0 ? '+' : ''}${fmtSo(M.luanChuyen)}</b>`) : ''}</div>
      <div class="card" id="cx-no"><h2>Khách nợ <span class="pill mute">${M.noMoi.length ? `${M.noMoi.length} · ${fmtSo(tongNo)}` : '0'}</span></h2>
        ${M.noMoi.length ? M.noMoi.map((x) => dong(x.ten, html`<b>${fmtSo(x.amount)}</b>`, `Nợ mới trong ca · ${x.loai}${x.daTra ? ' · đã trả' : ''}`)) : html`<div class="e">Không có nợ mới trong ca.</div>`}
        ${M.traNo.map((x) => dong(`Khách trả nợ cũ: ${x.ten}`, html`<b>${fmtSo(x.amount)}</b>`, [x.pm, x.tu ? 'nợ từ ' + x.tu : ''].filter(Boolean).join(' · ')))}</div>`}
    <div class="card" id="cx-nguoi"><h2>Người làm ca <span class="pill mute">${M.nguoi.length}</span></h2>
      ${M.nguoi.length ? M.nguoi.map((x) => (x.nghi ? dong(x.ten, html`<span class="pill off">Nghỉ</span>`, x.nghi === 'nghỉ' ? '' : `Lý do: ${x.nghi}`) : dong(x.ten, html`<b>${x.gio}</b>`))) : html`<div class="e">Phiếu chưa có nhân viên.</div>`}</div>
    <div class="card" id="cx-bg"><h2>Bàn giao cho ca sau <span class="pill mute">${M.banGiao.length}</span></h2>
      ${M.banGiao.length ? M.banGiao.map((s) => html`<div class="cx-r"><span>${s}</span></div>`) : html`<div class="e">Không có việc bàn giao.</div>`}</div>
    <div class="card" id="cx-hang"><h2>Nhận hàng kho tổng</h2><div class="cx-r"><span>${M.hang}</span></div></div>
    <a class="btn secondary w" href="#/ca?ngay=${R.work_date}&cn=${R.branch_id}">Về trang Chốt ca</a>`;
}

export async function render({ params }) {
  const id = Number(params.id);
  if (!id) return { title: 'Chốt ca thành công', html: html`<div class="card">Thiếu mã phiếu ca.</div>` };
  const [R, cat] = await Promise.all([rpc('app_ca_get', { p_id: id }), catalog().catch(() => null)]);
  if (R.status !== 'hoan_thanh') {
    return { title: 'Chốt ca', html: html`${CSS}<div class="cx" id="cx"><div class="card" id="cx-chua"><b>Phiếu ca ${R.shift} ${R.branch_code} chưa gửi.</b>
      <div class="m">Gửi phiếu chốt ca xong thì trang này mới có.</div><a class="btn secondary w" style="margin-top:10px" href="#/ca/phieu?id=${id}">Vào phiếu chốt ca</a></div></div>` };
  }
  const sh = cat ? cat.branchShifts(R.branch_id).find((x) => x.name === R.shift) || null : null;
  const M = xongModel(R, { gio: sh });
  return {
    title: 'Chốt ca thành công',
    html: html`${CSS}<div class="cx" id="cx">${trang(M, R)}</div>`,
    mount(root) {
      document.body.classList.add('cx-chup');
      window.addEventListener('hashchange', function bo() { if (!location.hash.startsWith('#/ca/xong')) { document.body.classList.remove('cx-chup'); window.removeEventListener('hashchange', bo); } });
      const nut = $('#cx-tai', root || document);
      nut?.addEventListener('click', async () => {
        const cu = nut.textContent; nut.disabled = true; nut.textContent = 'Đang tạo ảnh…';
        try { const kq = await taiAnh(await veAnh(M), tenTep(R)); if (kq === 'tai') showSaved('Đã tải ảnh phiếu về máy'); }
        catch (e) { showSaved(e.message || 'Không tạo được ảnh.', true); }
        finally { nut.disabled = false; nut.textContent = cu; }
      });
    },
  };
}

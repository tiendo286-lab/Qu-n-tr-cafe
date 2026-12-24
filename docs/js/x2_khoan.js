// Khoản cộng x2 cho người CHUYỂN QUÁN làm hộ (anh Tiến chốt 23/12/2026: "Chữ + nút điền sẵn", "Chốt, làm đi").
// Người chuyển quán (lịch ở quán này, làm ở quán khác cùng buổi) không bao giờ được x2 trên web (luật 30/11, máy chủ tự bỏ x2).
// Muốn trả thêm thì Chủ / Quản lý tổng thêm một KHOẢN CỘNG nhập tay (bảng bc_hrm_khoan, hàm app_bc_hrm_khoan_save sẵn có — quyền, khoá tháng,
// không tự thêm cho mình đều do máy chủ kiểm). Nút ở trang Duyệt theo buổi mở khung điền sẵn: người, ngày, quán làm hộ,
// số tiền = giờ trên phiếu × lương giờ trong file Báo cáo lương HRM (cùng cách tính x2 của Bảng lương), nội dung.
// KHÔNG đẩy lên HRM (anh Tiến: "khi đối soát lương tôi sẽ tạo phiếu"). Không đổi luật x2, cách tính lương, cách duyệt.
import { rpc } from './sb.js?v=2026.12.23.20';
import { vnd } from './tien.js?v=2026.12.23.20';
import { $$, dialog, html, str } from './ui.js?v=2026.12.23.20';
import { gio2, ngan, x2kCo, x2kLyDo, x2kTinh } from './x2_khoan_tinh.js?v=2026.12.23.20';

// ---- đọc máy chủ (nhớ theo tháng trong lúc trang mở) ----
const nho = new Map();
const docThang = (m) => { if (!nho.has(m)) nho.set(m, Promise.all([
  rpc('app_bc_hrm_khoan', { p_month: m }).then((r) => (Array.isArray(r) ? r : [])).catch(() => null),
  rpc('app_bc_hrm_file', { p_month: m }).then((r) => r?.luong?.data || null).catch(() => null)]).then(([KTs, L]) => ({ KTs, L })));
  return nho.get(m); };

export const x2kMoi = () => nho.clear();   // vẽ lại bảng / mở trang: đọc lại khoản (có thể vừa thêm / xoá ở trang Đối soát lương HRM)

// Đánh dấu các nút đã có khoản: "✓ Đã cộng 120.000đ" (vẫn bấm được để xem / thêm nữa). Nút: [data-x2k] có data-e, data-d.
export async function x2kDanhDau(root) {
  const nut = $$('[data-x2k]', root).filter((b) => b.dataset.e && b.dataset.d); if (!nut.length) return;
  for (const m of [...new Set(nut.map((b) => b.dataset.d.slice(0, 7)))]) {
    const { KTs } = await docThang(m); if (!KTs) continue;
    nut.filter((b) => b.dataset.d.startsWith(m)).forEach((b) => { const co = x2kCo(KTs, b.dataset.e, b.dataset.d), t = co.reduce((s, k) => s + Number(k.tien || 0), 0);
      b.textContent = co.length ? `✓ Đã cộng ${vnd(t)}` : '+ Thêm khoản cộng x2'; b.classList.toggle('on', co.length > 0); });
  }
}

// 23/12 (anh Tiến: "nên hiện ở trang này để t dễ theo dõi" → chọn Duyệt theo buổi): nhãn ở dòng tên người chuyển quán (bảng theo ca).
// Chỗ giữ [data-x2kn] (data-e, data-d, data-lam = có làm hộ ai trong ca): đã có khoản → "x2 bằng khoản cộng 132.000đ";
// chưa có mà có làm hộ → "Chuyển quán làm hộ — chưa cộng x2" + nút "+ Cộng x2" ([data-x2kb], trang tự gắn việc bấm); không làm hộ ai → ẩn.
export async function x2kNhan(root) {
  const o = $$('[data-x2kn]', root).filter((b) => b.dataset.e && b.dataset.d); if (!o.length) return;
  for (const m of [...new Set(o.map((b) => b.dataset.d.slice(0, 7)))]) {
    const { KTs } = await docThang(m); if (!KTs) continue;
    o.filter((b) => b.dataset.d.startsWith(m)).forEach((b) => { const co = x2kCo(KTs, b.dataset.e, b.dataset.d), t = co.reduce((s, k) => s + Number(k.tien || 0), 0);
      b.hidden = !co.length && b.dataset.lam !== '1'; b.classList.toggle('co', co.length > 0);
      b.innerHTML = str(co.length ? html`<span class="x2p-x2kt" title="${co.map((k) => k.ly_do).join('; ')}">x2 bằng khoản cộng ${vnd(t)}</span>`
        : html`<span class="x2p-x2kt chua">Chuyển quán làm hộ — chưa cộng x2</span> <button type="button" class="x2p-chip" data-x2kb>+ Cộng x2</button>`); });
  }
}

// Mở khung. o = { e, ma, ten, ngay, cs, ca, gio, thay } — e: mã người làm hộ, ma: mã NV (tra lương giờ HRM), cs: mã quán làm hộ.
export async function moX2Khoan(o, sauLuu) {
  const m = String(o.ngay || '').slice(0, 7), { KTs, L } = await docThang(m), t = x2kTinh(L, o.ma, o.ngay, o.gio), co = x2kCo(KTs, o.e, o.ngay);
  const ld = x2kLyDo({ thay: o.thay, ca: o.ca, ngay: o.ngay, cs: o.cs, gio: t.gio, lg: t.lg }), dm = `${o.ngay.slice(8, 10)}/${o.ngay.slice(5, 7)}`;
  const cach = t.tien ? html`${gio2(t.gio)} giờ trên phiếu × ${ngan(t.lg)}đ lương giờ HRM = <b>${vnd(t.tien)}</b>. Sửa được trước khi Lưu.`
    : !(t.gio > 0) ? 'Chưa có số giờ làm hộ — tự gõ số tiền.' : L ? 'File lương HRM tháng này không có lương giờ của người này — tự gõ số tiền.' : 'Chưa có file Báo cáo lương HRM tháng này — tự gõ số tiền.';
  const d = dialog(html`<form class="stack" id="x2k-f" style="gap:10px"><h3 style="margin:0">Thêm khoản cộng x2</h3>
    <div class="st-meta">${o.ten} · ngày ${dm} · tính vào lương ${o.cs}</div>
    <div class="st-meta">Người này chuyển quán nên web không cho x2. Khoản cộng này thay cho phần x2.</div>
    ${co.length ? html`<div class="alert warn" id="x2k-co">Ngày này đã có ${co.length} khoản cộng x2: ${co.map((k) => `${vnd(k.tien)} (${k.ly_do})`).join('; ')}. Lưu nữa là thêm một khoản mới.</div>` : ''}
    <div class="st-meta" id="x2k-cach">${cach}</div>
    <label class="field"><span>Số tiền (đồng)</span><input class="input" name="tien" inputmode="numeric" autocomplete="off" value="${t.tien ? ngan(t.tien) : ''}"></label>
    <label class="field"><span>Nội dung (ghi vào phiếu trên HRM)</span><input class="input" name="ly_do" maxlength="200" autocomplete="off" value="${ld}"></label>
    <div class="st-meta">Khoản chỉ nằm trên web (không tự đẩy lên HRM) — anh Tiến lập phiếu trên HRM khi đối soát lương.</div><div data-err></div>
    <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
  const f = d.querySelector('form'), dong = () => d.close(), loi = (s) => { d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error" id="x2k-loi">${s}</div>`); };
  d.querySelector('[data-x]').addEventListener('click', dong);
  f.tien.addEventListener('input', () => { const s = f.tien.value.replace(/\D/g, ''); f.tien.value = s ? ngan(s) : ''; });
  f.addEventListener('submit', async (ev) => { ev.preventDefault(); const nut = f.querySelector('[type=submit]'), tien = Number(f.tien.value.replace(/\D/g, '')), noi = f.ly_do.value.trim();
    if (!(tien > 0)) { loi('Nhập số tiền.'); return; } if (!noi) { loi('Ghi nội dung.'); return; }
    nut.disabled = true;
    try { await rpc('app_bc_hrm_khoan_save', { p_id: null, p_emp: Number(o.e), p_ngay: o.ngay, p_cs: o.cs, p_cong: true, p_tien: tien, p_ly_do: noi });
      nho.delete(m); dong(); sauLuu?.(`Đã thêm khoản cộng ${vnd(tien)} cho ${o.ten} (chỉ trên web, chưa lên HRM).`); }
    catch (e) { nut.disabled = false; loi(e.message); } });
  return d;
}

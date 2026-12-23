// Khung "Tự lấy từ HRM" ở Chốt tháng › Bảng lương theo ngày — nói chuyện với tiện ích "Milano — Lấy số liệu HRM" (cong_cu/hrm_chrome)
// như khung Đồng bộ từ Fabi (fabi_sync.js). Máy không cài tiện ích (điện thoại, máy khác) thì chỉ hiện một dòng nhắc, không có nút.
import { $, html } from './ui.js?v=2026.12.23.17';

// Mã công khai của tiện ích = tính từ thư mục cài trên máy (Mac mini: ~/Milano_tien_ich/hrm_chrome). Không phải khoá đăng nhập.
export const HRM_EXT = ['hlkhaikhddgbbdpkddmlbgoddobofejb'];
const gio = (t) => (t ? new Date(t).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '');
const TRANG = { da_luu: 'đã lưu số liệu mới', giong: 'HRM không đổi so với bản đang lưu', da_chot: 'tháng đã chốt bảng công nên không ghi đè' };

export const hrmSyncHtml = () => html`<div class="bln-row" id="hrm-sync" data-ket="cho" style="gap:8px;font-size:13px"><span class="st-meta" id="hrm-sync-tt">Tự lấy từ HRM: đang kiểm tra tiện ích…</span>
  <button type="button" class="btn sm secondary" id="hrm-sync-chay" hidden style="display:none">Lấy lại số liệu HRM</button></div>`;

// Trạng thái tiện ích → một câu cho tháng đang xem (hàm thuần để bài thử gọi).
export function cauTrangThai(s, month) {
  const ml = `${month.slice(5)}/${month.slice(0, 4)}`, x = s.last?.[month];
  if (s.status === 'running') return { chu: `Tự lấy từ HRM: ${s.message || 'đang chạy…'}`, chay: true };
  const tt = x?.loi && (!x.at || x.loiAt > x.at) ? `lần thử ${gio(x.loiAt)} chưa lấy được — ${x.loi}` : x?.at ? `lần lấy gần nhất ${gio(x.at)} — ${TRANG[x.trang] || 'xong'}` : `chưa lấy tháng ${ml} lần nào`;
  return { chu: `Tự lấy từ HRM (mỗi sáng 08:30${s.enabled ? '' : ' — ĐANG TẮT'}): ${tt}.`, loi: !!(x?.loi && (!x.at || x.loiAt > x.at)), chay: false };
}

// .btn có display riêng nên chỉ gắn hidden thì nút vẫn hiện (máy chưa cài tiện ích vẫn thấy nút) → ẩn / hiện cả bằng style
const hienNut = (b, co) => { if (!b) return; b.hidden = !co; b.style.display = co ? '' : 'none'; };

export function mountHrmSync(month, onSaved) {
  const rt = globalThis.chrome?.runtime;
  let alive = true, found = null, timer = null, dangChay = false;
  const ask = (id, msg) => new Promise((ok, no) => {
    if (!rt?.sendMessage) { no(Error('NO_EXTENSION')); return; }
    let xong = false;
    const t = setTimeout(() => { if (!xong) { xong = true; no(Error('NO_EXTENSION')); } }, 8000);
    try {
      rt.sendMessage(id, msg, (r) => {
        const err = rt.lastError; if (xong) return; xong = true; clearTimeout(t);
        if (err || !r || r.state?.bridgeVersion !== 1) no(Error(r?.error || 'NO_EXTENSION')); else ok(r.state);
      });
    } catch (_) { clearTimeout(t); no(Error('NO_EXTENSION')); }
  });
  const hoi = async (msg) => {
    for (const id of found ? [found] : HRM_EXT) { try { const s = await ask(id, msg); found = id; return s; } catch (_) { /* thử mã sau */ } }
    found = null; throw Error('NO_EXTENSION');
  };
  const ve = (s) => {
    const o = $('#hrm-sync'); if (!alive || !o) return;
    const c = cauTrangThai(s, month);
    o.dataset.ket = 'co'; $('#hrm-sync-tt').textContent = c.chu; $('#hrm-sync-tt').className = c.loi ? 'red' : 'st-meta';
    const b = $('#hrm-sync-chay'); hienNut(b, true); b.disabled = c.chay;
    if (dangChay && !c.chay && s.month === month && s.last?.[month]?.trang === 'da_luu') onSaved?.();   // vừa lưu số liệu mới → vẽ lại trang
    dangChay = c.chay;
  };
  const khongCo = () => { const o = $('#hrm-sync'); if (!alive || !o) return; o.dataset.ket = 'khong'; hienNut($('#hrm-sync-chay'), false);
    $('#hrm-sync-tt').textContent = 'Tự lấy từ HRM: chạy trên máy Mac ở quán mỗi sáng 08:30 (máy này chưa cài tiện ích).'; };
  const lamMoi = async () => { try { ve(await hoi({ v: 1, type: 'state' })); } catch (_) { khongCo(); } };
  $('#hrm-sync-chay').onclick = async (ev) => {
    if (!ev.isTrusted) return;
    if (!confirm(`Lấy lại Báo cáo lương HRM tháng ${month.slice(5)}/${month.slice(0, 4)}?\n\nMáy cài tiện ích sẽ mở HRM, bấm Tính lại lương (khi tháng chưa Chốt tháng và HRM chưa gửi phiếu lương), bấm Xuất (khoảng 2–5 phút) rồi lưu lên web, thay file đang lưu. Không sửa lịch / phiếu trên HRM.`)) return;
    $('#hrm-sync-chay').disabled = true;
    try { ve(await hoi({ v: 1, type: 'run', month })); } catch (_) { khongCo(); }
  };
  lamMoi(); timer = setInterval(() => { if (!document.hidden) lamMoi(); }, 4000);
  return () => { alive = false; clearInterval(timer); };
}

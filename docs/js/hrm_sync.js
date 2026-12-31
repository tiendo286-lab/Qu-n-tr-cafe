// Khung "Tự lấy từ HRM" ở Chốt tháng › Bảng lương theo ngày — nói chuyện với tiện ích "Milano — Lấy số liệu HRM" (cong_cu/hrm_chrome)
// như khung Đồng bộ từ Fabi (fabi_sync.js). Máy không cài tiện ích (điện thoại, máy khác) thì chỉ hiện một dòng nhắc, không có nút.
import { $, html } from './ui.js?v=2026.12.30.4';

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

// onSaved = lượt lấy tháng này vừa lưu số liệu mới · onKet({ trang: 'giong' | 'da_chot' | 'loi', loi }) = lượt CHÍNH trang này nhờ (chay) xong mà không có số mới
const BAN = 'Tự lấy từ HRM: tiện ích đang bận (máy đang sửa HRM, hoặc đang lấy tháng khác) nên chưa lấy lại được — lát nữa bấm lại.';
const ngu = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
export function mountHrmSync(month, onSaved, onKet) {
  const rt = globalThis.chrome?.runtime;
  // cho = lúc bắt đầu (started) của lượt trang này vừa nhờ · banLuc = lúc tiện ích bỏ lệnh vì đang bận (hiện câu bận ~15 giây)
  let alive = true, found = null, timer = null, dangChay = false, cho = null, banLuc = 0;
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
    const c = cauTrangThai(s, month), ban = !c.chay && !!banLuc && Date.now() - banLuc < 15000;
    o.dataset.ket = 'co'; $('#hrm-sync-tt').textContent = ban ? BAN : c.chu; $('#hrm-sync-tt').className = c.loi ? 'red' : ban ? 'vang' : 'st-meta';
    const b = $('#hrm-sync-chay'); hienNut(b, true); b.disabled = c.chay;
    // lượt của tháng này vừa xong (lần hỏi trước thấy đang chạy, hoặc lượt chính trang này nhờ — kể cả lúc thẻ ẩn không hỏi): xét kết quả CỦA LƯỢT ĐÓ — lượt lỗi giữ
    //   trang cũ của lần trước nên chỉ tính lần lấy từ lúc lượt bắt đầu (rà soát lần 6: trước lượt lỗi mà lần trước "đã lưu" vẫn vẽ lại trang như vừa có số mới)
    if (!c.chay && s.month === month && s.started && (dangChay || (cho && cho === s.started))) {
      const x = s.last?.[month] || {}, moi = !!x.at && x.at >= s.started, cua = cho === s.started; cho = null;
      if (moi && x.trang === 'da_luu') onSaved?.();   // vừa lưu số liệu mới → vẽ lại trang
      else if (cua) onKet?.({ trang: moi ? x.trang || 'giong' : 'loi', loi: moi ? '' : x.loi || s.message || '' });
    }
    dangChay = c.chay;
  };
  const khongCo = () => { const o = $('#hrm-sync'); if (!alive || !o) return; o.dataset.ket = 'khong'; hienNut($('#hrm-sync-chay'), false);
    $('#hrm-sync-tt').textContent = 'Tự lấy từ HRM: chạy trên máy Mac ở quán mỗi sáng 08:30 (máy này chưa cài tiện ích).'; };
  const lamMoi = async () => { try { ve(await hoi({ v: 1, type: 'state' })); } catch (_) { khongCo(); } };
  // Lấy lại số liệu HRM — nút của khung này và nút Kiểm tra ở bước 7 thẻ Cuối tháng (rà soát 31/12 lần 5: nút đó trước bấm hộ bằng .click(), bị chặn vì không phải
  // bấm thật nên tiện ích không chạy mà trang vẫn báo đã nhờ). Chỉ nhận cú bấm thật của người dùng (ev.isTrusted — bài thử / mã khác bấm hộ thì bỏ qua).
  // Trả 'gui' = tiện ích đã nhận lượt lấy tháng này · 'huy' = anh bấm Huỷ · 'ban' = tiện ích bỏ lệnh vì đang bận (máy đang sửa HRM / đang lấy tháng khác — tiện ích vẫn
  //   trả lời như thường, rà soát lần 6) · 'khong' = chưa gửi được (không phải bấm thật, máy chưa cài / tiện ích không trả lời, tiện ích đang chạy)
  const chay = async (ev) => {
    const b = $('#hrm-sync-chay'); if (!ev?.isTrusted || !alive || !b || b.hidden || b.disabled) return 'khong';
    if (!confirm(`Lấy lại Báo cáo lương HRM tháng ${month.slice(5)}/${month.slice(0, 4)}?\n\nMáy cài tiện ích sẽ mở HRM, bấm Tính lại lương (khi tháng chưa Chốt tháng và HRM chưa gửi phiếu lương), bấm Xuất (khoảng 2–5 phút) rồi lưu lên web, thay file đang lưu. Không sửa lịch / phiếu trên HRM.`)) return 'huy';
    b.disabled = true;
    try { const nhan = (x) => x?.status === 'running' && x.month === month;
      let s = await hoi({ v: 1, type: 'run', month });
      if (!nhan(s)) { await ngu(1000); if (!alive) return 'khong'; s = await hoi({ v: 1, type: 'state' }); }   // tiện ích ghi trạng thái chậm: hỏi lại một lần
      if (nhan(s)) { cho = s.started || null; banLuc = 0; } else banLuc = Date.now();
      ve(s); return nhan(s) ? 'gui' : 'ban'; }
    catch (_) { khongCo(); return 'khong'; }
  };
  $('#hrm-sync-chay').onclick = (ev) => { chay(ev); };
  lamMoi(); timer = setInterval(() => { if (!document.hidden) lamMoi(); }, 4000);
  const dung = () => { alive = false; clearInterval(timer); };
  dung.chay = chay;   // trang lương gọi cho nút Kiểm tra (bước 7)
  return dung;
}

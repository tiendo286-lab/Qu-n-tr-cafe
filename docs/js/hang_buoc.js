// Thanh 6 bước của một phiếu kho — DÙNG CHUNG cho trang Hàng hoá (danh sách), trang một phiếu, danh sách cũ (dự phòng)
// và màn nhận hàng của nhân viên (4 bước đầu). 18/12/2026 anh Tiến hỏi "giao diện của nhân viên, quản lý, kế toán đã đồng bộ chưa"
// → chọn "Sửa cả 3 chỗ": mọi màn tính bước bằng cùng một hàm (buocCua của hang_ivt_tinh.js), cùng tên bước, cùng màu.
// ① Lên phiếu → ② Nhận hàng + ảnh → ③ Quản lý soát → ④ Kế toán soát → ⑤ Nhập kho IVT → ⑥ Trả kho
import { html } from './ui.js?v=2026.12.23.12';
import { buocCua, ghepPhieu } from './hang_ivt_tinh.js?v=2026.12.23.12';

export const BUOC_CSS = html`<style>
  .ivt-bs { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 0; margin: 4px 0 2px; }
  .ivt-b { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2px; padding: 0 4px; min-width: 0; font-size: 13px; }
  .ivt-b::before { content: ''; position: absolute; top: 15px; left: -50%; width: 100%; height: 3px; background: var(--line); z-index: 0; }
  .ivt-b:first-child::before { display: none; } .ivt-b.xong::before, .ivt-b.dang::before { background: var(--ok-ink); }
  .ivt-b .ivt-tr { position: relative; z-index: 1; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; background: var(--card); border: 2px solid var(--line); color: var(--muted); }
  .ivt-b.xong .ivt-tr { background: var(--ok-ink); border-color: var(--ok-ink); color: #fff; }
  .ivt-b.dang .ivt-tr { background: var(--warn-bg); border-color: var(--warn-ink); color: var(--warn-ink); box-shadow: 0 0 0 4px var(--warn-bg); }
  .ivt-b.dang.do .ivt-tr { background: #fde7e5; border-color: #b3261e; color: #b3261e; box-shadow: 0 0 0 4px #fde7e5; }
  .ivt-b .ivt-bt { font-weight: 700; } .ivt-b .ivt-bc { overflow-wrap: anywhere; color: var(--muted); }
  .ivt-b.xong .ivt-bc { color: var(--ok-ink); } .ivt-b.dang .ivt-bc { color: var(--warn-ink); font-weight: 600; } .ivt-b.dang.do .ivt-bc { color: #b3261e; }
  .ivt-b.sau { opacity: .55; }
  .ivt-b.xong.canh .ivt-bc { color: var(--warn-ink); font-weight: 600; }
  .ivt-bs.n4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  @media (max-width: 640px) { .ivt-bs { grid-template-columns: 1fr; gap: 4px; } .ivt-b { flex-direction: row; text-align: left; gap: 8px; padding: 0; } .ivt-b::before { display: none; } .ivt-b .ivt-tr { width: 26px; height: 26px; flex: none; font-size: 13px; } .ivt-b .ivt-bt { flex: none; } .ivt-bs.n4 { grid-template-columns: 1fr; }
    .ivt-bs.gon { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0; } .ivt-bs.gon .ivt-b { flex-direction: column; text-align: center; gap: 2px; padding: 0 2px; font-size: 12px; }
    .ivt-bs.gon .ivt-b::before { display: block; top: 12px; } .ivt-bs.gon .ivt-b:first-child::before { display: none; } .ivt-bs.gon .ivt-b .ivt-tr { width: 24px; height: 24px; font-size: 12px; } .ivt-bs.gon .ivt-b .ivt-bt { flex: initial; } .ivt-bs.gon .ivt-bc { display: none; } }
</style>`;

// Một lần nhận (dạng app__nh_json) → phiếu của trang Hàng hoá. tt: dòng thanh toán kho của phiếu (app_hh_tt) nếu đọc được;
// con: phiếu con hàng thừa chưa ghép phiếu kho (gộp vào phiếu gốc như trang danh sách).
export function phieuCua(d, tt, con) {
  if (!d) return null;
  const rows = [d, ...(con || []).filter((c) => c && c.split_from === d.id)];
  return ghepPhieu({ rows }, tt ? { rows: [tt] } : null).find((p) => p.id === Number(d.id)) || null;
}

// n = 6: quản lý / kế toán / Chủ · n = 4 (nhân viên): tới Kế toán soát. bam: trang danh sách bấm vòng tròn để xem thông tin bước.
// gon: điện thoại vẫn xếp ngang (màn nhân viên nhiều thẻ) · chu = false: bỏ dòng chữ nhỏ dưới tên bước (màn nhân viên: thẻ đã có nhãn + từng món).
export function thanhBuoc(p, { n = 6, bam = false, gon = false, chu = true } = {}) {
  const { buoc, dang: d0 } = buocCua(p); const dang = Math.min(d0, n);
  return html`<span class="ivt-bs${n === 4 ? ' n4' : ''}${gon ? ' gon' : ''}" data-dang="${dang + 1}" data-mac="${buoc[Math.min(d0, 5)].k}">${buoc.slice(0, n).map((b, i) => html`<span class="ivt-b ${i < dang ? 'xong' + (b.kieu !== 'ok' ? ' canh' : '') : i === dang ? 'dang' + (b.kieu === 'off' ? ' do' : '') : 'sau'}" data-b="${b.k}"><span class="ivt-tr" title="${bam ? 'Bấm để xem thông tin bước này' : b.ten}">${i < dang ? '✓' : i + 1}</span><span class="ivt-bt">${b.ten}</span>${chu ? html`<span class="ivt-bc">${b.chu}</span>` : ''}</span>`)}</span>`;
}

// Chữ trạng thái ngắn cho nhãn đầu thẻ / đầu trang: "Bước 5: Nhập kho IVT" hoặc "Xong" (đủ 6 bước)
export function nhanBuoc(p) {
  const { buoc, dang } = buocCua(p);
  return dang >= 6 ? { xong: true, chu: 'Xong' } : { xong: false, chu: `Bước ${dang + 1}: ${buoc[dang].ten}` };
}

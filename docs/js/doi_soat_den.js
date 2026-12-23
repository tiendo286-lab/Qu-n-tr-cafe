// Phần còn lại của đối soát ca kiểu đèn xanh / đỏ (bước 43). Phần đèn đã bỏ 17/12/2026 — trang đối soát ca mới thay từ 29/11.
// Còn giữ: trường số liệu của từng mục + kiểu khung mục, phiếu ca đang dùng.
import { html } from './ui.js?v=2026.12.23.11';

// bước 67: trường số liệu của từng mục (giống app__ca_item_fields trên máy chủ)
export const ITEM_FIELDS = { thoi_gian: ['rev_start', 'rev_end'], doanh_thu: ['total_revenue', 'pos_cash', 'pos_transfer', 'cups', 'opening_cash', 'ipos_opening', 'pos_debt', 'pos_diff'],
  tien_mat: ['cash_counted', 'opening_cash', 'pos_cash', 'moves'], chuyen_khoan: ['reported_transfer', 'pos_transfer', 'moves'], thu_chi: ['moves'], cong_no: ['debts'],
  nhan_su: ['staff'], nhap_hang: ['goods_status', 'goods_note', 'goods'] };
export const ALL_FIELDS = [...new Set(Object.values(ITEM_FIELDS).flat())];

export const DEN_CSS = html`<style>
  .den-list { display: flex; flex-direction: column; gap: 6px; }
  .den-done { border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; background: var(--subtle, #f7f2ea); }
  .den-done > summary { display: flex; gap: 10px; align-items: center; cursor: pointer; list-style: none; font-size: 14px; }
  .den-done > summary::-webkit-details-marker { display: none; }
  .den-done > summary .den-dot { background: var(--ok-line); } .den-done .den-more { margin-left: auto; white-space: nowrap; }
  @media (max-width: 760px) { .den-row { padding: 6px 8px; gap: 8px; } .den-row .st-meta { font-size: 12px; } .den-row .btn.sm { padding: 5px 10px; } }
  .den-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 8px 10px; border: 1px solid var(--line); border-radius: 10px; }
  .den-row.done > :not(.den-edit) { opacity: .5; }
  .den-acts { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }
  .den-row.r { border-color: var(--off-line); } .den-row.g { border-color: var(--ok-line); } .den-row.w { border-style: dashed; opacity: .8; }
  .den-dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; background: var(--line-strong); }
  .den-row.g .den-dot, .den-row.done .den-dot { background: var(--ok-line); } .den-row.r .den-dot { background: var(--off-line); }
  .den-t { display: flex; flex-direction: column; min-width: 0; } .den-t .st-meta { overflow-wrap: anywhere; }
</style>`;

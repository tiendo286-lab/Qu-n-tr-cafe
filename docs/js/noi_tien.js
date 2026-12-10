// Dòng nhỏ ngay dưới mỗi phiếu tiền (tệp 287, anh Tiến chốt 07/12/2026): nơi · ai ghi · giờ ghi · loại tiền.
// Máy chủ gửi sẵn noi ("Ca Chiều 14/11" / "Ngoài ca 03/11"), noi_ca (mã ca để mở), ai, luc, sua_luc, luc_kieu; lần thu nợ dùng thu_noi / thu_noi_ca / thu_ai / thu_luc.
// Chỉ để hiện — không đổi số. Bài thử: jsc -m kiem_tra/noi_tien.mjs
import { html, raw } from './ui.js?v=2026.12.10.30';

const gio = (t) => (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(t || '') ? `${t.slice(11, 16)} ${t.slice(8, 10)}/${t.slice(5, 7)}` : '');
const LAP = ['Phiếu ca', 'Quản lý tạo'];   // chữ cũ chỉ nói ai ghi — dòng mới đã có "Nhân viên ghi / Quản lý ghi (tên)"
const TIEN = { tm: 'Tiền mặt', tien_mat: 'Tiền mặt', muon: 'Tiền mặt', ck: 'Chuyển khoản', chuyen_khoan: 'Chuyển khoản' };

// các ý của dòng dưới: [nơi, mã ca, phần còn lại]; o.thu = vẽ lần thu nợ, o.meta = false bỏ chữ meta, o.them = ý thêm cuối dòng, o.dau = chữ đứng trước nơi (vd "Thu nợ: ")
function y(x, o = {}) {
  if (!x) return null;
  const t = o.thu;
  const noi = t ? x.thu_noi : x.noi; if (!noi) return null;
  const ai = t ? x.thu_ai : x.ai;
  const meta = !t && o.meta !== false && x.meta && x.meta !== ai && !LAP.includes(x.meta) ? x.meta : '';
  const luc = t ? x.thu_luc : x.luc;
  const g = gio(luc) ? `${!t && x.luc_kieu === 'gui_phieu' ? 'gửi phiếu ' : ''}${gio(luc)}` : '';
  const sua = !t && gio(x.sua_luc) ? `sửa ${gio(x.sua_luc)}` : '';
  const tien = TIEN[t ? x.collect_kind || x.paid_kind : x.pm || x.kind] || '';   // dòng ghi nợ: loại tiền lúc ghi; lần thu: loại tiền lúc trả (Công nợ gửi paid_kind)
  return [noi, t ? x.thu_noi_ca : x.noi_ca, [[ai, meta].filter(Boolean).join(', '), g, sua, tien, ...(o.them || [])].filter(Boolean)];
}

export const noiChu = (x, o) => { const v = y(x, o); return v ? (o?.dau || '') + [v[0], ...v[2]].join(' · ') : ''; };

export function dongDuoi(x, o) {
  const v = y(x, o); if (!v) return '';
  return html`<div class="nt-duoi">${o?.dau || ''}${v[1] ? html`<a href="#/ca/phieu?id=${v[1]}">${v[0]}</a>` : v[0]}${v[2].map((s) => ` · ${s}`)}</div>`;
}

export const NT_STYLE = raw('<style>.nt-duoi { font-size: 12px; line-height: 1.35; color: var(--muted); overflow-wrap: anywhere; margin-top: 2px; } .nt-duoi a { color: inherit; text-decoration: underline; }</style>');

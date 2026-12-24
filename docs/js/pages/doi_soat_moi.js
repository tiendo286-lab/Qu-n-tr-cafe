// Trang đối soát ca mới (#/ca/doi-soat-moi?id=<ca>), chạy song song trang cũ (#/ca/doi-soat?id=). Đợt 1: xem · đợt 2: sửa tại chỗ (luật mới máy chủ tệp 173 —
// sửa tự do tới khi Hoàn thành; rpc() tự đổi hàm sửa tiền sang app_ds2_*, xem ds2.js) · đợt 3: Hoàn thành gộp, Mở lại, Duyệt phần việc.
// Khối số máy Fabi / nợ của ca / tiền mặt đếm và mọi hộp thoại dùng lại của Sổ thu chi (stcMoi / stcPart / stcBind); lưu xong: tích / Để sau / chọn nhóm
// đổi tại chỗ, thao tác khác đọc lại dữ liệu của ca rồi vẽ lại riêng phần thân #dsm-body (không vẽ lại cả trang).
// Thiết kế: tai_lieu/superpowers/specs/2026-11-24-trang-doi-soat-ca-moi-design.md · Kế hoạch: tai_lieu/superpowers/plans/2026-11-24-trang-doi-soat-ca-moi-dot-1.md
// 3 trang: ① Phần việc · ② Tiền (Số máy Fabi, Tiền mặt, Chuyển khoản — từng khoản thu / chi và tổng) · ③ Hoàn thành (còn thiếu, xác nhận).
// Đọc: app_ca_get, sổ tháng của Sổ thu chi (app_stc_month + app_stc_people), app_ca_ds_tuan một ngày, app_ca_ds_con; số tính bằng hàm của Sổ thu chi nên khớp trang cũ.
import { rpc } from '../sb.js?v=2026.12.24.2';
import { kemVer, kiemMoi } from '../sua_nhan_su.js?v=2026.12.24.2';
import { loadHelpers, pickedId, pickerHtml, wirePicker } from '../chon_nguoi_ca.js?v=2026.12.24.2';
import { $, $$, dialog, html, raw, showSaved, str } from '../ui.js?v=2026.12.24.2';
import { fmt, parseMoney } from '../tien.js?v=2026.12.24.2';
import { CV_CSS, CV_STATE, mountCover } from '../nghi_thay.js?v=2026.12.24.2';
import { DG_CSS, mountReportEval } from '../danh_gia.js?v=2026.12.24.2';
import { SHIFT_ORDER, caChecks, caGaps, dsChecks, dsCtx } from '../so_thu_chi_tinh.js?v=2026.12.24.2';
import { stcBind, stcCatSelect, stcGap, stcMoi, stcPart, stcStyle, stcDuBind, stcDuBox, stcDuList, stcTlRow } from './so_thu_chi.js?v=2026.12.24.2';   // cùng bản với trang cũ (phieu_ca.js); số ?v= tăng khi phát hành
import { DOI_SO_NGUON, doiSoChia, doiSoDong, doiSoViec, thangVn } from '../doi_so_tinh.js?v=2026.12.24.2';
import { BASIC, CHK_LABEL, WORK_LABEL, canStep, caBook, confirmKeys, confirmList, firstStep, gapView, mergeRecon, missingList, moneyLeftList, pageState, staffPayload, stepState, workParts } from '../doi_soat_moi_tinh.js?v=2026.12.24.2';

export const perm = 'doi_soat';

const TABS = [['viec', '① Phần việc'], ['tien', '② Tiền'], ['xong', '③ Hoàn thành']];
const WD = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const dayName = (iso) => { const s = String(iso || ''); const d = new Date(s + 'T00:00:00'); return `${WD[d.getDay()] || ''} ${s.slice(8, 10)}/${s.slice(5, 7)}`; };
const rank = (s) => { const i = SHIFT_ORDER.indexOf(s); return i < 0 ? 99 : i; };
const money = (n) => fmt(n) || '0';
const signedM = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
const HAND = { khop: 'Khớp', lech: 'Lệch', can_dem_lai: 'Lệch — cần đếm lại cùng người ca trước', cho_ca_truoc: 'Chờ ca trước gửi phiếu', chua_dem: 'Chưa đếm nhận két',
  khong_ca_truoc: 'Không có ca trước', rut_quy: 'Khớp (phần dư nộp quỹ khi giao ca)' };

const CSS = `<style>
.dsm{--dsm-thu-bg:#edf6e8;--dsm-thu-line:#8fbf7a;--dsm-thu-ink:#24502a;--dsm-chi-bg:#fdeeec;--dsm-chi-line:#e7a39b;--dsm-chi-ink:#8a2a22;display:grid;gap:12px;max-width:760px;margin:0 auto}
.dsm-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap}
.dsm-head h1{margin:0;font-size:22px;line-height:1.25;min-width:0}
.dsm-head h1 small{display:block;font-size:13px;font-weight:400;color:var(--muted)}
.dsm-tools{display:flex;gap:8px;flex-wrap:wrap}
.dsm-note{background:var(--warn-bg);border:1px solid var(--warn-line);color:var(--warn-ink);border-radius:12px;padding:9px 12px;font-size:14px}
.dsm-note a{color:var(--warn-ink);font-weight:700}
.dsm-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.dsm-tabs button{min-height:44px;border-radius:10px;border:1px solid var(--line-strong);background:var(--card);color:var(--ink-2);font:inherit;font-size:14px;font-weight:700;padding:4px 6px;cursor:pointer;line-height:1.2}
.dsm-tabs button[aria-selected="true"]{background:var(--forest);border-color:var(--forest);color:#fffdfa}
.dsm-tabs .mk{display:block;font-size:12px;font-weight:600}
.dsm-card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;display:grid;gap:8px;min-width:0}
.dsm-card>*{min-width:0}   /* 29/11: khối con (vd Nghỉ & làm thay có ô chọn chữ dài) phải co theo màn hình điện thoại, không đẩy thẻ rộng ra */
.dsm-card h2{margin:0;font-size:15px;display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}
.dsm-chip{display:inline-flex;align-items:center;font-size:12.5px;font-weight:700;border-radius:999px;padding:2px 9px}
.dsm-chip.ok{background:var(--ok-bg);color:var(--ok-ink)}.dsm-chip.warn{background:var(--warn-bg);color:var(--warn-ink)}.dsm-chip.off{background:var(--off-bg);color:var(--off-ink)}.dsm-chip.kt{background:var(--subtle);color:var(--muted)}
.dsm-row{display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap}
.dsm-row>span{min-width:0;color:var(--ink-2);overflow-wrap:anywhere}
.dsm-row>b{font-variant-numeric:tabular-nums;white-space:nowrap}
.dsm-sub{font-size:12.5px;color:var(--muted)}
.dsm-grp{font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;margin-top:4px}
.dsm-grp.thu{color:var(--dsm-thu-ink)}.dsm-grp.chi{color:var(--dsm-chi-ink)}
.dsm-it{border:1px solid var(--line-strong);border-radius:10px;padding:7px 10px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 10px}
.dsm-it.thu{background:var(--dsm-thu-bg);border-color:var(--dsm-thu-line)}.dsm-it.chi{background:var(--dsm-chi-bg);border-color:var(--dsm-chi-line)}
.dsm-it .k{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.dsm-it.thu .k,.dsm-it.thu .a{color:var(--dsm-thu-ink)}.dsm-it.chi .k,.dsm-it.chi .a{color:var(--dsm-chi-ink)}
.dsm-it .t{overflow-wrap:anywhere;color:var(--ink)}
.dsm-it .a{grid-row:1/span 2;grid-column:2;align-self:center;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.dsm-it .m{grid-column:1/-1;font-size:12px;color:var(--muted);display:flex;gap:6px;flex-wrap:wrap}
.dsm-who{border:1px solid var(--line);border-radius:6px;padding:0 5px;background:var(--card)}
.dsm-tot{border-top:1px dashed var(--line-strong);padding-top:3px;font-weight:700}
.dsm-tot.thu span,.dsm-tot.thu b{color:var(--dsm-thu-ink)}.dsm-tot.chi span,.dsm-tot.chi b{color:var(--dsm-chi-ink)}
.dsm-must{border-top:1.5px solid var(--ink-2);padding-top:4px;font-weight:700}
.dsm-gap.bad b{color:var(--off-ink)}.dsm-gap.ok b{color:var(--ok-ink)}
.dsm-tick{display:flex;gap:7px;align-items:flex-start;font-size:13.5px}
.dsm-tick i{font-style:normal;width:18px;flex:none}
#dsm-missing{margin:0;padding-left:20px;display:grid;gap:4px}
#dsm-missing li{cursor:pointer;color:var(--off-ink)}
#dsm-missing li span{color:var(--muted);font-size:12.5px}
.dsm-confirm{background:var(--warn-bg);border:1px solid var(--warn-line);border-radius:12px;padding:10px 12px;display:grid;gap:4px}
.dsm-confirm ol{margin:0;padding-left:20px}
.dsm-nav{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}
.dsm-tk{width:100%;text-align:left;border:1px solid var(--line);border-radius:10px;background:var(--card);padding:7px 10px;font:inherit;cursor:pointer;color:var(--ink)}
.dsm-tk[aria-pressed="true"]{background:var(--ok-bg);color:var(--ok-ink)}
.dsm-tk:disabled{cursor:default;opacity:.7}
.dsm-it[data-ed]{cursor:pointer}.dsm-it[data-ed]:hover{filter:brightness(.97)}
.dsm-it .m select{max-width:100%;min-width:0}
.dsm-add{justify-self:start}
.dsm-gl{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;border:1px dashed var(--line-strong);border-radius:10px;padding:7px 10px}
.dsm-gl span{min-width:0;overflow-wrap:anywhere}
.dsm-old{min-width:0;overflow-wrap:anywhere}.dsm-old .stc-part{margin:0}
.stc-moi-hide{display:none!important}
#dsm [hidden]{display:none!important}   /* mỗi bước một trang: .dsm{display:grid} không được đè thuộc tính hidden (lỗi 24/11 — 3 bước hiện chồng) */
.dsm-st{display:grid;gap:4px;border-bottom:1px dashed var(--line);padding-bottom:6px}.dsm-st:last-of-type{border-bottom:0}
.dsm-stb{justify-self:start}
.dsm-ho{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid var(--line);border-radius:10px;padding:7px 10px}
.dsm-ho>span:first-child{min-width:0;overflow-wrap:anywhere;flex:1 1 200px}.dsm-hoa{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.dsm-err2:not(:empty){background:var(--off-bg);color:var(--off-ink);border:1px solid var(--off-line,var(--line));border-radius:10px;padding:9px 12px;white-space:pre-wrap}
.dsm-after{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dsm-step{display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:10px}
.dsm-step>.dsm-sub,.dsm-step>.dsm-left{flex-basis:100%}
.dsm-left ul{margin:4px 0 0;padding-left:20px}.dsm-left li{color:var(--off-ink)}
.dsm-tabs button[data-lock]{opacity:.55}
.dsm-sum-l{margin:0;padding-left:20px;display:grid;gap:2px;font-size:13.5px}.dsm-sum-l li{overflow-wrap:anywhere}.dsm-sum-l span{color:var(--muted)}
.dsm-sum-left li{color:var(--off-ink)}
.dsm-sum-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px}
.dsm-sum-b{border:1px solid var(--line);border-radius:10px;padding:8px 10px;display:grid;gap:4px;min-width:0}
.dsm-sum-must{border-top:1.5px solid var(--ink-2);padding-top:4px;font-weight:700}
.dsm-gb{border:1.5px solid var(--warn-line,var(--line-strong));border-radius:10px;padding:8px 10px;display:grid;gap:4px;background:var(--warn-bg)}
.dsm-gb.xong,.dsm-gb.nho{border-color:var(--ok-line,var(--line));background:var(--ok-bg)}.dsm-gb.chua{border-color:var(--off-line,var(--line-strong));background:var(--off-bg)}
.dsm-gs{font-weight:700}.dsm-gb.chua .dsm-gs{color:var(--off-ink)}.dsm-gb.xong .dsm-gs,.dsm-gb.nho .dsm-gs{color:var(--ok-ink)}.dsm-gb .dsm-row>span{flex:1 1 160px}
/* tệp 276: khung Tiền chuyển khoản đi ra (kiểu riêng, không phải khối chênh lệch .dsm-gb) */
.dsm-ck{border:1.5px solid var(--ok-line,var(--line));border-radius:10px;padding:8px 10px;display:grid;gap:4px;background:var(--ok-bg)}.dsm-ck.chua{border-color:var(--off-line,var(--line-strong));background:var(--off-bg)}
.dsm-ck.chua .dsm-gs{color:var(--off-ink)}.dsm-ck .dsm-row>span{flex:1 1 160px}
#dsm-sum .dsm-row>b{white-space:normal;text-align:right;overflow-wrap:anywhere;min-width:0;flex:0 1 auto}#dsm-sum .dsm-row>span{flex:1 1 140px}
.dsm-tl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:-2px 0 8px 12px}.dsm-tl .pill{white-space:normal;overflow-wrap:anywhere}
.dsm-ckr>span:first-child{flex:1 1 180px;min-width:0;overflow-wrap:anywhere}.dsm-ckr .dsm-hoa{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
.dsm-ckopt{display:flex;gap:10px;align-items:flex-start;padding:10px;border:1px solid var(--line);border-radius:10px;cursor:pointer}.dsm-ckopt>span{display:grid;gap:2px;min-width:0}
.dsm-ckopt:has(input:checked){border-color:var(--accent,var(--line-strong));background:var(--ok-bg)}
/* tệp 280: kế toán đổi số */
.dsm-dso{display:grid;gap:8px}.dsm-dso-1{background:var(--warn-bg);border:1.5px solid var(--warn-line);color:var(--warn-ink);border-radius:12px;padding:10px 12px;display:grid;gap:4px;min-width:0;overflow-wrap:anywhere}
.dsm-dso-l{margin:2px 0;padding-left:18px;font-size:14px}.dsm-dso-l li.tien{font-weight:700}.dsm-dso-l s{opacity:.7}
.dsm-dso-mo{font-weight:700}.dsm-dso-v ol{margin:2px 0 0;padding-left:20px;font-size:14px}
.dsm-dsols summary{cursor:pointer;font-weight:700}.dsm-dso-h{border-top:1px dashed var(--line);padding:6px 0;font-size:14px;overflow-wrap:anywhere}
</style>`;

// ô tích: k = mã mục quản lý tự tích → nút bấm được (bộ bắt sự kiện của Sổ thu chi gọi app_stc_tick); không k → chỉ hiện trạng thái
const tick = (on, text, k = null, ro = false) => (k ? html`<button type="button" class="dsm-tick dsm-tk" data-tick="${k}" aria-pressed="${on ? 'true' : 'false'}" ${ro ? raw('disabled') : ''}><i>${on ? '✓' : '☐'}</i><span>${text}</span></button>`
  : html`<div class="dsm-tick"><i>${on ? '✓' : '☐'}</i><span>${text}</span></div>`);

// ---------------- nạp dữ liệu ----------------
const VQ_SEEN = new Set();   // ca đã thấy có phiếu Chuyển tiền về quỹ trong phiên (sau khi lưu thì ca hết âm, vẫn phải hiện phiếu để xoá được)
let REFRESH = null;   // móc Sổ thu chi gọi sau mỗi lần lưu (đặt khi mount)
// prev = trạng thái trước (Tính lại / sau khi lưu): ca không còn lần kế toán đổi số đang chờ thì dùng lại, không hỏi thêm máy chủ (giữ số lượt hỏi khi Tính lại)
async function loadShift(id, prev) {
  const R0 = await rpc('app_ca_get', { p_id: id });
  // VÙNG KHOÁ (anh Tiến chốt 28/11, như trang cũ): không có quyền đối soát ca này (can_recon / recon_note) hoặc nhân viên chưa hoàn thành phiếu → chặn cả trang, không tải số tiền
  if (!(R0.can_recon && R0.status === 'hoan_thanh')) return { gate: R0 };
  const R = R0;
  const [M, ds, con, RC, DSO] = await Promise.all([
    stcMoi({ cn: R.branch_id, thang: String(R.work_date).slice(0, 7), ds: id, hook: (msg, info) => (REFRESH ? REFRESH(msg, info) : null) })
      .then((x) => x, (e) => ({ err: e.message || String(e) })),
    rpc('app_ca_ds_tuan', { p_branch: R.branch_id, p_from: R.work_date, p_to: R.work_date }).catch(() => []),
    rpc('app_ca_ds_con', { p_branch: R.branch_id }).catch(() => []),
    rpc('app_ca_recon', { p_id: id })   // đợt 4: phần việc theo bản đối soát (quản lý đã sửa), như trang cũ
      // tệp 206: không đọc được (ca đang chờ kế toán) → vẫn lấy danh sách NGƯỜI LÀM quản lý đã sửa, để lần sửa sau không đè lần trước
      .catch(() => rpc('app_ca_recon_work', { p_id: id }).then((w) => (w ? { work: w } : null), () => null)),
    prev && !(prev.dso || []).some((x) => !x.xong_at) ? (prev.dso || [])   // tệp 280: kế toán đổi số của ca (khung vàng + lịch sử) — hỏi khi mở trang hoặc còn dòng chờ
      : rpc('app_ca_doi_so', { p_report: id }).catch(() => []),
  ]);
  const D = M.D || null; const a = M.a || null;
  const ca = a ? a.c : D ? (D.cas || []).find((c) => Number(c.id) === Number(id)) || null : null;
  // tệp 273: ngân hàng ca nhận âm (bank_ck < 0 — cùng số máy chủ dùng) hoặc ca vừa có phiếu trong phiên này → hỏi thêm phiếu Chuyển tiền về quỹ
  // (chỉ hỏi khi cần, để mỗi lần Tính lại không thêm một lượt hỏi máy chủ)
  // tệp 276: hỏi thêm khi chuyển khoản của ca thiếu (> 5.000) hoặc ca có phiếu chi chuyển khoản / phiếu về quỹ (sổ tháng có bank_ca trỏ về ca) — để khung "Tiền chuyển khoản đi ra" hiện đủ
  const ckGap = ca && D ? caBook(D, ca).ck.gap : null;
  const hasOut = !!ca && Object.values((D && D.bank_ca) || {}).some((v) => Number(v && v.id) === Number(id));
  const VQ = ca && ((ca.bank_ck != null && Number(ca.bank_ck) < 0) || (ckGap != null && ckGap < -5000) || hasOut || VQ_SEEN.has(Number(id))) ? await rpc('app_ca_ve_quy', { p_report: id }).catch(() => null) : null;
  if (VQ) VQ_SEEN.add(Number(id));
  const dsRow = (ds || []).find((x) => Number(x.id) === Number(id)) || null;
  const err = M.err || (D && !ca ? 'Chưa có số liệu phần tiền của ca này (ca chưa có trong sổ tháng của cơ sở).' : null);
  const RR = mergeRecon(R0, RC);
  return { R: RR, D, a, ca, dsRow, con: con || [], err, st: ca ? pageState(D, ca, RR, dsRow) : null, vq: VQ || null, dso: Array.isArray(DSO) ? DSO : [] };
}

function nextUnfinished(con, R) {   // như trang cũ (phieu_ca.js)
  const ok = (x) => x.st !== 'kt' && Number(x.id) !== Number(R.id);
  const i = con.findIndex((x) => Number(x.id) === Number(R.id));
  if (i >= 0) return [...con.slice(i + 1), ...con.slice(0, i)].find(ok) || null;
  const key = (x) => `${x.date || x.work_date}|${rank(x.shift)}`; const me = key(R);
  return con.filter(ok).find((x) => key(x) > me) || con.find(ok) || null;
}

// ---------------- trạng thái từng phần ----------------
const workMark = (S) => { const left = S.st ? S.st.viec.left : Object.keys(WORK_LABEL).filter((k) => !(S.R.checks || {})[k]).map((k) => WORK_LABEL[k]); return left; };
const gapChip = (b) => (b.real == null ? html`<span class="dsm-chip kt">⏳ chờ kế toán</span>`
  : Math.abs(b.gap) <= 5000 ? html`<span class="dsm-chip ok">✓ khớp${b.gap ? ' (lệch nhỏ ' + signedM(b.gap) + ')' : ''}</span>`
  : html`<span class="dsm-chip ${b.gap < 0 ? 'off' : 'warn'}">⚠ ${b.gap < 0 ? 'thiếu' : 'dư'} ${fmt(Math.abs(b.gap))}</span>`);
// đi lần lượt 3 bước (anh Tiến 24/11): bước sau khoá 🔒 tới khi xong bước trước
const stepOf = (S) => stepState(S.D, S.ca, S.R, S.dsRow);
const tabMark = (S, k) => {
  const st = stepOf(S); if (!canStep(st, k)) return '🔒';
  if (k === 'viec') { if (st.viec) return '✓'; const l = workMark(S); return l.length ? `⚠ ${l.length}` : '⚠'; }
  if (k === 'tien') { if (!S.st) return '!'; if (st.wait) return '⏳'; return st.tien ? '✓' : `⚠ ${S.st.tien.left}`; }
  return st.xong ? '✓ xong' : '';
};

// ---------------- trang ① Phần việc ----------------
// Đợt 4: làm đủ phần việc ngay tại trang (không dẫn sang trang cũ): sửa / thêm / bỏ người làm (bản đối soát), nghỉ & làm thay, đánh giá,
// công việc bàn giao cho ca sau (giao thành việc), Duyệt phần việc. Đã đối soát (recon_status hoàn thành): máy chủ chặn sửa → chỉ xem.
const hm = (x) => (x ? String(x).slice(0, 5) : '');
const isW = (s) => !(s.worked === 0 || s.worked === false);
// việc #8: việc bàn giao các ca trước chưa xong (app_ca_get → carried) — chỉ xem, để quản lý biết ca này đã nhận những việc gì
const dm = (iso) => `${String(iso || '').slice(8, 10)}/${String(iso || '').slice(5, 7)}`;
const carriedCard = (R) => { const L = R.carried || []; if (!L.length) return '';
  const left = L.filter((x) => !x.done_at).length;
  return html`<section class="dsm-card" id="dsm-carried"><h2>Việc chưa xong từ ca trước <span class="dsm-sub">${left ? `còn ${left} việc` : 'đã xong hết'}</span></h2>
    ${L.map((x) => html`<div class="dsm-ho"><span>${x.content || ''} <span class="dsm-sub">· ca ${x.from_shift || ''} ${dm(x.from_date)}</span></span><span class="dsm-hoa">${x.done_at ? html`<span class="dsm-chip ok">${x.done_report_id === R.id ? 'Ca này làm xong' : 'Đã xong'}</span>`
      : x.task_id ? html`<span class="dsm-chip warn">Chưa xong · ở Công việc</span>` : html`<span class="dsm-chip warn">Chưa xong</span>`}</span></div>`)}
    <div class="dsm-sub">Việc chưa xong tự hiện ở các ca sau cho tới khi làm xong.</div></section>`; };
function viecPane(S) {
  const R = S.R; const staff = R.staff || []; const ho = R.handover || [];
  const ro = R.recon_status === 'hoan_thanh';
  const odd = staff.some((s) => !isW(s) || (s.source && s.source !== 'lich'));
  const h = R.cash_hand; const wp = workParts(R); const done = !!(S.ca && S.ca.done);
  return html`<section class="dsm-card"><h2>Nhân viên <span class="dsm-sub">${staff.filter(isW).length} người làm</span></h2>
      ${staff.length ? staff.map((s, i) => { const nm = `${s.code ? s.code + ' – ' : ''}${s.name || 'NV ' + s.employee_id}`;
        return html`<div class="dsm-st"><div class="dsm-row"><span>${nm}${s.source && s.source !== 'lich' ? html` <span class="dsm-sub">(hỗ trợ / ngoài lịch)</span>` : ''}${s.pay_cash ? html` <span class="dsm-sub">· trả lương tiền mặt${s.cash_paid ? ' ' + money(s.cash_paid) : ''}</span>` : ''}</span>
          <b>${isW(s) ? `${hm(s.time_in) || '—'} – ${hm(s.time_out) || '—'}` : 'Nghỉ' + (s.absent_reason ? ': ' + s.absent_reason : '')}</b></div>
          ${s.note ? html`<div class="dsm-sub">Ghi chú: ${s.note}</div>` : ''}
          ${ro ? '' : html`<button type="button" class="btn sm secondary dsm-stb" data-dsmst="${i}">Sửa</button>`}</div>`; })
        : html`<div class="dsm-sub">Phiếu chưa có nhân viên.</div>`}
      ${ro ? '' : html`<button type="button" class="btn sm secondary dsm-add" id="dsm-staffadd">+ Thêm người hỗ trợ</button>`}
      ${(R.checks || {}).nhan_su && !ro ? html`<div class="dsm-sub">Nhân sự đã duyệt — sửa người làm thì web tự bỏ duyệt Nhân sự, duyệt lại ở nút Duyệt phần việc.</div>` : ''}</section>
    <section class="dsm-card"><h2>Nghỉ & làm thay ${odd ? '' : html`<span class="dsm-sub">không ai nghỉ / làm thay</span>`}</h2><div id="dsm-cv-sum"></div><div id="dsm-cv"></div></section>
    <section class="dsm-card"><div id="dsm-dg"></div></section>
    <section class="dsm-card"><h2>Bàn giao ca</h2>
      ${!h ? html`<div class="dsm-row"><span>Nhận két ca trước</span><b>Ca đầu ngày</b></div>`
        : html`<div class="dsm-row"><span>Nhận két ca trước</span><b>${HAND[h.state] || h.state || '—'}</b></div>
          ${h.counted != null ? html`<div class="dsm-row"><span>Ca này đếm nhận</span><b>${money(h.counted)}</b></div>` : ''}
          ${h.prev_cash != null ? html`<div class="dsm-row"><span>Ca trước để lại</span><b>${money(h.prev_cash)}</b></div>` : ''}
          ${h.gap ? html`<div class="dsm-row"><span>Lệch khi giao két</span><b>${signedM(h.gap)}</b></div>` : ''}`}
      <div class="dsm-row"><span>Hàng kho tổng nhận trong ca</span><b>${R.goods_status === 'khong' || !R.goods_status ? 'không có' : R.goods_status}</b></div></section>
    <section class="dsm-card"><h2>Công việc bàn giao cho ca sau <span class="dsm-sub">${ho.length} việc</span></h2>
      ${ho.length ? ho.map((x, i) => html`<div class="dsm-ho"><span>${x.content || ''}</span><span class="dsm-hoa">${x.done_at ? html`<span class="dsm-chip ok">Đã xong</span>` : x.task_id ? html`<span class="dsm-chip warn">Đã giao việc${x.task_assignee ? ' cho ' + x.task_assignee : ''}</span>` : ''}
          ${!ro && !x.task_id && !x.done_at ? html`<button type="button" class="btn sm secondary" data-dsmho="${i}">Sửa</button>` : ''}
          ${!ro && R.can_recon && x.id && !x.task_id && !x.done_at ? html`<button type="button" class="btn sm secondary" data-dsmgiao="${x.id}">+ Giao thành việc</button>` : ''}</span></div>`)
        : html`<div class="dsm-sub">Không có việc bàn giao.</div>`}
      ${ro ? '' : html`<button type="button" class="btn sm secondary dsm-add" id="dsm-hoadd">+ Thêm việc bàn giao</button>`}</section>
    ${carriedCard(R)}
    <section class="dsm-card"><h2>Duyệt phần việc</h2>
      ${Object.keys(WORK_LABEL).map((k) => tick(!!(R.checks || {})[k], WORK_LABEL[k] + ((R.checks || {})[k] ? ' — đã duyệt' : ' — chưa duyệt')))}
      ${workMark(S).length ? html`<div class="dsm-sub">Còn: ${workMark(S).join(', ')}.</div>` : ''}
      ${wp.blocked.map((t) => html`<div class="alert warn">⚠ ${t} — nhân viên ca này cùng người ca trước đếm lại ở <a href="#/ca/phieu?id=${R.id}">phiếu chốt ca ›</a></div>`)}
      ${!(R.checks || {}).nhap_hang && (((S.dsRow || {}).viec || {}).thieu || []).some((t) => /nhập hàng/i.test(t)) ? html`<div class="alert warn" id="dsm-goods">Ca này còn hàng kho tổng chưa đối soát — làm ở <a href="#/hang-hoa/doi-soat?cn=${R.branch_id}">Nhận hàng hoá ›</a></div>` : ''}
      </section>
    <div class="dsm-step">${wp.parts.length && !done && !ro && !wp.blocked.length
        ? html`<button type="button" class="btn" id="dsm-next1">✓ Duyệt phần việc (${wp.parts.map((k) => WORK_LABEL[k]).join(', ')}), sang bước 2: Tiền ›</button>`
        : html`<button type="button" class="btn" id="dsm-next1" ${wp.blocked.length && !done ? raw('disabled') : ''}>Sang bước 2: Tiền ›</button>`}
      ${wp.blocked.length && !done ? html`<div class="dsm-sub">Chưa sang bước 2 được: ${wp.blocked.join(', ')}.</div>` : ''}</div>`;
}

// ---------------- khối chênh lệch: xử lý thế nào (anh Tiến 24/11 "muốn hiện rõ") ----------------
const GST = (v) => ({ nho: '✓ Lệch nhỏ ≤ 5.000 — coi như khớp', xong: '✓ Đã xử lý hết', cho_duyet: '⏳ Đã chọn cách xử lý — chờ Chủ duyệt',
  de_sau: `🟠 Để sau — còn ${money(v.remain)} chưa xử lý`, chua: `⚠ Còn ${money(v.remain)} chưa chọn cách xử lý` })[v.state];
const gapBlock = (x, ticks, act = '') => { const v = gapView(x, ticks);
  return html`<div class="dsm-gb ${v.state}"><div class="dsm-row"><span><b>Chênh lệch ${v.pm === 'ck' ? 'chuyển khoản' : 'tiền mặt'}: ${v.kind === 'du' ? 'DƯ' : 'THIẾU'} ${money(v.total)}</b></span>${act}</div>
    ${v.lines.length ? html`<div class="dsm-sub">Đã xử lý bằng:</div><ul class="dsm-sum-l">${v.lines.map((l) => html`<li>${l.how}${l.who ? ' — ' + l.who : ''}: <b>${money(l.amount)}</b>${l.note ? html` <span>· ${l.note}</span>` : ''}</li>`)}</ul>`
      : v.state === 'nho' ? '' : html`<div class="dsm-sub">Chưa có cách xử lý nào.</div>`}
    <div class="dsm-gs">${GST(v)}</div></div>`; };

// ---------------- trang ② Tiền ----------------
// khoản của ca sửa / xoá được ở trang mới: như máy chủ cho (can_edit) + luật mới — phiếu ca thu khác / chi và luân chuyển, khi ca chưa Hoàn thành
const canEd = (D, ca, it) => !!it && !it.void && !D.locked && !D.ext && !ca.done
  && (it.can_edit || (it.src === 'move' && it.meta === 'Phiếu ca' && ['chi', 'khac'].includes(it.col)) || (it.src === 'move' && it.col === 'lc'));
function bookSec(S, b, pm, ticks) {
  const { D, ca } = S; const isTm = pm === 'tm'; const ro = !!D.locked || !!ca.done;
  const item = (x) => (D.items || []).find((i) => i.id === x.id);
  const box = (x, cls) => { const it = item(x); const ed = canEd(D, ca, it); const sel = cls === 'chi' && x.col === 'chi' && it ? stcCatSelect(D, it) : null;
    // tệp 276: "→ Trừ lương" / "Bỏ chuyển" nằm NGOÀI khung bấm-để-sửa (khỏi mở nhầm hộp sửa)
    const tl = cls === 'chi' && x.col === 'chi' && it ? stcTlRow(D, it, !ro && canEd(D, ca, it)) : '';
    return html`<div class="dsm-it ${cls}" ${ed ? raw(`data-ed="${String(x.id).replace(/["<>&]/g, '')}" role="button" tabindex="0"`) : ''}><span class="k">${x.kind}</span><span class="a">${cls === 'thu' ? '+' : '−'}${money(x.amount)}</span><span class="t">${x.title || '—'}</span>
    <span class="m"><span class="dsm-who">${x.who}</span>${sel || (cls === 'chi' && x.col === 'chi' ? (x.cat ? html`<span>Nhóm: ${x.cat}</span>` : it?.no_cost ? html`<span>Không tính chi phí</span>` : html`<span style="color:var(--off-ink)">chưa chọn nhóm</span>`) : '')}${it && !it.cat && it.no_cost && ((D.khong_tinh || {})[it.id] || {}).ly_do ? html`<span class="dsm-lydo">Lý do: ${D.khong_tinh[it.id].ly_do}</span>` : ''}${ed ? html`<span>· bấm để sửa / xoá</span>` : ''}</span></div>${tl}`; };
  // tệp 276: nút thêm ở phần Chuyển khoản mặc định hình thức Chuyển khoản (data-pm); bỏ nút "Phiếu chi chuyển khoản" cũ — thay bằng khung Tiền chuyển khoản đi ra (ckRaBox)
  const addBtn = (book) => (ro ? '' : html`<button type="button" class="btn sm secondary dsm-add" data-addca="${ca.id}" data-book="${book}" data-pm="${isTm ? 'tm' : 'ck'}">+ Thêm khoản ${book === 'thu' ? 'thu' : 'chi'}</button>`);
  const realLabel = isTm ? (ca.cash_mode === 'ca' ? 'Quản lý đếm được' : 'Tiền mặt trong két') : 'Ngân hàng nhận (kế toán nhập)';
  const gl = (D.items || []).filter((x) => x.ca_id === ca.id && x.col === 'lech' && !x.void && x.pm === pm);
  const pend = caGaps(D.items || [], ca.id).some((g) => g.pm === pm && !(g.small || g.done || g.wait));
  const sau = (ca.ticks || []).includes('sau_' + pm);
  return html`<section class="dsm-card dsm-sec" data-pm="${pm}"><h2>${isTm ? 'Tiền mặt' : 'Chuyển khoản'} ${gapChip(b)}</h2>
    ${isTm ? html`<div class="dsm-row"><span>Mở ca</span><b>${money(b.start)}</b></div>` : ''}
    <div class="dsm-row"><span>+ Bán ${isTm ? 'tiền mặt' : 'chuyển khoản'} (máy Fabi)</span><b>${money(b.ban)}</b></div>
    <div class="dsm-grp thu">Khoản thu</div>
    ${b.thu.length ? b.thu.map((x) => box(x, 'thu')) : html`<div class="dsm-sub">không có</div>`}
    ${addBtn('thu')}
    <div class="dsm-row dsm-tot thu"><span>Tổng thu</span><b>${money(b.tongThu)}</b></div>
    <div class="dsm-grp chi">Khoản chi</div>
    ${b.chi.length ? b.chi.map((x) => box(x, 'chi')) : html`<div class="dsm-sub">không có</div>`}
    ${addBtn('chi')}
    <div class="dsm-row dsm-tot chi"><span>Tổng chi</span><b>${money(b.tongChi)}</b></div>
    <div class="dsm-row dsm-must" data-pm="${pm}" data-v="${b.must}"><span>= ${isTm ? 'Phải có' : 'Phải nhận'}</span><b>${money(b.must)}</b></div>
    <div class="dsm-row"><span>${realLabel}</span><b>${b.real == null ? '⏳ chờ kế toán' : money(b.real)}</b></div>
    <div class="dsm-row dsm-gap ${b.real == null ? '' : Math.abs(b.gap) <= 5000 ? 'ok' : 'bad'}" data-pm="${pm}"><span>Lệch = thực nhận − ${isTm ? 'phải có' : 'phải nhận'}</span><b>${b.real == null ? '—' : b.gap === 0 ? '✓ khớp' : signedM(b.gap)}</b></div>
    ${gl.map((x) => gapBlock(x, ca.ticks || [], x.gap && !D.locked ? html`<button type="button" class="btn sm" data-dsmgap="${x.id}">Xử lý lệch</button>` : ''))}
    ${stcDuList(D, ca.id).filter((g) => g.pm === pm).map((g) => stcDuBox(D, g))}
    ${pm === 'ck' ? ckRaBox(S, b) : ''}
    ${pend && !ro ? html`<button type="button" class="dsm-tick dsm-tk" data-dssau="${pm}" aria-pressed="${sau ? 'true' : 'false'}"><i>${sau ? '✓' : '☐'}</i><span>Để sau (xử lý lệch sau — ca hiện 🟠 tới khi xong)</span></button>` : ''}
    ${ticks}</section>`;
}
// tệp 273 (luật chốt tiền đợt 1b, anh Tiến 03/12): ngân hàng của ca nhận về số âm = tiền đã chuyển khỏi tài khoản quán (về Chủ).
// Quản lý làm phiếu "Chuyển tiền về quỹ" ngay trong ca, chọn tiền của tháng nào; máy chủ trừ luôn tồn quỹ tài khoản của tháng đó và cộng phần chuyển ra của ca.
const mmyy = (m) => `${String(m || '').slice(5, 7)}/${String(m || '').slice(0, 4)}`;
// tệp 276 (anh Tiến chốt 03/12 tối): MỘT chỗ ghi tiền chuyển khoản đi ra trong ca, 3 loại — chi phí quán (khoản chi chuyển khoản của ca) ·
// trả hộ Kho tổng (Nợ Kho tổng của ca) · chuyển về quỹ (phiếu tệp 273, nay làm được cả khi ca thiếu chuyển khoản). Hiện ĐỦ mọi phiếu chi chuyển khoản
// của ca, kể cả phiếu cũ (trước nay ẩn), cả khi ca đã Hoàn thành (chỉ xem).
const isKho = (q) => q.grp === 'kho' || /^kho tổng$/i.test(String(q.who || '').trim());
const khoOf = (D, ca) => (D.ca_debts || []).filter((q) => q.t === 'moi' && Number(q.report_id) === Number(ca.id) && q.kind === 'ck' && isKho(q) && Number(q.amount) > 0);
let FCATS = null;   // tệp 278: danh mục nhóm chi cho hộp Sửa phiếu cũ (tải một lần; lỗi thì lần sau tải lại)
const finCats = () => (FCATS ||= rpc('app_fin_types').catch((e) => { FCATS = null; throw e; }));
const OUT_ST = (o) => (o.status === 'da_nhan' ? 'Chủ đã nhận' : o.status ? 'chờ Chủ nhận' : '');
const ckNeed = (V) => { if (!V) return { neg: false, con: null, thieu: 0 };
  const con = V.con !== undefined ? V.con : V.received; const neg = con != null && Number(con) < 0;
  return { neg, con, thieu: V.thieu != null ? Number(V.thieu) : 0 }; };
function ckRaBox(S, b) {
  const { D, ca } = S; const V = S.vq; const ro = !!D.locked || !!ca.done;
  const chiCk = b.chi.filter((x) => x.col === 'chi'); const kho = khoOf(D, ca); const outs = (V && V.outs) || [];
  const { neg, con, thieu } = ckNeed(V); const bad = neg || thieu > 5000;
  const head = !V ? '' : neg ? html`<div class="dsm-gs">Ngân hàng ca này nhận về −${money(-Number(V.received))}${Number(V.kho || 0) + Number(V.no || 0) > 0 ? ` · đã có ${[Number(V.kho || 0) > 0 ? `Nợ Kho tổng ${money(V.kho)}` : '', Number(V.no || 0) > 0 ? `nợ chuyển khoản khác ${money(V.no)}` : ''].filter(Boolean).join(' + ')} · còn −${money(-Number(con))} chưa ghi` : ''} — tiền đã chuyển khỏi tài khoản quán?${V.need ? ' Chưa ghi thì chưa Hoàn thành được.' : ''}</div>`
    : thieu > 5000 ? html`<div class="dsm-gs">Chuyển khoản của ca còn thiếu ${money(thieu)} — tiền đã chuyển đi thì ghi ở đây.</div>` : '';
  const row = (lbl, amt, extra = '', act = '') => html`<div class="dsm-row dsm-ckr"><span>${lbl}${extra ? html` <span class="dsm-sub">· ${extra}</span>` : ''}</span><span class="dsm-hoa"><b>−${money(amt)}</b>${act}</span></div>`;
  // tệp 278 (anh Tiến 03/12 tối): mọi phiếu cũ Sửa / Xoá được khi ca chưa Hoàn thành (luật 2) — trừ phiếu rút Chủ đã nhận, phiếu có Nợ ngoài ca đi kèm đã trả
  // (o.loan mà máy chủ chưa trả no_tra = máy chủ chưa có tệp 278 → khoá, khỏi xoá kiểu cũ để lại nợ lẻ)
  const khoa = (o) => ro || o.status === 'da_nhan' || o.no_tra || (o.loan && o.no_tra == null);
  const delBtn = (o) => (khoa(o) ? '' : html`<button type="button" class="btn sm secondary" data-ckfix="${o.id}">Sửa</button><button type="button" class="btn sm secondary" data-ckdel="${o.id}">Xoá</button>`);
  const outRow = (o) => (o.loan ? row('Trả hộ Kho tổng (phiếu chi cũ — đã thành Nợ Kho tổng ngoài ca)', o.amount,
      [o.note, o.account, o.no_tra ? 'khoản nợ đã trả — không sửa ở đây' : khoa(o) ? '' : 'bấm Sửa → "Trả hộ Kho tổng" để chuyển thành Nợ Kho tổng của ca'].filter(Boolean).join(' · '), delBtn(o))
    : o.kind === 'chi_phi' ? row('Chi phí quán (phiếu chi cũ)', o.amount, [o.category, o.note, o.account].filter(Boolean).join(' · '), delBtn(o))
    : row(o.ve_quy ? `Chuyển về quỹ · tiền tháng ${mmyy(o.month)}` : 'Chuyển về quỹ (phiếu rút cũ)', o.amount, [OUT_ST(o), o.ve_quy ? '' : o.note, o.account].filter(Boolean).join(' · '), delBtn(o)));
  const sChi = chiCk.reduce((a, x) => a + x.amount, 0);
  const tot = sChi + kho.reduce((a, q) => a + Number(q.amount), 0) + outs.reduce((a, o) => a + Number(o.amount), 0);
  const any = chiCk.length || kho.length || outs.length;
  return html`<div class="dsm-ck ${bad ? 'chua' : 'xong'}" id="dsm-ckra"><div class="dsm-row"><span><b>Tiền chuyển khoản đi ra trong ca</b></span>${any ? html`<b>−${money(tot)}</b>` : ''}</div>
    ${head}
    ${chiCk.length ? row(`Chi phí quán · ${chiCk.length} khoản`, sChi, 'ở Khoản chi bên trên') : ''}
    ${kho.map((q) => row('Trả hộ Kho tổng → Nợ Kho tổng', q.amount, [q.content, 'ở Khoản chi bên trên'].filter(Boolean).join(' · ')))}
    ${outs.map(outRow)}
    ${any ? '' : html`<div class="dsm-sub">Không có.</div>`}
    ${any ? html`<div class="dsm-sub">Phiếu chi / chuyển về quỹ được cộng lại vào "Ngân hàng nhận"; khoản chi và Nợ Kho tổng trừ vào "Phải nhận".</div>` : ''}
    ${ro ? '' : html`<button type="button" class="btn sm ${bad ? '' : 'secondary'} dsm-stb" id="dsm-ckadd">+ Ghi tiền chuyển khoản đi ra</button>`}</div>`;
}
function tienPane(S) {
  if (S.err) return html`<div class="alert warn dsm-err">${S.err}</div><div class="dsm-step"><button type="button" class="btn secondary" id="dsm-back1">‹ Bước 1</button></div>`;
  const { D, ca, a } = S; const ro = !!D.locked || !!ca.done;
  const st = stepOf(S); const left = st.tien ? [] : moneyLeftList(D, ca);
  const all = dsChecks(ca, dsCtx(D, ca)).flat(); const has = (k) => all.find((x) => x.k === k);
  const mt = (k) => { const x = has(k); return x ? tick(x.ok, CHK_LABEL[k], x.auto ? null : k, ro) : ''; };
  const mk = (k) => { const x = has(k); return !x ? '' : html`<i class="stc-mk ${x.ok ? 'ok' : ''}">${x.ok ? '✓' : '!'}</i>`; };
  const gaps = caGaps(D.items || [], ca.id);
  const gapTicks = (pm) => html`${gaps.some((g) => g.pm === pm && !g.small) ? mt('ld') : ''}`;
  const book = caBook(D, ca);
  return html`<div class="stc-dsp dsm-old">${a ? stcPart(D, a, 1, mk) : ''}</div>
    <section class="dsm-card"><h2>Quản lý kiểm tra (số máy Fabi, nợ)</h2>${mt('anh')}${mt('hd')}${mt('phanloai')}${mt('tn')}</section>
    <div class="stc-dsp dsm-old">${a ? stcPart(D, a, 2, mk) : ''}</div>
    ${bookSec(S, book.tm, 'tm', html`${mt('cash')}${mt('goi')}${mt('ket')}${mt('sot')}${mt('cat')}${mt('that')}${mt('lon')}${mt('tm')}${gapTicks('tm')}`)}
    ${bookSec(S, book.ck, 'ck', html`${mt('ck')}${mt('ck5')}${gapTicks('ck')}`)}
    <div class="dsm-step"><button type="button" class="btn secondary" id="dsm-back1">‹ Bước 1</button><button type="button" class="btn" id="dsm-next2" ${st.tien ? '' : raw('disabled')}>Xong tiền, sang bước 3: Hoàn thành ›</button>
      ${st.tien ? '' : st.wait ? html`<div class="dsm-sub">⏳ Chờ kế toán (file Fabi / số ngân hàng) — chưa sang Hoàn thành được.</div>`
        : html`<div class="dsm-left"><b>Còn ${left.length} mục ở bước này:</b><ul>${left.map((t) => html`<li>${t}</li>`)}</ul></div>`}</div>`;
}

// ---------------- trang ③: tổng kết cả ca (anh Tiến 24/11 "tab hoàn thành sẽ là tab tổng kết lại toàn bộ ca đó") ----------------
// Đọc một lượt: người làm · bàn giao · số máy Fabi · tiền mặt · chuyển khoản · khoản chi · nợ trong ca · chênh lệch · kiểm tra — rồi mới bấm Hoàn thành.
function sumPane(S) {
  const { R, D, ca } = S; const staff = R.staff || []; const ho = R.handover || [];
  const row = (k, v) => html`<div class="dsm-row"><span>${k}</span><b>${v}</b></div>`;
  const h = R.cash_hand; const x2 = S.dsRow && S.dsRow.viec ? S.dsRow.viec.x2 : null;
  const book = ca ? caBook(D, ca) : null;
  const cks = ca ? caChecks(ca, dsCtx(D, ca).link).filter((x) => ['mo', 'dt', 'no'].includes(x.k)) : [];
  const debts = ca ? (D.ca_debts || []).filter((x) => Number(x.report_id) === Number(ca.id)) : [];
  const moi = debts.filter((x) => x.t === 'moi'); const tra = debts.filter((x) => x.t === 'tra');
  const gl = ca ? (D.items || []).filter((x) => x.ca_id === ca.id && x.col === 'lech' && !x.void) : [];
  const chi = book ? [...book.tm.chi.map((x) => ({ ...x, pm: 'TM' })), ...book.ck.chi.map((x) => ({ ...x, pm: 'CK' }))] : [];
  const all = ca ? dsChecks(ca, dsCtx(D, ca)).flat().filter((x) => x.k !== 'fabi') : [];
  const okN = all.filter((x) => x.ok).length; const basicLeft = all.filter((x) => !x.ok && BASIC.includes(x.k)).length;
  const left = all.filter((x) => !x.ok && !BASIC.includes(x.k));   // 4 ô cơ bản: xác nhận khi bấm Hoàn thành (danh sách dưới)
  const photos = (R.photos || []).filter((p) => p.kind === 'ipos').length;
  const sumAmt = (xs) => xs.reduce((a, x) => a + Number(x.amount || 0), 0);
  const bk = (b, pm) => html`<div class="dsm-sum-b"><div class="dsm-row"><b>${pm === 'tm' ? 'Tiền mặt' : 'Chuyển khoản'}</b>${gapChip(b)}</div>
    ${pm === 'tm' ? row('Mở ca', money(b.start)) : ''}${row('Bán (máy Fabi)', money(b.ban))}
    ${row(`Thu${b.thu.length ? ` (${b.thu.length} khoản)` : ''}`, '+' + money(b.tongThu))}${row(`Chi${b.chi.length ? ` (${b.chi.length} khoản)` : ''}`, '−' + money(b.tongChi))}
    <div class="dsm-row dsm-sum-must" data-pm="${pm}" data-v="${b.must}"><span>${pm === 'tm' ? 'Phải có' : 'Phải nhận'}</span><b>${money(b.must)}</b></div>
    ${row(pm === 'tm' ? 'Thực nhận' : 'Ngân hàng nhận', b.real == null ? '⏳ chờ kế toán' : money(b.real))}
    ${row('Lệch', b.real == null ? '—' : b.gap === 0 ? '✓ khớp' : signedM(b.gap))}</div>`;
  return html`<section class="dsm-card" id="dsm-sum"><h2>Tổng kết ca ${ca && ca.done ? html`<span class="dsm-chip ok">✓ Đã hoàn thành${ca.done.by ? ' · ' + ca.done.by : ''}</span>` : html`<span class="dsm-chip warn">Chưa hoàn thành</span>`}</h2>
      <div class="dsm-grp">① Phần việc</div>
      <div class="dsm-row"><span>Người làm (${staff.filter(isW).length})</span><b></b></div>
      ${staff.length ? html`<ul class="dsm-sum-l">${staff.map((s) => html`<li>${s.code ? s.code + ' – ' : ''}${s.name || 'NV ' + s.employee_id} <span>· ${isW(s) ? `${hm(s.time_in) || '—'} – ${hm(s.time_out) || '—'}` : 'nghỉ' + (s.absent_reason ? ': ' + s.absent_reason : '')}${s.cash_paid ? ' · trả lương TM ' + money(s.cash_paid) : ''}</span></li>`)}</ul>` : html`<div class="dsm-sub">Phiếu chưa có nhân viên.</div>`}
      ${row('Nghỉ & làm thay', x2 ? (CV_STATE[x2] || [x2])[0] : '—')}
      ${row('Bàn giao — nhận két ca trước', !h ? 'Ca đầu ngày' : (HAND[h.state] || h.state || '—') + (h.gap ? ' ' + signedM(h.gap) : ''))}
      ${row('Bàn giao — công việc cho ca sau', ho.length ? `${ho.length} việc` : 'không có')}
      ${ho.length ? html`<ul class="dsm-sum-l">${ho.map((x) => html`<li>${x.content || ''}${x.task_id ? html` <span>· đã giao việc</span>` : ''}</li>`)}</ul>` : ''}
      ${row('Hàng kho tổng nhận trong ca', R.goods_status === 'khong' || !R.goods_status ? 'không có' : R.goods_status)}
      ${row('Duyệt', Object.keys(WORK_LABEL).map((k) => WORK_LABEL[k] + ((R.checks || {})[k] ? ' ✓' : ' ☐')).join(' · '))}
      <div class="dsm-grp">② Tiền</div>
      ${ca ? html`<div class="dsm-row"><span>Số máy Fabi</span>${photos ? html`<button type="button" class="btn sm secondary" data-dsphoto="${ca.id}">📷 Ảnh phiếu (${photos})</button>` : html`<b class="dsm-sub">chưa có ảnh phiếu</b>`}</div>
        ${cks.map((x) => row(x.name, x.txt || ''))}
        <div class="dsm-sum-g">${bk(book.tm, 'tm')}${bk(book.ck, 'ck')}</div>
        ${row(`Khoản chi (${chi.length})`, chi.length ? '−' + money(sumAmt(chi)) : 'không có')}
        ${chi.length ? html`<ul class="dsm-sum-l">${chi.map((x) => html`<li>${x.kind && x.kind !== 'Chi' ? x.kind + ': ' : ''}${x.title || x.kind} <span>· ${x.pm} ${money(x.amount)}${x.cat ? ' · ' + x.cat : ''}</span></li>`)}</ul>` : ''}
        ${row('Nợ mới trong ca', moi.length ? `${moi.length} khoản · ${money(sumAmt(moi))}` : 'không có')}
        ${row('Khách trả nợ cũ trong ca', tra.length ? `${tra.length} lần · ${money(sumAmt(tra))}` : 'không có')}
        ${stcDuList(S.D, ca.id).map((g) => stcDuBox(S.D, g))}${gl.length ? gl.map((x) => gapBlock(x, ca.ticks || [])) : row('Chênh lệch', 'không có')}`
      : html`<div class="dsm-sub">${S.err || 'Chưa có số liệu phần tiền.'}</div>`}
      <div class="dsm-grp">Kiểm tra</div>
      ${ca ? row('Mục kiểm tra', `${okN}/${all.length} xong${basicLeft ? ` · ${basicLeft} ô cơ bản xác nhận khi bấm Hoàn thành` : ''}`) : ''}
      ${left.length ? html`<ul class="dsm-sum-l dsm-sum-left">${left.map((x) => html`<li>${CHK_LABEL[x.k] || x.k}</li>`)}</ul>` : ''}</section>`;
}

// ---------------- trang ③ Hoàn thành ----------------
function xongPane(S) {
  const { R } = S;
  const miss = S.ca ? missingList(S.D, S.ca, R, S.dsRow) : workMark(S).map((t) => ({ page: 'viec', k: 'viec', text: t }));
  const conf = S.ca ? confirmList(S.D, S.ca) : [];
  const wp = workParts(R); const done = !!(S.ca && S.ca.done); const ro = !S.D || !!S.D.locked || !S.ca;
  return html`${sumPane(S)}
    ${done ? html`<section class="dsm-card"><h2>Đã hoàn thành đối soát ca</h2>
        <div class="dsm-sub">Muốn sửa: bấm Mở lại — bỏ dấu Hoàn thành và mục tiền (ca về "chưa xong", sửa được ngay), dấu duyệt phần việc giữ nguyên.</div>
        ${ro ? '' : html`<button type="button" class="btn secondary" id="dsm-reopen">Mở lại</button>`}</section>`
      : html`${miss.length ? html`<section class="dsm-card"><h2>Còn thiếu</h2>
      <ul id="dsm-missing">${miss.map((x) => html`<li data-go="${x.page}">${x.text} <span>· ${x.page === 'viec' ? 'bước 1' : 'bước 2'}</span></li>`)}</ul></section>` : ''}
    ${conf.length || wp.parts.length ? html`<section class="dsm-confirm"><b>Bấm Hoàn thành là xác nhận đã:</b><ol>${conf.map((t) => html`<li>${t}</li>`)}${wp.parts.length ? html`<li>Duyệt phần việc: ${wp.parts.map((k) => WORK_LABEL[k]).join(', ')}</li>` : ''}</ol>
      <div class="dsm-sub">Web cũng tự xác nhận số Fabi (không còn nút Xác nhận Fabi). Thiếu gì thì báo, không lưu gì.</div></section>` : ''}
    <div id="dsm-finerr" class="dsm-err2" role="alert"></div>
    ${ro ? '' : html`<button type="button" class="btn" id="dsm-done">Hoàn thành</button>`}`}
    <div id="dsm-after"></div>
    <div class="dsm-step"><button type="button" class="btn secondary" id="dsm-back2">‹ Bước 2</button></div>`;
}

// ---------------- kế toán đổi số (tệp 280, luật chốt tiền đợt 4 — anh Tiến 03/12) ----------------
// khung vàng đầu trang khi còn lần đổi chưa xong (ca chưa Hoàn thành lại): ai, lúc nào, số cũ → mới, ca tự mở lại, dấu Chốt tiền bỏ, việc cần làm;
// Hoàn thành lại thì chuyển xuống "Lịch sử kế toán đổi số" cuối trang.
const lucVn = (t) => { const s = String(t || ''); return s ? `${s.slice(11, 16)} ${s.slice(8, 10)}/${s.slice(5, 7)}` : ''; };
const soVn = (n) => (n == null ? 'trống' : signedM(n).replace(/^\+/, ''));
const doiSoLines = (x) => { const L = doiSoDong(x.cu, x.moi);
  return L.length ? html`<ul class="dsm-dso-l">${L.map((d) => html`<li class="${d.tien ? 'tien' : ''}">${d.t}: <s>${soVn(d.cu)}</s> → <b>${soVn(d.moi)}</b></li>`)}</ul>` : ''; };
function doiSoBox(S) {
  const { cho } = doiSoChia(S.dso); if (!cho.length) return '';
  return html`<section class="dsm-dso" id="dsm-dso" role="status">${cho.map((x) => html`<div class="dsm-dso-1">
      <b>⚠ Kế toán đổi ${DOI_SO_NGUON[x.nguon] || 'số'} của ca này</b>
      <div class="dsm-sub">${x.by || 'Kế toán'} · lúc ${lucVn(x.at)}</div>
      ${doiSoLines(x)}
      ${x.ghi_chu ? html`<div class="dsm-sub">${x.ghi_chu}</div>` : ''}
      ${x.da_mo_lai ? html`<div class="dsm-dso-mo">Ca đã tự mở lại — tiền của ca chưa tính vào sổ tới khi Hoàn thành lại.</div>` : ''}
      ${x.bo_chot_tien ? html`<div class="dsm-dso-mo">Dấu Chốt tiền tháng ${thangVn(x.thang_bo)} đã bỏ — Chủ chưa chốt tháng được tới khi quản lý Chốt tiền lại.</div>` : ''}
      <div class="dsm-dso-v"><b>Việc cần làm:</b><ol>${doiSoViec(x).map((t) => html`<li>${t}</li>`)}</ol></div></div>`)}</section>`;
}
function doiSoLichSu(S) {
  const { xong } = doiSoChia(S.dso); if (!xong.length) return '';
  return html`<details class="dsm-card dsm-dsols" id="dsm-dsols"><summary>Lịch sử kế toán đổi số (${xong.length})</summary>${xong.map((x) => html`<div class="dsm-dso-h">
      <div><b>${DOI_SO_NGUON[x.nguon] || 'Số'}</b> · ${x.by || 'Kế toán'} · ${lucVn(x.at)}${x.da_mo_lai ? ' · ca tự mở lại' : ''}${x.bo_chot_tien ? ` · bỏ dấu Chốt tiền ${thangVn(x.thang_bo)}` : ''} · Hoàn thành lại ${lucVn(x.xong_at)}</div>
      ${doiSoLines(x)}</div>`)}</details>`;
}

// ---------------- khung trang ----------------
function body(S, active) {
  const R = S.R; const cas = S.D ? (S.D.cas || []).slice().sort((a, b) => (a.date === b.date ? rank(a.shift) - rank(b.shift) : a.date < b.date ? -1 : 1)) : [];
  const i = cas.findIndex((c) => Number(c.id) === Number(R.id)); const prev = i > 0 ? cas[i - 1] : null; const next = i >= 0 && i < cas.length - 1 ? cas[i + 1] : null;
  const nx = nextUnfinished(S.con, R);
  return html`${doiSoBox(S)}<nav class="dsm-tabs" aria-label="Các trang đối soát">${TABS.map(([k, t]) => html`<button type="button" data-dsm-tab="${k}" aria-selected="${k === active ? 'true' : 'false'}" ${canStep(stepOf(S), k) ? '' : raw('data-lock="1"')}>${t}<span class="mk">${tabMark(S, k)}</span></button>`)}</nav>
    <div data-dsm-pane="viec" class="dsm" ${active === 'viec' ? '' : raw('hidden')}>${viecPane(S)}</div>
    <div data-dsm-pane="tien" class="dsm" ${active === 'tien' ? '' : raw('hidden')}>${tienPane(S)}</div>
    <div data-dsm-pane="xong" class="dsm" ${active === 'xong' ? '' : raw('hidden')}>${xongPane(S)}</div>
    ${doiSoLichSu(S)}
    <div class="dsm-nav">${prev ? html`<a class="btn sm secondary" href="#/ca/doi-soat?id=${prev.id}">‹ Ca trước</a>` : html`<span></span>`}
      ${nx ? html`<a class="btn sm" href="#/ca/doi-soat?id=${nx.id}">Ca tiếp theo chưa xong ›</a>` : ''}
      ${next ? html`<a class="btn sm secondary" href="#/ca/doi-soat?id=${next.id}">Ca sau ›</a>` : html`<span></span>`}</div>`;
}
// mở ca: vào bước đầu còn việc (ca đã Hoàn thành / xong cả 2 bước → bước 3)
const firstTab = (S) => firstStep(stepOf(S));

export async function render({ params }) {
  const id = Number(params.id);
  if (!id) return { title: 'Đối soát ca', html: html`<div class="card">Thiếu mã ca.</div>` };
  let S = await loadShift(id);
  if (S.gate) {
    const G = S.gate; const sent = G.status === 'hoan_thanh';
    return { title: 'Đối soát ca', html: html`<div class="card stack" id="dsm-gate" style="gap:10px;max-width:640px"><h1 style="margin:0">Đối soát ca ${G.shift || ''}</h1>
      <div>${sent ? (G.recon_note ? html`🔒 ${G.recon_note} Muốn kiểm tra thì nhờ Chủ thêm tên bạn vào ô cơ sở này ở dòng "Đối soát ca" trong Bảng phân công.` : 'Bạn không có quyền đối soát phiếu này.') : `Nhân viên chưa hoàn thành phiếu chốt ca ${G.shift || ''} nên chưa đối soát được.`}</div>
      <div class="toolbar"><a class="btn sm secondary" href="#/ca/phieu?id=${id}">Mở phiếu chốt ca</a><a class="btn sm secondary" href="#/ca">‹ Danh sách ca</a></div></div>` };
  }
  const R = S.R;
  let active = ['viec', 'tien', 'xong'].includes(params.tab) && canStep(stepOf(S), params.tab) ? params.tab : firstTab(S);
  const title = `Ca ${R.shift} · ${dayName(R.work_date)} · ${R.branch_code || ''}`;
  return {
    title: `Đối soát ca mới · ${R.shift} ${String(R.work_date).slice(8, 10)}/${String(R.work_date).slice(5, 7)}`,
    html: html`${raw(CSS)}${stcStyle()}${CV_CSS}${DG_CSS}<div id="dsm" class="dsm">
      <div class="dsm-head"><h1>${title}<small>${R.branch_name || ''} · trang đối soát ca mới</small></h1>
        <div class="dsm-tools"><button type="button" class="btn sm" id="dsm-recalc">Tính lại</button><a class="btn sm secondary" id="dsm-phieu" href="#/ca/phieu?id=${id}">Xem phiếu nhân viên</a></div></div>
      <div class="dsm-sub dsm-hint">Sửa ngay tại đây — lưu xong số tự tính lại, không phải Mở lại xác nhận.</div>
      <div id="dsm-body">${body(S, active)}</div></div>`,
    mount(root) {
      const show = (k) => {
        if (!canStep(stepOf(S), k)) { showSaved(k === 'tien' ? 'Làm xong bước 1: Phần việc (Duyệt phần việc) rồi mới sang bước 2.' : 'Làm xong bước 2: Tiền rồi mới sang bước 3: Hoàn thành.', true); return false; }
        active = k; if (k === 'viec') mountWork($('#dsm-body', root));
        $$('[data-dsm-tab]', root).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.dsmTab === k)));
        $$('[data-dsm-pane]', root).forEach((p) => { p.hidden = p.dataset.dsmPane !== k; });
        try { const [pth, qs] = location.hash.split('?'); const u = new URLSearchParams(qs || ''); u.set('tab', k); history.replaceState(null, '', pth + '?' + u.toString()); } catch (_) { /* bỏ qua */ }
        return true;
      };
      const top = () => { try { window.scrollTo({ top: 0 }); } catch (_) { /* bỏ qua */ } };
      // vẽ lại phần thân: thay hẳn phần tử #dsm-body (bộ bắt sự kiện cũ đi theo phần tử cũ), gắn lại bộ bắt của Sổ thu chi với dữ liệu mới
      const bind = (el) => {
        if (!el) return;
        $$('[data-dsm-tab]', el).forEach((b) => b.addEventListener('click', () => show(b.dataset.dsmTab)));
        $$('#dsm-missing li[data-go]', el).forEach((li) => li.addEventListener('click', () => { show(li.dataset.go); window.scrollTo({ top: 0, behavior: 'smooth' }); }));
        $$('select[data-catx]', el).forEach((x) => x.addEventListener('click', (e) => e.stopPropagation()));   // chọn nhóm trong khung: không mở hộp Sửa
        $$('.dsm-it[data-ed]', el).forEach((b) => b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } }));
        $$('[data-dsmgap]', el).forEach((b) => b.addEventListener('click', () => gapOpen(b.dataset.dsmgap, b)));
        $('#dsm-next1', el)?.addEventListener('click', (ev) => next1(ev.currentTarget));
        $('#dsm-back1', el)?.addEventListener('click', () => { if (show('viec')) top(); });
        $('#dsm-next2', el)?.addEventListener('click', () => { if (show('xong')) top(); });
        $('#dsm-back2', el)?.addEventListener('click', () => { if (show('tien')) top(); });
        $('#dsm-done', el)?.addEventListener('click', (ev) => finish(ev.currentTarget));
        $('#dsm-reopen', el)?.addEventListener('click', () => reopen());
        $$('[data-dsmst]', el).forEach((b) => b.addEventListener('click', () => staffDialog(Number(b.dataset.dsmst))));
        $('#dsm-staffadd', el)?.addEventListener('click', () => staffAdd());
        $$('[data-dsmho]', el).forEach((b) => b.addEventListener('click', () => hoDialog(Number(b.dataset.dsmho))));
        $('#dsm-hoadd', el)?.addEventListener('click', () => hoDialog(null));
        $$('[data-dsmgiao]', el).forEach((b) => b.addEventListener('click', () => hoGiao(b.dataset.dsmgiao)));
        $('#dsm-ckadd', el)?.addEventListener('click', () => ckAdd(el));
        $$('[data-ckdel]', el).forEach((b) => b.addEventListener('click', () => ckDel(Number(b.dataset.ckdel))));
        $$('[data-ckfix]', el).forEach((b) => b.addEventListener('click', () => ckFix(Number(b.dataset.ckfix))));
        mountWork(el);
        stcDuBind(el, reload);
        if (S.D) stcBind(el, S.D);
      };
      // keep: chỉ đổi tại chỗ (tích / Để sau / chọn nhóm) — giữ dòng giờ chốt đã lấy, khỏi hỏi lại máy chủ
      const draw = (keep = false) => {
        const old = $('#dsm-body', root); if (!old) return;
        if (!canStep(stepOf(S), active)) active = firstTab(S);   // bước đang mở bị khoá lại (vd sửa người làm → bỏ duyệt Nhân sự)
        const nb = document.createElement('div'); nb.id = 'dsm-body'; nb.innerHTML = str(body(S, active));
        if (keep) old.querySelectorAll('.stc-gio[data-gio-state="done"]').forEach((g) => {
          const t = nb.querySelector(`.stc-gio[data-gio-ca="${g.dataset.gioCa}"]`); if (t) { t.innerHTML = g.innerHTML; t.dataset.gioState = 'done'; } });
        if (keep && workMounted === old) { ['#dsm-cv', '#dsm-cv-sum', '#dsm-dg'].forEach((sel) => { const o = $(sel, old); const t = $(sel, nb); if (o && t) t.replaceWith(o); }); workMounted = nb; }
        old.replaceWith(nb); bind(nb);
      };
      const reload = async () => { const y = window.scrollY; S = await loadShift(id, S); draw(); try { window.scrollTo(0, y); } catch (_) { /* bỏ qua */ } };
      // xử lý lệch: số phải chốt trước — ca chưa đủ 4 mục tiền thì tự xác nhận (app_ds2_confirm: kiểm file Fabi, ngân hàng, ô đỏ, tiền mặt đếm) rồi mở hộp
      const gapOpen = async (gid, b) => {
        try {
          if (!S.ca?.recon_money_done) { b.disabled = true; await rpc('app_ds2_confirm', { p_report: id }); await reload(); }
          if (!stcGap(S.D, gid)) showSaved('Không tìm thấy dòng chênh lệch — bấm Tính lại.', true);
        } catch (e) { b.disabled = false; showSaved(e.message || String(e), true); }
      };
      // bước 1 → 2: còn phần việc chưa duyệt thì duyệt (app_ds2_work_ok) rồi sang bước 2
      const next1 = async (b) => {
        const parts = workParts(S.R).parts;
        if (parts.length && !(S.ca && S.ca.done) && S.R.recon_status !== 'hoan_thanh') {
          b.disabled = true;
          try { await rpc('app_ds2_work_ok', { p_report: id, p_parts: parts }); await reload(); showSaved('Đã duyệt phần việc'); }
          catch (e) { b.disabled = false; showSaved(e.message || String(e), true); return; }
        }
        if (show('tien')) top();
      };
      // Hoàn thành gộp (máy chủ app_ds2_finish — một giao dịch): duyệt phần việc web hiện, xác nhận số Fabi, tích ô cơ bản, Hoàn thành; thiếu thì báo, không lưu gì.
      // Xong: sau 1,5 giây tự mở ca tiếp theo chưa xong của cơ sở (nút "Ở lại ca này"); hết ca thì báo và về bảng tuần Chốt ca.
      let timer = null;
      const finish = async (b) => {
        const err = $('#dsm-finerr', root); if (err) err.textContent = '';
        b.disabled = true; b.textContent = 'Đang hoàn thành…';
        try {
          await rpc('app_ds2_finish', { p_report: id, p_parts: workParts(S.R).parts, p_ticks: S.ca ? confirmKeys(S.D, S.ca) : [] });
          await reload(); showSaved('Đã hoàn thành đối soát ca');
          const nx = nextUnfinished(S.con, S.R); const box = $('#dsm-after', root); if (!box) return;
          box.className = 'dsm-after';
          box.innerHTML = str(nx ? html`<span>✓ Đã hoàn thành. Sang ca tiếp theo chưa xong (${nx.shift || ''} ${String(nx.date || nx.work_date || '').slice(8, 10)}/${String(nx.date || nx.work_date || '').slice(5, 7)}) sau 1,5 giây…</span><button type="button" class="btn sm secondary" id="dsm-stay">Ở lại ca này</button>`
            : html`<span>✓ Đã hoàn thành. Hết ca chưa xong của cơ sở — về Chốt ca sau 1,5 giây…</span><button type="button" class="btn sm secondary" id="dsm-stay">Ở lại ca này</button>`);
          $('#dsm-stay', root)?.addEventListener('click', () => { clearTimeout(timer); timer = null; box.innerHTML = str(html`<span class="dsm-sub">Ở lại ca này.</span>`); });
          timer = setTimeout(() => { if (!root.isConnected) return; location.hash = nx ? `#/ca/doi-soat?id=${nx.id}` : `#/ca?cn=${S.R.branch_id}`; }, 1500);
        } catch (e) {
          b.disabled = false; b.textContent = 'Hoàn thành';
          if (err) err.textContent = e.message || String(e); else showSaved(e.message || String(e), true);
        }
      };
      const reopen = () => {
        const d = dialog(str(html`<form class="stack" style="gap:10px"><h2 style="margin:0">Mở lại đối soát ca</h2>
          <div class="dsm-sub">Bỏ dấu Hoàn thành và mục tiền — ca về "chưa xong", sửa được ngay. Dấu duyệt phần việc giữ nguyên.</div>
          <label class="field"><span>Lý do (không bắt buộc)</span><input class="input" name="reason"></label><div class="dsm-err2"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Mở lại</button></div></form>`));
        d.querySelector('[data-x]')?.addEventListener('click', () => d.close());
        d.querySelector('form')?.addEventListener('submit', async (ev) => {
          ev.preventDefault(); const sb = ev.currentTarget.querySelector('[type=submit]'); sb.disabled = true;
          try { await rpc('app_ds2_reopen', { p_report: id, p_reason: (d.querySelector('[name=reason]')?.value || '').trim() || null }); d.close(); await reload(); showSaved('Đã mở lại — sửa xong bấm Hoàn thành lần nữa'); }
          catch (e) { sb.disabled = false; const x = d.querySelector('.dsm-err2'); if (x) x.textContent = e.message || String(e); }
        });
      };
      // ---- tệp 276: Ghi tiền chuyển khoản đi ra — chọn 1 trong 3 loại ----
      const ckAdd = (el) => {
        const d = dialog(str(html`<form class="stack dsm-ckdlg" style="gap:10px;max-width:460px"><h2 style="margin:0">Ghi tiền chuyển khoản đi ra</h2>
          <div class="dsm-sub">Tiền đã chuyển ra khỏi tài khoản quán trong ca này là khoản gì?</div>
          ${[['chi', 'Chi phí của quán', 'Trả tiền hàng, đá, sửa chữa… — ghi thành khoản chi chuyển khoản của ca, chọn nhóm chi.'],
            ['kho', 'Trả hộ Kho tổng', 'Quán trả tiền hàng thay Kho tổng — ghi thành Nợ Kho tổng của ca (Kho tổng nợ quán).'],
            ['quy', 'Chuyển về quỹ', 'Tiền tài khoản đã chuyển về Chủ — phiếu Chuyển tiền về quỹ, chọn tiền của tháng nào.']].map(([k, t, m], i) => html`<label class="dsm-ckopt"><input type="radio" name="loai" value="${k}" ${i === 0 ? raw('checked') : ''}><span><b>${t}</b><span class="dsm-sub">${m}</span></span></label>`)}
          <div class="dsm-err2"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Tiếp ›</button></div></form>`));
        d.querySelector('[data-x]')?.addEventListener('click', () => d.close());
        d.querySelector('form')?.addEventListener('submit', async (ev) => {
          ev.preventDefault(); const k = ev.currentTarget.querySelector('input[name=loai]:checked')?.value;
          if (k === 'chi') { d.close(); const b = $('.dsm-sec[data-pm="ck"] [data-addca][data-book="chi"]', el); if (b) { b.click(); b.scrollIntoView({ block: 'center' }); } return; }
          if (k === 'kho') { d.close(); khoAdd(); return; }
          if (!S.vq) { try { S.vq = await rpc('app_ca_ve_quy', { p_report: id }); VQ_SEEN.add(Number(id)); } catch (e) { err2(d, e); return; } }
          d.close(); vqAdd();
        });
      };
      const khoAdd = () => {
        const kp = (S.D.people || []).find((q) => q.active !== 0 && (q.grp === 'kho' || /^kho tổng$/i.test(String(q.name || '').trim())));
        const { neg, con, thieu } = ckNeed(S.vq); const goi = neg ? -Number(con) : thieu > 0 ? thieu : 0;
        const d = form('Trả hộ Kho tổng → Nợ Kho tổng', html`<div class="dsm-sub">Quán chuyển khoản trả tiền thay Kho tổng trong ca này. Ghi thành Nợ Kho tổng của ca (hình thức chuyển khoản) — kho trả lại thì thu nợ ở Công nợ lúc chốt tháng.</div>
          ${kp ? '' : html`<div class="alert warn">Chưa có người nợ "Kho tổng" trong danh sách người nợ của cơ sở.</div>`}
          <label class="field"><span>Số tiền</span><input class="input money" name="amt" inputmode="numeric" autocomplete="off" value="${goi > 0 ? fmt(goi) : ''}"></label>
          <label class="field"><span>Nội dung</span><input class="input" name="note" autocomplete="off" placeholder="vd: trả tiền sữa cho Kho tổng"></label>`);
        d.querySelector('form')?.addEventListener('submit', (ev) => {
          ev.preventDefault(); const f = ev.currentTarget; const amt = parseMoney(f.amt.value); const rs = f.reason.value.trim();
          if (!kp) { err2(d, new Error('Chưa có người nợ "Kho tổng".')); return; }
          if (!(amt > 0)) { err2(d, new Error('Nhập số tiền lớn hơn 0.')); return; }
          if (!rs) { err2(d, new Error('Ghi lý do.')); return; }
          run2(d, async () => { await rpc('app_stc_ca_debt_save', { p_report: id, p_debt: null, p: { kind: 'ck', amount: amt, person_id: kp.id, grp: 'kho', note: f.note.value.trim() || null }, p_reason: rs }); await reload(); showSaved('Đã ghi Nợ Kho tổng của ca'); });
        });
      };
      // ---- tệp 273 / 276: phiếu Chuyển tiền về quỹ (ngân hàng nhận âm HOẶC chuyển khoản của ca thiếu) ----
      const vqAdd = () => {
        const V = S.vq; if (!V) return; const ms = (V.months || []).filter((m) => m.ok);
        const acs = (V.accounts || []).filter((k) => k.received !== null && k.received !== undefined);
        const low = acs.slice().sort((x, y) => Number(x.received) - Number(y.received))[0];
        const { neg, con, thieu } = ckNeed(V); const goi = Math.max(neg ? -Number(con) : 0, thieu);
        const d = dialog(str(html`<form class="stack" style="gap:10px;max-width:460px"><h2 style="margin:0">Chuyển tiền về quỹ</h2>
          <div class="dsm-sub">${neg ? `Ngân hàng ca này nhận về −${money(-Number(V.received))}.` : goi > 0 ? `Chuyển khoản của ca còn thiếu ${money(goi)}.` : 'Chuyển khoản của ca không thiếu — không cần phiếu.'} Phiếu này trừ tồn quỹ tài khoản của tháng được chọn và đưa số nhận của ca về đúng. Chủ bấm Đã nhận tiền ở Chốt tháng.</div>
          ${V.can ? '' : html`<div class="alert warn">Chưa làm phiếu được: ca đang chờ kế toán (file Fabi / số ngân hàng) hoặc đã Hoàn thành.</div>`}
          <label class="field"><span>Số tiền chuyển về</span><input class="input money" name="amt" inputmode="numeric" value="${goi > 0 ? fmt(goi) : ''}" autocomplete="off"></label>
          <fieldset class="field" style="border:0;padding:0;margin:0"><legend>Tiền của tháng nào</legend><div class="dsm-hoa">${ms.map((m) => html`<label class="radio-pill"><input type="radio" name="month" value="${m.month}" ${m.closed ? raw('disabled') : ''}> Tháng ${mmyy(m.month)}${m.closed ? ' (đã chốt)' : ''}</label>`)}</div></fieldset>
          ${acs.length > 1 ? html`<label class="field"><span>Tài khoản</span><select class="input" name="acc">${acs.map((k) => html`<option value="${k.id}" ${low && k.id === low.id ? raw('selected') : ''}>${k.bank || ''} ${k.account_no || ''} · nhận ${k.received < 0 ? '−' : ''}${money(Math.abs(k.received))}</option>`)}</select></label>` : ''}
          <label class="field"><span>Ghi chú (không bắt buộc)</span><input class="input" name="note" autocomplete="off" placeholder="vd: chuyển về Chủ"></label><div class="dsm-err2"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu phiếu</button></div></form>`));
        d.querySelector('[data-x]')?.addEventListener('click', () => d.close());
        d.querySelector('form')?.addEventListener('submit', (ev) => {
          ev.preventDefault(); const f = ev.currentTarget; const amt = parseMoney(f.amt.value); const m = f.querySelector('input[name=month]:checked')?.value;
          if (!(amt > 0)) { err2(d, new Error('Nhập số tiền lớn hơn 0.')); return; }
          if (!m) { err2(d, new Error('Chọn tiền của tháng nào.')); return; }
          // tệp 308 (anh Tiến 14/12): số phiếu lớn hơn phần thiếu vẫn cho lưu, chỉ hỏi lại (phòng gõ nhầm) — phần dư thành ca thừa chuyển khoản
          if (goi > 0 && amt > goi && !window.confirm(`Số tiền phiếu (${money(amt)}) lớn hơn phần chuyển khoản còn thiếu của ca (${money(goi)}).\nLưu thì ca sẽ THỪA chuyển khoản${thieu > 0 ? ' ' + money(amt - thieu) : ''} — xử lý ở Xử lý lệch.\nVẫn lưu phiếu ${money(amt)}?`)) return;
          run2(d, async () => { await rpc('app_ca_ve_quy_save', { p_report: id, p: { amount: amt, month: m, account_id: f.acc ? Number(f.acc.value) : null, note: f.note.value.trim() } }); VQ_SEEN.add(Number(id)); await reload(); showSaved('Đã lưu phiếu chuyển tiền về quỹ'); });
        });
      };
      // Xoá phiếu: chuyển về quỹ (cả phiếu rút cũ) → app_ca_ve_quy_delete; phiếu chi cũ (chi phí quán / đã thành Nợ Kho tổng ngoài ca) → app_ca_bank_out_delete
      // tệp 278: phiếu đã thành Nợ Kho tổng ngoài ca — máy chủ gỡ cả khoản nợ đó (chặn nếu nợ đã trả)
      const ckDel = (out) => {
        const o = ((S.vq && S.vq.outs) || []).find((x) => Number(x.id) === Number(out)); if (!o) return;
        const quy = o.kind === 'rut_quy';
        const d = dialog(str(html`<form class="stack" style="gap:10px"><h2 style="margin:0">Xoá ${quy ? 'phiếu chuyển tiền về quỹ' : 'phiếu chi chuyển khoản'} ${money(o.amount)}</h2>
          <div class="dsm-sub">${quy ? 'Xoá thì phiếu rút và phần chuyển ra của ca cùng gỡ; tồn quỹ tài khoản trở lại như trước.'
            : o.loan ? `Xoá thì Nợ Kho tổng ngoài ca đi kèm (${money(o.no_tien != null ? o.no_tien : o.amount)}) cũng gỡ, phần chuyển ra của tài khoản trừ lại — chuyển khoản của ca sẽ thiếu thêm ${money(o.amount)}. Tiền này là quán trả hộ Kho tổng thì bấm Sửa thay vì Xoá.`
            : 'Xoá thì khoản chi ở Sổ thu chi cũng bị xoá, phần chuyển ra của tài khoản trừ lại.'} Bản cũ giữ trong lịch sử ca.</div>
          <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="reason" autocomplete="off"></label><div class="dsm-err2"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm danger" type="submit">Xoá</button></div></form>`));
        d.querySelector('[data-x]')?.addEventListener('click', () => d.close());
        d.querySelector('form')?.addEventListener('submit', (ev) => {
          ev.preventDefault(); const rs = ev.currentTarget.reason.value.trim(); if (!rs) { err2(d, new Error('Ghi lý do xoá.')); return; }
          run2(d, async () => { await rpc(quy ? 'app_ca_ve_quy_delete' : 'app_ca_bank_out_delete', { p_out: o.id, p_reason: rs }); await reload(); showSaved('Đã xoá phiếu'); });
        });
      };
      // ---- tệp 278: Sửa phiếu cũ = gỡ phiếu (cả nợ / khoản chi / phiếu rút đi kèm) + ghi lại đúng 1 trong 3 loại, MỘT lệnh máy chủ (app_ca_bank_out_doi) ----
      const ckFix = async (out) => {
        const V = S.vq || {}; const o = (V.outs || []).find((x) => Number(x.id) === Number(out)); if (!o) return;
        let cats = [];
        try { cats = ((await finCats()).cats || []).filter((c) => c.kind === 'chi' && c.active !== false && !/kho tổng/i.test(c.name || '')); } catch (_) { /* không tải được nhóm: vẫn sửa được, chọn nhóm sau */ }
        const ms = (V.months || []).filter((m) => m.ok); const acs = V.accounts || [];
        const loai0 = o.loan ? 'kho' : o.kind === 'rut_quy' ? 'quy' : 'chi';
        const OPT = [['chi', 'Chi phí của quán', 'Khoản chi chuyển khoản của ca, chọn nhóm chi.'],
          ['kho', 'Trả hộ Kho tổng', 'Nợ Kho tổng của ca (Kho tổng nợ quán).'],
          ['quy', 'Chuyển về quỹ', 'Phiếu chuyển tiền về quỹ, chọn tiền của tháng nào.']];
        const d = form(`Sửa phiếu chi chuyển khoản cũ ${money(o.amount)}`, html`<div class="dsm-sub">Lưu thì phiếu cũ được gỡ${o.loan ? ' (cả Nợ Kho tổng ngoài ca đi kèm)' : ''} và ghi lại đúng loại dưới đây — cùng một lần lưu, lỗi thì phiếu cũ giữ nguyên. Bản cũ giữ trong lịch sử ca.</div>
          ${OPT.map(([k, t, m]) => html`<label class="dsm-ckopt"><input type="radio" name="loai" value="${k}" ${k === loai0 ? raw('checked') : ''}><span><b>${t}</b><span class="dsm-sub">${m}</span></span></label>`)}
          <label class="field"><span>Số tiền</span><input class="input money" name="amt" inputmode="numeric" autocomplete="off" value="${fmt(o.amount)}"></label>
          <label class="field"><span>Nội dung</span><input class="input" name="note" autocomplete="off" value="${o.kind === 'rut_quy' ? '' : o.note || ''}"></label>
          <label class="field" data-for="chi"><span>Nhóm chi</span><select class="input" name="cat"><option value="">— chọn sau —</option>${cats.map((c) => html`<option value="${c.id}" ${Number(c.id) === Number(o.category_id) ? raw('selected') : ''}>${c.name}</option>`)}</select></label>
          <fieldset class="field" data-for="quy" style="border:0;padding:0;margin:0"><legend>Tiền của tháng nào</legend><div class="dsm-hoa">${ms.map((m) => html`<label class="radio-pill"><input type="radio" name="month" value="${m.month}" ${m.closed ? raw('disabled') : m.month === o.month ? raw('checked') : ''}> Tháng ${mmyy(m.month)}${m.closed ? ' (đã chốt)' : ''}</label>`)}</div></fieldset>
          ${acs.length > 1 ? html`<label class="field" data-for="quy"><span>Tài khoản</span><select class="input" name="acc">${acs.map((k) => html`<option value="${k.id}" ${Number(k.id) === Number(o.account_id) ? raw('selected') : ''}>${k.bank || ''} ${k.account_no || ''}</option>`)}</select></label>` : ''}`);
        const f = d.querySelector('form');
        const loai = () => f.querySelector('input[name=loai]:checked')?.value || loai0;
        const hien = () => $$('[data-for]', f).forEach((x) => { x.style.display = x.dataset.for === loai() ? '' : 'none'; });
        $$('input[name=loai]', f).forEach((x) => x.addEventListener('change', hien)); hien();
        f.addEventListener('submit', (ev) => {
          ev.preventDefault(); const k = loai(); const amt = parseMoney(f.amt.value); const nt = f.note.value.trim(); const rs = f.reason.value.trim();
          if (!(amt > 0)) { err2(d, new Error('Nhập số tiền lớn hơn 0.')); return; }
          if (k === 'chi' && !nt) { err2(d, new Error('Ghi nội dung khoản chi.')); return; }
          const m = f.querySelector('input[name=month]:checked')?.value;
          if (k === 'quy' && !m) { err2(d, new Error('Chọn tiền của tháng nào.')); return; }
          if (!rs) { err2(d, new Error('Ghi lý do sửa (bắt buộc).')); return; }
          const p = { loai: k, amount: amt, note: nt || null };
          if (k === 'chi') p.category_id = f.cat.value ? Number(f.cat.value) : null;
          if (k === 'quy') { p.month = m; p.account_id = f.acc ? Number(f.acc.value) : (o.account_id ?? null); }
          // tệp 362 (anh Tiến 24/12: "Có, hỏi lại cho giống"): sửa thành Chuyển về quỹ mà số lớn hơn phần thiếu (tính SAU khi gỡ phiếu cũ — máy chủ tính) → máy chủ dừng, web hỏi lại như lúc làm phiếu mới (tệp 308), đồng ý mới gửi lại
          const gui = (pp) => rpc('app_ca_bank_out_doi', { p_out: o.id, p: pp, p_reason: rs });
          run2(d, async () => {
            try { await gui(p); } catch (e) {
              const h = /\[hoi_qua_thieu:(\d+):(\d+)\]/.exec(e.message || ''); if (!h) throw e;
              const goi = Number(h[1]); const th = Number(h[2]);
              if (!window.confirm(`Số tiền phiếu (${money(amt)}) lớn hơn phần chuyển khoản còn thiếu của ca (${money(goi)}).\nLưu thì ca sẽ THỪA chuyển khoản${th > 0 ? ' ' + money(amt - th) : ''} — xử lý ở Xử lý lệch.\nVẫn lưu phiếu ${money(amt)}?`)) throw new Error('Chưa lưu — phiếu cũ còn nguyên. Sửa lại số tiền rồi bấm Lưu.');
              await gui({ ...p, qua_thieu_ok: true });
            }
            if (k === 'quy') VQ_SEEN.add(Number(id)); await reload();
            showSaved(k === 'kho' ? 'Đã đổi thành Nợ Kho tổng của ca' : k === 'chi' ? 'Đã đổi thành khoản chi chuyển khoản của ca' : 'Đã đổi thành phiếu chuyển tiền về quỹ'); });
        });
      };
      // ---- đợt 4: phần việc làm ngay tại trang ----
      const err2 = (d, e) => { const x = d.querySelector('.dsm-err2'); if (x) x.textContent = e.message || String(e); };
      const form = (title, inner, extra = '') => {
        const d = dialog(str(html`<form class="stack" style="gap:10px;max-width:460px"><h2 style="margin:0">${title}</h2>${inner}
          <label class="field"><span>Lý do sửa (bắt buộc)</span><input class="input" name="reason" autocomplete="off"></label><div class="dsm-err2"></div>
          <div class="toolbar" style="justify-content:flex-end;flex-wrap:wrap">${extra}<button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`));
        d.querySelector('[data-x]')?.addEventListener('click', () => d.close());
        return d;
      };
      const run2 = async (d, fn) => { if (d.dataset.busy) return; d.dataset.busy = '1'; const b = d.querySelector('[type=submit]'); if (b) b.disabled = true; try { await fn(); d.close(); } catch (e) { if (b) b.disabled = false; err2(d, e); } finally { delete d.dataset.busy; } };
      const reasonOf = (f) => { const r = (f.reason?.value || '').trim(); if (!r) throw new Error('Ghi lý do sửa (bắt buộc).'); return r; };
      // người làm: gửi ĐỦ danh sách vào bản đối soát (máy chủ giữ nguyên khoá khác); Nhân sự đã duyệt thì bỏ duyệt trước (máy chủ khoá trường của mục đã duyệt)
      const staffList = () => (S.R.staff || []).map(staffPayload);
      const saveStaff = async (list, reason) => {
        await kiemMoi(id, S.R.recon_ver);
        if ((S.R.checks || {}).nhan_su) await rpc('app_ca_check', { p_id: id, p_item: 'nhan_su', p_on: false });
        await rpc('app_ca_recon_save', { p_id: id, p: kemVer(list, S.R.recon_ver), p_reason: reason });
        await reload(); showSaved('Đã lưu người làm');
      };
      const staffDialog = (i) => {
        const s = (S.R.staff || [])[i]; if (!s) return; const w = isW(s);
        const d = form(`${s.code ? s.code + ' – ' : ''}${s.name || 'NV ' + s.employee_id}`, html`
          <label class="field"><span>Đi làm</span><select class="input" name="worked"><option value="1" ${w ? raw('selected') : ''}>Có làm</option><option value="0" ${w ? '' : raw('selected')}>Phát sinh nghỉ</option></select></label>
          <div class="pc-line" data-w="1" style="gap:8px"><label class="field grow"><span>Giờ đến</span><input class="input" type="time" name="in" value="${hm(s.time_in)}"></label><label class="field grow"><span>Giờ về</span><input class="input" type="time" name="out" value="${hm(s.time_out)}"></label></div>
          ${Number(s.cash_paid) > 0 || (S.R.tm_ids ? S.R.tm_ids.map(Number).includes(Number(s.employee_id)) : s.pay_cash) ? html`<label class="field" data-w="1"><span>Đã trả lương tiền mặt (đ)</span><input class="input" name="cash" inputmode="numeric" value="${s.cash_paid ? fmt(s.cash_paid) : ''}"></label>` : ''}
          <label class="field" data-w="0"><span>Lý do nghỉ</span><input class="input" name="absent" value="${s.absent_reason || ''}"></label>
          <label class="field"><span>Ghi chú</span><input class="input" name="note" value="${s.note || ''}"></label>`,
          s.source && s.source !== 'lich' ? html`<button type="button" class="btn sm secondary danger" data-del style="margin-right:auto">Bỏ người này</button>` : '');
        const f = d.querySelector('form');
        const sync = () => { const on = f.worked.value === '1'; f.querySelectorAll('[data-w]').forEach((x) => { x.hidden = x.dataset.w !== (on ? '1' : '0'); }); };
        f.worked.addEventListener('change', sync); sync();
        d.querySelector('[data-del]')?.addEventListener('click', () => run2(d, async () => { const r = reasonOf(f); await saveStaff(staffList().filter((_, k) => k !== i), r); }));
        f.addEventListener('submit', (ev) => { ev.preventDefault(); run2(d, async () => {
          const r = reasonOf(f); const on = f.worked.value === '1';
          if (on && (!f.elements.in.value || !f.elements.out.value)) throw new Error('Nhập giờ đến và giờ về.');
          if (!on && !f.absent.value.trim()) throw new Error('Ghi lý do nghỉ.');
          const L = staffList();
          L[i] = { ...L[i], worked: on, time_in: on ? f.elements.in.value : null, time_out: on ? f.elements.out.value : null, absent_reason: on ? null : f.absent.value.trim(),
            note: f.note.value.trim() || null, cash_paid: on ? (f.cash ? parseMoney(f.cash.value) || null : L[i].cash_paid) : null };
          await saveStaff(L, r); }); });
      };
      const staffAdd = async () => {
        let H; try { H = await loadHelpers(); } catch (e) { showSaved(e.message || String(e), true); return; }   // tệp 203: 3 loại người
        const have = new Set((S.R.staff || []).map((s) => Number(s.employee_id)));
        const d = form('Thêm người hỗ trợ', html`${pickerHtml()}
          <div class="pc-line" style="gap:8px"><label class="field grow"><span>Giờ đến</span><input class="input" type="time" name="in"></label><label class="field grow"><span>Giờ về</span><input class="input" type="time" name="out"></label></div>
          <label class="field"><span>Ghi chú</span><input class="input" name="note"></label>`);
        const f = d.querySelector('form'); wirePicker(f, H, have, S.R.branch_id);
        f.addEventListener('submit', (ev) => { ev.preventDefault(); run2(d, async () => {
          if (!f.emp.value) throw new Error('Chọn người làm.'); if (!f.elements.in.value || !f.elements.out.value) throw new Error('Nhập giờ đến và giờ về.');
          const r = reasonOf(f); const eid = await pickedId(f, have);
          await saveStaff([...staffList(), staffPayload({ employee_id: eid, source: 'ho_tro', worked: 1, time_in: f.elements.in.value, time_out: f.elements.out.value, note: f.note.value })], r); }); });
      };
      // công việc bàn giao cho ca sau: gửi đủ danh sách {id, content} (như trang cũ); giao thành việc như trang cũ (bước 87)
      const hoList = () => (S.R.handover || []).map((x) => ({ id: x.id || null, content: x.content || '' }));
      const saveHo = async (items, reason) => { await rpc('app_ca_recon_handover_save', { p_id: id, p_items: items, p_reason: reason }); await reload(); showSaved('Đã lưu công việc bàn giao'); };
      const hoDialog = (i) => {
        const x = i == null ? null : (S.R.handover || [])[i];
        const d = form(x ? 'Sửa việc bàn giao' : 'Thêm việc bàn giao', html`<label class="field"><span>Nội dung</span><textarea class="input" name="content" rows="3" placeholder="Việc cần ca sau làm tiếp / thiết bị / vệ sinh / an toàn / sự cố">${x ? x.content || '' : ''}</textarea></label>`,
          x ? html`<button type="button" class="btn sm secondary danger" data-del style="margin-right:auto">Xoá việc</button>` : '');
        const f = d.querySelector('form');
        d.querySelector('[data-del]')?.addEventListener('click', () => run2(d, async () => { const r = reasonOf(f); await saveHo(hoList().filter((_, k) => k !== i), r); }));
        f.addEventListener('submit', (ev) => { ev.preventDefault(); run2(d, async () => {
          const c = f.content.value.trim(); if (!c) throw new Error('Ghi nội dung việc bàn giao.'); const r = reasonOf(f);
          const L = hoList(); if (x) L[i] = { ...L[i], content: c }; else L.push({ id: null, content: c });
          await saveHo(L, r); }); });
      };
      const hoGiao = async (hid) => {
        const h = (S.R.handover || []).find((x) => String(x.id) === String(hid)); if (!h) return;
        let people = []; try { people = (await rpc('app_viec_people')) || []; } catch (e) { showSaved(e.message || String(e), true); return; }
        const d = dialog(str(html`<form class="stack" style="gap:12px;max-width:460px"><h2 style="margin:0">Giao thành việc</h2>
          <div class="dsm-sub">Từ bàn giao ca ${S.R.shift} ${String(S.R.work_date).slice(8, 10)}/${String(S.R.work_date).slice(5, 7)} · ${S.R.branch_code || ''}</div>
          <div class="dsm-ho"><span>${h.content || ''}</span></div>
          <label class="field"><span>Người nhận</span><select class="input" name="who"><option value="">— Chọn người nhận —</option>${people.map((p) => html`<option value="${p.id}">${p.name}</option>`)}</select></label>
          <div class="pc-line" style="gap:8px"><label class="field grow"><span>Mức độ</span><select class="input" name="pri"><option value="gap">Gấp</option><option value="binh_thuong" selected>Bình thường</option><option value="thap">Thấp</option></select></label>
            <label class="field grow"><span>Hạn (không bắt buộc)</span><input class="input" type="date" name="due"></label></div>
          <div class="dsm-sub">Người nhận được thông báo; việc hiện ở Công việc. Làm xong thì bàn giao này tự ghi "đã xử lý".</div><div class="dsm-err2"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Giao việc</button></div></form>`));
        d.querySelector('[data-x]')?.addEventListener('click', () => d.close());
        const f = d.querySelector('form');
        f.addEventListener('submit', (ev) => { ev.preventDefault(); run2(d, async () => {
          if (!f.who.value) throw new Error('Chọn người nhận.');
          await rpc('app_viec_add', { p_meeting: null, p: { kind: 'viec', handover_item_id: h.id, assignee_id: f.who.value, due_date: f.due.value || null, priority: f.pri.value } });
          await reload(); showSaved('Đã giao việc — người nhận được thông báo'); }); });
      };
      // khối nghỉ & làm thay + đánh giá: gắn khi mở trang ① (mỗi khối tự đọc dữ liệu), giữ nguyên khi chỉ vẽ lại tại chỗ
      let workMounted = null;
      const mountWork = (el) => {
        if (active !== 'viec' || !el || workMounted === el) return;
        workMounted = el;
        const cv = $('#dsm-cv', el); const dg = $('#dsm-dg', el);
        if (cv) mountCover(cv, S.R, { sum: $('#dsm-cv-sum', el), onChange: () => reload(), flush: () => null });
        if (dg) mountReportEval(dg, S.R);
      };
      REFRESH = async (msg, info) => {
        if (!root.isConnected) { REFRESH = null; return; }   // đã rời trang
        try {
          if (info && info.kind === 'tick' && S.ca) {
            const t = new Set(S.ca.ticks || []); if (info.on) t.add(info.key); else t.delete(info.key); S.ca.ticks = [...t];
            S.st = pageState(S.D, S.ca, S.R, S.dsRow); draw(true); return;
          }
          if (info && info.kind === 'cat' && S.D) {
            const it = (S.D.items || []).find((x) => x.id === info.id); if (it) { it.cat = info.cat; it.no_cost = !!info.no_cost; }
            if (S.ca) S.st = pageState(S.D, S.ca, S.R, S.dsRow); draw(true); return;
          }
          if (info && info.kind === 'ui') { draw(true); return; }
          await reload();
        } catch (e) { showSaved(e.message || String(e), true); }
      };
      bind($('#dsm-body', root));
      $('#dsm-recalc', root)?.addEventListener('click', async (ev) => {
        const b = ev.currentTarget; b.disabled = true;
        try { await reload(); showSaved('Đã tính lại'); }
        catch (e) { showSaved(e.message || String(e), true); }
        finally { b.disabled = false; }
      });
    },
  };
}

// Chốt tháng một trang (tệp 282, anh Tiến duyệt mẫu 03–04/12/2026): ba khung Khách nợ · Nợ nội bộ · Luân chuyển.
// Dữ liệu: khoản nợ của tháng = app_fin_tien_xem.no; dòng ghi nợ / thu nợ / luân chuyển = noLc(app_stc_month).
// Nút Sửa / Thành khoản chi / × / Bỏ thu nợ dùng lại đúng lệnh của chot_thang_sua.js (lớp .ct4-*, mountSua gắn).
// VÙNG KHOÁ 1: Đã thu ghi vào ca đi qua app_fin_ca_sua (ca tự Mở lại — máy chủ quyết); ngoài ca dùng lệnh của Sổ thu chi.
// tệp 284 (04/12): nội dung đầy đủ của mỗi khoản (app_ct_no_them) hiện ngay trên dòng; khoản sinh từ phiếu cho vay cũ có Sửa · × (app_ct_vay_cu_sua),
//   khoản chi "Thành nợ" kiểu cũ có × (app_cn_debt_fix → khoản chi về như trước). Máy chủ quyết khoản nào sửa / xoá được.
// VÙNG KHOÁ 2: Trừ lương dùng đúng lệnh và hộp chọn người của trang Công nợ (app_cn_tl_xem / app_cn_tl).
import { render as rerender } from './app.js?v=2026.12.23.10';
import { vnToday } from './data.js?v=2026.12.23.10';
import { rpc } from './sb.js?v=2026.12.23.10';
import { bindMoneyInputs, dmy, fmt, parseMoney, vnd } from './tien.js?v=2026.12.23.10';
import { $$, dialog, flash, html, showSaved, str } from './ui.js?v=2026.12.23.10';
import { khoaNut } from './hoi_trung.js?v=2026.12.23.10';
import { dongDuoi } from './noi_tien.js?v=2026.12.23.10';
import { NO_GRP, NO_TT, caThemDuoc, mauKhung, nhomNo, noLc, thuNhieu, thuNhieuTu } from './chot_thang_tinh.js?v=2026.12.23.10';
import { qcDuyetHop } from './cong_no_khoi.js?v=2026.12.23.10';
import { caTen, canTien, chon, datGhiThem, dongNoLc, ghiChu, hopNgoai, loiHop, pmRadio, tien } from './chot_thang_sua.js?v=2026.12.23.10';

const KIND = { bill: 'nợ hoá đơn', muon: 'mượn tiền mặt', ck: 'mượn chuyển khoản' };
const TT_CLS = { con: 'warn', da_thu: 'ok', tru_luong: 'info', quan_chiu: 'mute', nha: 'mute', bu_tru: 'mute' };
const THU = { tien_mat: 'tiền mặt', chuyen_khoan: 'chuyển khoản' };
const MO = new Set();   // người đang mở ở Nợ nội bộ (giữ khi trang vẽ lại)
// 07/12/2026 (Chốt tháng xếp theo màu): dải màu đầu khung — k = { mau: do | vang | xanh | xam, chu }
export const daiMau = (k) => (k ? html`<div class="ct-mk" data-m="${k.mau}"><span class="ct-mkn">${k.chu}</span></div>` : '');

// anh Tiến 07/12: khung Luân chuyển gộp theo ngày (mỗi ngày một dòng thu gọn: số lần · tổng, bấm mở ra từng lần). lc đã xếp theo ngày (noLc).
const lcNgay = (lc) => { const m = new Map();
  for (const r of lc) { const d = String(r.date || ''); if (!m.has(d)) m.set(d, { date: d, tong: 0, items: [] }); const g = m.get(d); g.items.push(r); g.tong += Number(r.amount || 0); }
  return [...m.values()]; };

// isChu = người đang xem là Chủ · locked = tháng đã chốt · ro = chỉ xem (đã chốt tháng, hoặc quản lý sau khi Chốt tiền)
export function secNo({ STC, TX, ro, locked, isChu, month, cn }) {
  if (!STC) return '';
  const ds = TX && Array.isArray(TX.no) ? TX.no : null;   // null = máy chủ chưa có tệp 282 → vẽ kiểu cũ (một danh sách), không mất dòng nào
  const rows = noLc(STC); const { dong, nut } = dongNoLc({ STC, ro, month, cn });
  const G = nhomNo(ds || [], rows); datGhiThem(G.ghiThem);   // 04/12: dòng ghi nợ TM của ca (tm:…) để nút Sửa / Thành khoản chi / × của mountSua tra được
  const noiNo = (d) => (d.report_id ? html`<a href="#/ca/phieu?id=${d.report_id}">Ca ${d.shift || ''} ${dmy(d.date).slice(0, 5)}</a>` : `${dmy(d.date).slice(0, 5)} · ngoài ca`);
  const dongNo = (d, khach) => {
    const xong = d.tt === 'da_thu' ? ` ${dmy(String(d.closed_at).slice(0, 10)).slice(0, 5)}${THU[d.collect_kind] ? ` · ${THU[d.collect_kind]}` : ''}` : '';
    const b = (cls, t) => html`<button type="button" class="btn sm ${cls}" data-no="${d.id}">${t}</button>`;
    let n = ''; let goi = '';   // goi: chữ nhỏ nói vì sao không có nút Sửa (04/12, anh Tiến hỏi "sao có khoản sửa được có khoản không")
    // nợ ngoài ca chỉ ghi để nhớ (không lấy tiền quỹ) → không có dòng ghi trong Sổ thu chi; nút Sửa · × gắn sau khi hỏi máy chủ khoản nào sửa được (mountNo)
    const ngoaiNho = !d.ghi && !d.report_id && !Number(d.fund_out);
    if (d.tt === 'con' && !ro) {
      n = html`${b('ctn-thu', 'Đã thu')}${khach && d.report_id ? b('secondary ctn-tl', 'Trừ lương') : ''}${khach && isChu ? b('secondary ctn-qc', 'Quán chịu') : ''}${nut(d.ghi)}${ngoaiNho ? html`<span class="ctn-cnfix" data-no="${d.id}" hidden></span>` : ''}`;
      if (!d.ghi && d.kind === 'bill') goi = 'nợ hoá đơn: số theo ô Nợ bill của ca';
      else if (!d.ghi && d.report_id) goi = 'sửa ở trang đối soát của ca';
    } else if (d.tt === 'da_thu' && d.thu) { n = nut(d.thu); if (!ro && d.kind !== 'bill') goi = 'muốn sửa số: Bỏ thu nợ trước'; }
    else if (d.tt === 'quan_chiu' && isChu && !locked) n = b('secondary danger ctn-qchuy', 'Huỷ Quán chịu');
    return html`<div class="ct-row ct-no ${d.tt}" data-nid="${d.id}" ${d.ghi ? html`data-n4="${d.ghi.id}"` : d.thu ? html`data-n4="${d.thu.id}"` : ''}>
      <div class="grow"><strong>${d.name || '(không ghi tên)'}</strong> <span class="pill ${TT_CLS[d.tt]}">${NO_TT[d.tt]}${xong}</span>
        <div class="st-meta">${d.noi ? '' : html`${noiNo(d)} · `}${KIND[d.kind] || 'nợ'}${d.cu ? ' · nợ từ tháng trước' : ''}${d.tt !== 'con' && d.close_note ? ` · ${d.close_note}` : ''}<span class="ctn-goi">${goi ? ` · ${goi}` : ''}</span></div>
        ${dongDuoi(d, { dau: d.thu_noi ? 'Ghi nợ: ' : '' })}${d.thu_noi ? dongDuoi(d, { thu: true, dau: 'Thu nợ: ' }) : ''}
        <div class="st-meta ctn-info" data-no="${d.id}" hidden></div>${khach && d.tt === 'con' ? html`<div class="st-meta ctn-mo" data-no="${d.id}" hidden></div>` : ''}</div>
      <div class="ct-amt">${vnd(d.amount)}</div><span class="toolbar ct-mvb" style="gap:6px">${n}</span></div>`;
  };
  const dau = (ten, ghi, nutThem) => html`<div class="ct-subhead" style="margin:0"><div><h2>${ten}</h2><div class="st-meta">${ghi}</div></div>${ro ? '' : nutThem}</div>`;
  if (!ds) {
    return html`<div id="ct-s-nolc"><section class="card stack ct-sec" id="ct-s-kn">${dau('Nợ · Thu nợ · Luân chuyển', 'Không tính vào chi phí / thu khác.', html`<button type="button" class="btn sm ct4-moi" id="ct4-them" data-loai="no">+ Thêm</button>`)}
      <div class="ct-list">${rows.length ? rows.map(dong) : html`<div class="st-meta">Tháng này chưa có khoản nợ, thu nợ hay luân chuyển nào.</div>`}</div></section></div>`;
  }
  const kn = G.khach; const con = G.conKhach;
  const nNhieu = (({ khach, noiBo }) => khach.length + noiBo.length)(thuNhieu(ds));   // 08/12: nút Thu nợ nhiều khoản (khách + nội bộ còn nợ)
  // anh Tiến 04/12: khoản còn nợ hiện ra; khoản khách đã trả / đã xử lý (trừ lương, quán chịu) thu gọn, bấm để xem
  const knCon = kn.filter((d) => d.tt === 'con'), knXong = kn.filter((d) => d.tt !== 'con');
  const secKn = html`<section class="card stack ct-sec" id="ct-s-kn">${daiMau(mauKhung({ conKhach: con }).kn)}
    ${dau('Khách nợ', 'Mỗi khoản một dòng. Còn nợ thì chặn Chốt tiền: bấm Đã thu, Trừ lương (khách không trả) hoặc Quán chịu (chỉ Chủ).', html`<span class="toolbar" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">${nNhieu ? html`<button type="button" class="btn sm secondary" id="ctn-nhieu">Thu nợ nhiều khoản (${nNhieu})</button>` : ''}<button type="button" class="btn sm ct4-moi" id="ct4-them" data-loai="no">+ Ghi nợ / thu nợ</button></span>`)}
    ${con.n ? html`<div class="alert warn" id="ct-kn-con">Còn ${con.n} khoản khách nợ của tháng chưa xử lý · ${vnd(con.tong)} — chặn Chốt tiền.</div>` : kn.length ? html`<div class="alert ok" id="ct-kn-con">Nợ khách của tháng đã xử lý hết.</div>` : ''}
    <div class="alert info" id="ctn-cho" hidden></div>
    ${knCon.length ? html`<div class="ct-list">${knCon.map((d) => dongNo(d, true))}</div>` : kn.length ? '' : html`<div class="st-meta">Tháng này không có khoản khách nợ nào.</div>`}
    ${knXong.length ? html`<details class="ct-hm ct-kn-xong" data-nb="kn-xong" ${MO.has('kn-xong') ? 'open' : ''}><summary><span class="ct-hmn">✓ Khách đã trả / đã xử lý <span class="st-meta">(bấm để xem)</span></span>
        <b class="ct-hma">${vnd(knXong.reduce((t, d) => t + Number(d.amount || 0), 0))}</b><span class="ct-hmp">${knXong.length} khoản</span></summary>
      <div class="ct-hmd"><div class="st-meta">${Object.entries(knXong.reduce((o, d) => ({ ...o, [d.tt]: (o[d.tt] || 0) + 1 }), {})).map(([tt, n]) => `${n} khoản ${String(NO_TT[tt] || tt).toLowerCase()}`).join(' · ')}</div><div class="ct-list">${knXong.map((d) => dongNo(d, true))}</div></div></details>` : ''}</section>`;
  const secNb = html`<section class="card stack ct-sec" id="ct-s-nb">${daiMau(mauKhung({}).nb)}
    ${dau('Nợ nội bộ', 'Kho tổng, Chủ, người quen, người nhà — để biết, không chặn chốt. Bấm tên để xem từng khoản.', html`<button type="button" class="btn sm secondary ct4-moi" data-loai="no">+ Cho nợ</button>`)}
    ${G.noiBo.length ? G.noiBo.map((g) => { const k = `nb:${g.grp}:${g.name}`;
      return html`<details class="ct-hm ct-nb" data-nb="${k}" ${MO.has(k) ? 'open' : ''}><summary><span class="ct-hmn">${g.name} <span class="pill info">${NO_GRP[g.grp] || 'Nợ khác'}</span></span>
          <b class="ct-hma">${g.con ? vnd(g.con) : html`<span class="st-meta">hết nợ</span>`}</b><span class="ct-hmp">${g.items.length} khoản</span></summary>
        <div class="ct-hmd"><div class="st-meta">Tổng ghi trong tháng ${vnd(g.tong)} · còn nợ ${vnd(g.con)}.</div><div class="ct-list">${g.items.map((d) => dongNo(d, false))}</div></div></details>`; })
      : html`<div class="st-meta">Tháng này không có khoản nợ nội bộ nào.</div>`}
    ${G.khac.length ? html`<details class="ct-hm" data-nb="khac" ${MO.has('khac') ? 'open' : ''}><summary><span class="ct-hmn">Thu nợ khoản tháng trước · dòng chưa gắn</span><b class="ct-hma"></b><span class="ct-hmp">${G.khac.length} dòng</span></summary>
      <div class="ct-hmd"><div class="st-meta">Thu nợ của khoản ghi từ tháng trước, hoặc dòng web chưa gắn được vào khoản nợ nào.</div><div class="ct-list">${G.khac.map(dong)}</div></div></details>` : ''}</section>`;
  const secLc = html`<section class="card stack ct-sec" id="ct-s-lc">${daiMau(mauKhung({}).lc)}
    ${dau('Luân chuyển tiền mặt ↔ tài khoản', 'Tiền chỉ đổi chỗ (khách chuyển khoản lấy tiền mặt, nộp tiền mặt vào tài khoản…) — không phải thu, không phải chi.', html`<button type="button" class="btn sm secondary ct4-moi" data-loai="lc">+ Luân chuyển</button>`)}
    ${G.lc.length ? html`<div class="st-meta" id="ct-lc-tong">Cả tháng: ${G.lc.length} lần · ${vnd(G.lc.reduce((t, r) => t + Number(r.amount || 0), 0))}. Bấm từng ngày để xem.</div>
      ${lcNgay(G.lc).map((g) => { const k = `lc:${g.date}`;
        return html`<details class="ct-hm ct-lcd" data-nb="${k}" ${MO.has(k) ? 'open' : ''}><summary><span class="ct-hmn">${dmy(g.date).slice(0, 5)}</span>
          <b class="ct-hma">${vnd(g.tong)}</b><span class="ct-hmp">${g.items.length} lần</span></summary>
        <div class="ct-hmd"><div class="ct-list">${g.items.map(dong)}</div></div></details>`; })}`
      : html`<div class="st-meta">Tháng này chưa có lần luân chuyển nào.</div>`}</section>`;
  return html`<div id="ct-s-nolc">${secKn}${secNb}${secLc}</div>`;
}

export function mountNo({ STC, TX, cn, month, catOpts }) {
  $$('details[data-nb]').forEach((x) => x.addEventListener('toggle', () => { if (x.open) MO.add(x.dataset.nb); else MO.delete(x.dataset.nb); }));
  const ds = (TX && TX.no) || []; const noOf = (b) => ds.find((d) => String(d.id) === b.dataset.no);
  const mat = () => showSaved('Khoản nợ này vừa thay đổi. Tải lại trang.', true);
  const thu0 = { 'Sáng': 0, 'Chiều': 1, 'Tối': 2 };
  // --- tệp 284: nội dung đầy đủ của mọi khoản (hiện ngay trên dòng) + nút cho khoản kiểu cũ; 04/12: nợ ngoài ca chỉ ghi để nhớ → Sửa số · × bằng lệnh trang Công nợ ---
  const cho = $$('.ctn-cnfix');
  const ids = ds.map((d) => Number(d.id)).filter((x) => x > 0);
  const NGUON = { vay_ngoai: 'phiếu cho vay cũ (ngoài ca)', vay_ca: 'phiếu cho vay cũ', thanh_no: 'khoản chi bấm Thành nợ' };
  const gio = (s) => { const x = String(s || ''); return x.length >= 16 ? `${dmy(x.slice(0, 10)).slice(0, 5)} ${x.slice(11, 16)}` : ''; };
  Promise.all([ids.length ? rpc('app_ct_no_them', { p_branch: cn, p_ids: ids }).catch(() => null) : null,
    cho.length ? rpc('app_cn_book', { p_branch: cn }).catch(() => null) : null]).then(([T, B]) => {
    const them = new Map(((Array.isArray(T) && T) || []).map((x) => [String(x.id), x]));
    $$('.ctn-info').forEach((el) => {   // anh Tiến 04/12: dòng còn rộng thì hiện đủ, không bắt bấm mở
      const x = them.get(el.dataset.no); if (!x || !el.isConnected) return;
      const nguon = x.nguon ? `${NGUON[x.nguon]}${x.ca_ten ? ` · ca ${x.ca_ten}` : ''}` : '';
      const bits = [x.note ? `“${x.note}”` : '', THU[x.method] || '', nguon, x.by ? `ghi bởi ${x.by}${gio(x.at) ? ` lúc ${gio(x.at)}` : ''}` : ''].filter(Boolean);
      if (bits.length) { el.textContent = bits.join(' · '); el.hidden = false; }
    });
    const fix = new Map(((B && B.rows) || []).map((r) => [String(r.id), !!r.can_fix]));
    cho.forEach((s) => {
      if (!s.isConnected) return;
      const d = noOf(s); if (!d) return;
      const x = them.get(String(d.id)); const g = s.closest('.ct-row')?.querySelector('.ctn-goi');
      const gan = (h) => { s.innerHTML = str(h); s.hidden = false; s.style.display = 'contents'; if (g) g.textContent = ''; };
      if (x && x.nguon) {   // khoản kiểu cũ: máy chủ nói sửa / xoá được không
        if (!x.sua && !x.xoa) { if (g) g.textContent = x.nguon === 'thanh_no' ? ' · khoản chi Thành nợ cũ — đã thu hoặc tháng đã chốt' : ' · phiếu cho vay cũ — đã có lần trả hoặc tháng đã chốt'; return; }
        gan(html`${x.sua ? html`<button type="button" class="btn sm secondary ctn-vsua">Sửa</button>` : ''}${x.xoa ? html`<button type="button" class="btn sm secondary danger ctn-vxoa" aria-label="Xoá khoản nợ">×</button>` : ''}`);
        const trongCa = x.nguon !== 'vay_ngoai';
        s.querySelector('.ctn-vsua')?.addEventListener('click', () => hopNgoai({ tieuDe: `Sửa khoản nợ — ${d.name || ''}`, nutLuu: 'Lưu', xong: 'Đã sửa khoản nợ.',
          giaiThich: trongCa ? `Khoản này ghi từ phiếu ca ${x.ca_ten || ''} — chỉ sửa nội dung. Sai số tiền: bấm × (khoản trở lại thành khoản chi của ca) rồi ghi lại ở trang đối soát ca.`
            : `Phiếu cho vay cũ, lấy tiền quỹ ngày ${dmy(d.date).slice(0, 5)}. Đổi số / ngày / loại tiền thì sổ quỹ đổi theo và số lệch quỹ cuối tháng đổi tương ứng.`,
          than: trongCa ? ghiChu(x.note || '') : html`${tien(fmt(d.amount))}<label class="field"><span>Ngày</span><input class="input" type="date" name="ngay" value="${d.date}"></label>${pmRadio(x.method)}${ghiChu(x.note || '')}`,
          lam: async (f, ld) => {
            const p = trongCa ? { note: f.note.value.trim() } : { amount: canTien(f), date: f.ngay.value, method: chon(f, 'pay'), note: f.note.value.trim() };
            if (!trongCa && !p.date) throw new Error('Chọn ngày.');
            await rpc('app_ct_vay_cu_sua', { p_debt: Number(d.id), p, p_reason: ld }); } }));
        s.querySelector('.ctn-vxoa')?.addEventListener('click', () => hopNgoai({ tieuDe: 'Xoá khoản nợ', nguy: true, nutLuu: 'Xoá khoản nợ', xong: 'Đã xoá khoản nợ.',
          giaiThich: x.nguon === 'vay_ngoai' ? `${d.name || ''} · ${vnd(d.amount)} — xoá cả phiếu cho vay: tiền coi như chưa ra khỏi quỹ ngày ${dmy(d.date).slice(0, 5)} (sổ quỹ và số lệch cuối tháng đổi theo).`
            : `${d.name || ''} · ${vnd(d.amount)} — bỏ khoản nợ, khoản trở lại thành khoản chi của ca ${x.ca_ten || ''} (két của ca không đổi; khoản chi cần xếp hạng mục).`,
          lam: async (f, ld) => { if (x.nguon === 'thanh_no') await rpc('app_cn_debt_fix', { p_id: Number(d.id), p_amount: null, p_reason: ld });
            else await rpc('app_ct_vay_cu_sua', { p_debt: Number(d.id), p: null, p_reason: ld }); } }));
        return;
      }
      if (fix.get(String(d.id))) {
        gan(html`<button type="button" class="btn sm secondary ctn-cnsua">Sửa</button><button type="button" class="btn sm secondary danger ctn-cnxoa" aria-label="Xoá khoản nợ">×</button>`);
        const lam = (xoa) => hopNgoai({ tieuDe: xoa ? 'Xoá khoản nợ ghi nhầm' : 'Sửa số khoản nợ', nguy: xoa, nutLuu: xoa ? 'Xoá khoản nợ' : 'Lưu',
          xong: xoa ? 'Đã xoá khoản nợ.' : 'Đã sửa số nợ.',
          giaiThich: `${d.name || 'Khách'} · ghi ngày ${dmy(d.date).slice(0, 5)} · ${vnd(d.amount)} — khoản ghi ngoài ca, không lấy tiền quỹ nên tiền quỹ không đổi.`,
          than: xoa ? '' : tien(fmt(d.amount)),
          lam: async (f, ld) => { await rpc('app_cn_debt_fix', { p_id: Number(d.id), p_amount: xoa ? null : canTien(f), p_reason: ld }); } });
        s.querySelector('.ctn-cnsua').addEventListener('click', () => lam(false));
        s.querySelector('.ctn-cnxoa').addEventListener('click', () => lam(true));
      } else if (B && g) g.textContent = ' · khoản sinh từ chỗ khác — không sửa ở đây';
    });
  });   // không hỏi được máy chủ thì để như cũ (chỉ Đã thu), không chặn trang
  // --- tệp 311 (15/12, anh Tiến): đề nghị Quán chịu của quản lý đang chờ Chủ duyệt — hiện trên dòng + dòng đếm đầu khung.
  //     Khoản đang chờ: ẩn Đã thu · Trừ lương · Quán chịu (máy chủ cũng chặn); Chủ có Duyệt / Từ chối, người đề nghị có Rút đề nghị.
  const moEl = $$('.ctn-mo');
  if (moEl.length) rpc('app_cn_mo_info', { p_branch: Number(cn) }).then((I) => {
    const M = new Map(((I && I.ds) || []).map((x) => [String(x.id), x])); const laChu = !!(I && I.chu);
    const choDs = [];
    moEl.forEach((el) => {
      const m = M.get(el.dataset.no); const d = noOf(el); if (!m || !d || !el.isConnected) return;
      if (m.qc) {
        choDs.push(d);
        el.innerHTML = str(html`<span class="pill info">Chờ Chủ duyệt Quán chịu</span>${m.qc.category ? ` · ${m.qc.category}` : ''} · ${m.qc.reason} · ${m.qc.by} đề nghị`); el.hidden = false;
        const tb = el.closest('.ct-row')?.querySelector('.ct-mvb');
        if (tb && tb.querySelector('.ctn-thu')) {   // chỉ khi dòng có nút (chưa chốt) mới đổi nút
          tb.querySelectorAll('.ctn-thu, .ctn-tl, .ctn-qc').forEach((x) => x.remove());
          tb.insertAdjacentHTML('afterbegin', str(html`${laChu ? html`<button type="button" class="btn sm ctn-qcduyet">Duyệt / Từ chối</button>` : ''}${m.qc.mine ? html`<button type="button" class="btn sm secondary ctn-qcrut">Rút đề nghị</button>` : ''}`));
          const xong = (dl, chu) => { dl?.close(); flash(chu); rerender(); };
          tb.querySelector('.ctn-qcduyet')?.addEventListener('click', () => qcDuyetHop({ id: d.id, ten: d.name, amount: d.amount, date: d.date, q: m.qc, opts: catOpts('chi', '', false), xong }));
          tb.querySelector('.ctn-qcrut')?.addEventListener('click', (ev) => { if (!confirm('Rút đề nghị Quán chịu khoản này?')) return;
            khoaNut(ev.currentTarget.parentElement, async () => { try { await rpc('app_cn_qc_rut', { p_debt: Number(d.id) }); xong(null, 'Đã rút đề nghị.'); } catch (e) { showSaved(e.message, true); } }); });
        }
      } else if (m.tu_choi) { el.innerHTML = str(html`<span class="pill mute">Chủ từ chối Quán chịu</span> ${m.tu_choi.note}`); el.hidden = false; }
    });
    const hop = document.getElementById('ctn-cho');
    if (hop && choDs.length) { hop.innerHTML = str(html`<b>${choDs.length} đề nghị Quán chịu</b> chờ Chủ duyệt · ${vnd(choDs.reduce((t, d) => t + Number(d.amount || 0), 0))}${laChu ? ' — bấm Duyệt / Từ chối ở từng dòng.' : ''}`); hop.hidden = false; }
  }).catch(() => { /* máy chủ chưa có tệp 311 / không có quyền: để như cũ */ });
  // --- Đã thu (L12): chọn ngày + loại tiền; ca là tuỳ chọn — không chọn = thu ngoài ca ---
  $$('.ctn-thu').forEach((b) => b.addEventListener('click', () => {
    const d = noOf(b); if (!d) return mat();
    const cas = caThemDuoc(STC).filter((c) => String(c.date) > String(d.date) || (String(c.date) === String(d.date) && (!d.shift || (thu0[c.shift] ?? 9) >= (thu0[d.shift] ?? 0))));
    const hn = vnToday(); const cuoi = `${month}-31`; const ngay0 = hn.startsWith(month) ? hn : hn > cuoi ? '' : d.date;
    const dl = hopNgoai({ tieuDe: `Đã thu nợ — ${d.name || ''}`, nutLuu: 'Ghi đã thu', xong: 'Đã ghi thu nợ.',
      giaiThich: `Khoản nợ ${vnd(d.amount)} ghi ngày ${dmy(d.date).slice(0, 5)}. Thu ít hơn thì phần còn lại thành khoản nợ riêng.`,
      than: html`${tien(fmt(d.amount))}${pmRadio('tien_mat')}
        <label class="field"><span>Ca (không chọn = thu ngoài ca)</span><select class="input" name="ca"><option value="">— Ngoài ca —</option>${cas.map((c) => html`<option value="${c.id}">${caTen(c)}</option>`)}</select></label>
        <label class="field" data-l="ngay"><span>Ngày thu</span><input class="input" type="date" name="ngay" value="${ngay0}" min="${d.date}" max="${hn}"></label>
        <div class="alert warn" data-l="ca" style="display:none">Ghi vào ca đã Hoàn thành: lưu xong ca đó tự Mở lại, quản lý vào Hoàn thành lại.</div>`,
      lam: async (f, ld) => { const a = canTien(f); if (a > Number(d.amount)) throw new Error(`Số thu không được lớn hơn số nợ ${fmt(d.amount)}.`);
        if (f.ca.value) await rpc('app_fin_ca_sua', { p_report: Number(f.ca.value), p_op: 'thu_no', p: { debt: Number(d.id), kind: chon(f, 'pay'), amount: a }, p_reason: ld, p_xem: false });
        else { if (!f.ngay.value) throw new Error('Chọn ngày thu.'); await rpc('app_stc_collect', { p_debt: Number(d.id), p: { date: f.ngay.value, kind: chon(f, 'pay'), amount: a }, p_reason: ld }); } } });
    const f = dl.querySelector('form'); const an = () => { f.querySelector('[data-l=ngay]').style.display = f.ca.value ? 'none' : ''; f.querySelector('[data-l=ca]').style.display = f.ca.value ? '' : 'none'; };
    f.addEventListener('change', an); an();
  }));
  // --- 08/12/2026 (anh Tiến): Thu nợ nhiều khoản — tích các khoản còn nợ (khách + nợ nội bộ), "Chọn tất cả";
  //     mỗi khoản thu đủ số nợ, NGOÀI CA, cùng một ngày + một loại tiền + một lý do. Từng khoản gọi đúng lệnh của nút Đã thu ngoài ca (app_stc_collect).
  document.getElementById('ctn-nhieu')?.addEventListener('click', () => {
    const { khach, noiBo } = thuNhieu(ds); const tat = [...khach, ...noiBo]; if (!tat.length) return mat();
    const byId = new Map(tat.map((d) => [String(d.id), d]));
    // anh Tiến 08/12: thu nợ thường làm lúc chốt tháng (đầu tháng sau) — ngày thu thuộc tháng nào thì tiền vào "Phải rút về" của tháng đó → tháng đã qua điền sẵn ngày cuối tháng
    const hn = vnToday(); const [ny, nm] = month.split('-').map(Number); const cuoiT = new Date(Date.UTC(ny, nm, 0)).toISOString().slice(0, 10);
    const ngay0 = hn.startsWith(month) ? hn : hn > cuoiT ? cuoiT : '';
    const dong = (d) => html`<label class="ctn-nh-row"><input type="checkbox" name="d" value="${d.id}"><span class="grow"><b>${d.name || '(không ghi tên)'}</b>
      ${d.khach ? '' : html` <span class="pill info">${NO_GRP[d.grp] || 'Nợ khác'}</span>`}<span class="st-meta"> · ${d.report_id ? `ca ${d.shift || ''} ` : 'ngoài ca '}${dmy(d.date).slice(0, 5)}${d.cu ? ' · nợ từ tháng trước' : ''}</span></span><b class="ctn-nh-amt">${vnd(d.amount)}</b></label>`;
    const nhom = (ten, xs) => (xs.length ? html`<div class="pc-sub">${ten} (${xs.length})</div>${xs.map(dong)}` : '');
    const dl = dialog(html`<form class="stack ct-dlg" style="gap:12px" id="ctn-nh-hop" novalidate><style>
      .ctn-nh-list{max-height:46vh;overflow:auto;border:1px solid var(--line,#e5e5e5);border-radius:10px;padding:4px 10px}
      .ctn-nh-row{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line,#eee);cursor:pointer}
      .ctn-nh-row:last-child{border-bottom:0} .ctn-nh-row .grow{min-width:0;overflow-wrap:anywhere} .ctn-nh-amt{white-space:nowrap}
      .ctn-nh-all{display:flex;gap:10px;align-items:center;font-weight:600;cursor:pointer}
      .ctn-nh-row input,.ctn-nh-all input{width:20px;height:20px;flex:none}</style>
      <h2 style="margin:0">Thu nợ nhiều khoản</h2>
      <div class="st-meta">Tích các khoản đã trả. Mỗi khoản ghi <b>Đã thu đủ số nợ</b>, ghi <b>ngoài ca</b>, cùng một ngày và một loại tiền. Khoản chỉ trả một phần hoặc muốn ghi vào ca thì bấm Đã thu ở đúng dòng.</div>
      <label class="ctn-nh-all"><input type="checkbox" name="all"> Chọn tất cả · ${tat.length} khoản · ${vnd(tat.reduce((t, d) => t + d.amount, 0))}</label>
      <div class="ctn-nh-list">${nhom('KHÁCH NỢ', khach)}${nhom('NỢ NỘI BỘ', noiBo)}</div>
      <div class="alert info" id="ctn-nh-tong">Chưa chọn khoản nào.</div>
      ${pmRadio('tien_mat')}
      <label class="field"><span>Ngày thu</span><input class="input" type="date" name="ngay" value="${ngay0}" max="${hn}"></label>
      <div class="st-meta" id="ctn-nh-thang">Ngày thu thuộc tháng nào thì tiền thu nợ cộng vào "Phải rút về" của tháng đó (rồi theo phiếu rút về Quỹ ngoài). Muốn tính vào tháng ${month.slice(5)}/${month.slice(0, 4)} thì để ngày trong tháng này.</div>
      <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="ly_do" maxlength="300" autocomplete="off"></label><div class="ct-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Ghi đã thu</button></div></form>`);
    const f = dl.querySelector('form'); const hop = () => [...f.querySelectorAll('input[name=d]')];
    const daChon = () => hop().filter((x) => x.checked).map((x) => byId.get(x.value)).filter(Boolean);
    const cap = () => {   // tổng đã chọn + ô "Chọn tất cả" + ngày thu sớm nhất được chọn
      const c = daChon(); const n = hop().length;
      f.all.checked = c.length === n; f.all.indeterminate = c.length > 0 && c.length < n;
      const tu = thuNhieuTu(c); f.ngay.min = tu || '';
      f.querySelector('#ctn-nh-tong').textContent = c.length ? `Đã chọn ${c.length} khoản · tổng ${vnd(c.reduce((t, d) => t + d.amount, 0))}${tu ? ` · ngày thu từ ${dmy(tu).slice(0, 5)} trở đi` : ''}` : 'Chưa chọn khoản nào.';
    };
    f.all.addEventListener('change', () => { hop().forEach((x) => { x.checked = f.all.checked; }); cap(); });
    hop().forEach((x) => x.addEventListener('change', cap)); cap();
    dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    f.addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(dl, async () => {
      const c = daChon(); const ngay = f.ngay.value; const ld = f.ly_do.value.trim(); const kind = chon(f, 'pay');
      if (!c.length) return loiHop(dl, 'Tích ít nhất một khoản.');
      if (!ngay) return loiHop(dl, 'Chọn ngày thu.');
      if (ngay > hn) return loiHop(dl, 'Ngày thu không được sau hôm nay.');
      const som = c.filter((d) => String(d.date) > ngay);
      if (som.length) return loiHop(dl, `Ngày thu ${dmy(ngay).slice(0, 5)} sớm hơn ngày ghi nợ của: ${som.map((d) => `${d.name || '?'} (${dmy(d.date).slice(0, 5)})`).join(', ')}.`);
      if (!ld) { loiHop(dl, 'Ghi lý do.'); f.ly_do.focus(); return; }
      const xong = []; const hong = [];
      for (const d of c) {   // lần lượt từng khoản: khoản nào máy chủ từ chối thì báo tên, khoản khác vẫn ghi
        try { await rpc('app_stc_collect', { p_debt: Number(d.id), p: { date: ngay, kind, amount: d.amount }, p_reason: ld }); xong.push(d); }
        catch (e) { hong.push(`${d.name || '?'} ${vnd(d.amount)}: ${e.message}`); }
      }
      if (!xong.length) return loiHop(dl, `Chưa ghi được khoản nào. ${hong.join(' · ')}`);
      dl.close();
      const tong = vnd(xong.reduce((t, d) => t + d.amount, 0));
      flash(hong.length ? `Đã thu ${xong.length}/${c.length} khoản · ${tong}. Chưa ghi được: ${hong.join(' · ')}` : `Đã ghi thu ${xong.length} khoản · ${tong}.`, hong.length ? 'error' : 'ok');
      rerender();
    }); });
  });
  // --- Quán chịu (L13, chỉ Chủ): chọn hạng mục chi + lý do → tính vào chi phí của tháng, không đổi tiền quỹ ---
  $$('.ctn-qc').forEach((b) => b.addEventListener('click', () => {
    const d = noOf(b); if (!d) return mat();
    hopNgoai({ tieuDe: `Quán chịu khoản nợ ${vnd(d.amount)}`, nutLuu: 'Quán chịu', nguy: true, xong: 'Đã ghi Quán chịu — tính vào chi phí của tháng.',
      giaiThich: `${d.name || 'Khách'} nợ ngày ${dmy(d.date).slice(0, 5)} không đòi được. Khoản nợ đóng lại, ${vnd(d.amount)} tính vào chi phí của tháng (lãi giảm đúng số này). Tiền quỹ không đổi vì tiền đã ra từ lúc cho nợ.`,
      than: html`<label class="field"><span>Tính vào hạng mục chi</span><select class="input" name="cat"><option value="">— Chọn hạng mục —</option>${catOpts('chi', '', false)}</select></label>`,
      lam: async (f, ld) => { if (!f.cat.value) throw new Error('Chọn hạng mục chi.'); await rpc('app_cn_quan_chiu', { p_debt: Number(d.id), p_category: Number(f.cat.value), p_reason: ld }); } });
  }));
  $$('.ctn-qchuy').forEach((b) => b.addEventListener('click', () => {
    const d = noOf(b); if (!d) return mat();
    hopNgoai({ tieuDe: 'Huỷ Quán chịu', nutLuu: 'Huỷ Quán chịu', nguy: true, xong: 'Đã huỷ Quán chịu — khoản nợ mở lại.',
      giaiThich: `${d.name || 'Khách'} · ${vnd(d.amount)}: khoản chi "Quán chịu" bị xoá, khoản nợ quay lại "Còn nợ" (lại chặn Chốt tiền).`,
      lam: async (f, ld) => { await rpc('app_cn_quan_chiu_huy', { p_debt: Number(d.id), p_reason: ld }); } });
  }));
  // --- Trừ lương: đúng lệnh + hộp chọn người chịu của trang Công nợ ---
  $$('.ctn-tl').forEach((b) => b.addEventListener('click', () => khoaNut(b.parentElement, async () => {
    const d = noOf(b); if (!d) return mat();
    let X; let T;
    try { [X, T] = await Promise.all([rpc('app_cn_tl_xem', { p_debt: Number(d.id) }), import('./pages/so_thu_chi.js?v=2026.12.23.10')]); } catch (e) { return showSaved(e.message, true); }
    const dl = dialog(html`<form class="stack ct-dlg cn-tld" style="gap:12px"><h2 style="margin:0">Khách không trả → Trừ lương</h2>
      <div>${d.name || 'Khách'} · ca ${X.shift} ${dmy(X.date).slice(0, 5)} · còn nợ <b>${vnd(X.amount)}</b></div>
      <div class="st-meta">Tích người làm ca phải chịu — web tự chia đều, sửa tay được. Tổng phải đúng ${fmt(X.amount)}. Khoản nợ đóng lại; không phải chi phí, không đổi két và đối soát của ca.</div>
      ${(X.people || []).length ? T.tlPick(X.people, Number(X.amount), 'kn') : html`<div class="alert warn">Phiếu ca chưa có người làm ca.</div>`}
      <div class="alert info">Đã trừ lương — khách trả thì đưa nhân viên, không cho vào két.</div>
      <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="why" maxlength="300" autocomplete="off" placeholder="vd: khách quỵt, không liên lạc được"></label>
      <div class="ct-err" role="alert"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm" type="submit">Trừ lương</button></div></form>`);
    dl.querySelectorAll('[data-money]').forEach((i) => i.classList.add('money')); bindMoneyInputs(dl); T.bindTlPick(dl);
    dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    dl.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(dl, async () => {
      try {
        const ps = T.tlPicked(dl, X.people || [], 'kn').filter((p) => p.amount > 0); const why = dl.querySelector('[name=why]').value.trim();
        if (!ps.length) throw new Error('Tích người phải chịu.');
        const t = ps.reduce((a, p) => a + p.amount, 0); if (t !== Number(X.amount)) throw new Error(`Tổng ${fmt(t)} — phải đúng ${fmt(X.amount)}.`);
        if (!why) throw new Error('Ghi lý do.');
        await rpc('app_cn_tl', { p_debt: Number(d.id), p_people: ps, p_reason: why }); dl.close(); flash('Đã trừ lương — khách trả thì đưa nhân viên, không cho vào két.'); rerender();
      } catch (e) { loiHop(dl, e.message); }
    }); });
  })));
}

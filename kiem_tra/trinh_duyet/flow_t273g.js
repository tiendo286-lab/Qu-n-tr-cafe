// Bài thử 03/12 (lỗi Thấp a10.18, a10b.6/7/8/14/15 — chỉ giao diện): đo tràn ngang + nút / ô chọn / summary thấp hơn 32px ở màn hẹp
// trên các trang Lịch tổng, Lịch cơ sở, Hôm nay, Việc, Sổ thu chi (Tổng / Thu / Chi / Quỹ ngoài), Yêu cầu duyệt, Chốt tháng, Bảng công,
// Nhân viên, Hàng hoá › Kiểm soát, Đối soát ca ①. Máy tính: chỉ đo tràn ngang + cột Tài khoản (Nhân viên) không ngắt giữa chữ.
// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_t273g và test/phone.html?... (role chu / qlt / ql)
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], txt = (e) => (e?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (fn, n = 120) => { for (let i = 0; i < n; i++) { if (typeof fn === 'string' ? $(fn) : fn()) return true; await sleep(100); } return false; };
  const r = []; const ok = (c, m) => r.push(`${c ? 'ĐẠT' : 'LỖI'} ${m}`);
  window.confirm = () => false; window.alert = () => {};
  const hep = innerWidth <= 480;
  const di = async (h) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; await wait('#root .page-head, #root h1', 80); await sleep(1200); };
  const vis = (e) => { const b = e.getBoundingClientRect(); if (!b.width || !b.height) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('dialog:not([open]), [hidden], .sidebar, .navd, .appbar, .bnav, nav.tabbar'); };
  const nho = () => $$('#root button, #root a.btn, #root select, #root details > summary, #root .btn').filter(vis)
    .filter((e) => e.getBoundingClientRect().height < 32 && !e.closest('.tb-it, .hub-tabs, .stc-tabs, table.cal, .ws-d'))
    .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ').slice(0, 2).join('.')}"${txt(e).slice(0, 18)}"=${Math.round(e.getBoundingClientRect().height)}`);
  const tran = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
  const trang = async (ten, h) => {
    await di(h);
    if (!$('#root .page-head, #root h1') || /không có quyền|Không có quyền/.test(txt($('#root')).slice(0, 300))) { r.push(`ĐẠT ${ten}: (không vào được với vai này — bỏ qua)`); return false; }
    const t = tran(); ok(t <= 1, `${ten}: không tràn ngang (${t}px)`);
    if (hep) { const n = [...new Set(nho())]; ok(n.length === 0, `${ten}: nút / ô chọn / summary ≥ 32px (${n.length}${n.length ? ': ' + n.slice(0, 8).join(', ') : ''})`); }
    return true;
  };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1000);
    // a4.23: Excel phiếu xuất — dòng chỉ có tên hàng, ô số lượng trống / chữ → dừng, báo đúng dòng (không đọc thành 0)
    {
      const { xlsx } = await import('../js/excel.js'); const N = await import('../js/nhap_hang.js'); const X = await xlsx();
      const file = (rows) => { const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['PHIẾU XUẤT'], ['Số đơn', 'PX273'], ['Thời gian xuất', '30/11/2026'], ['Mã hàng', 'Tên hàng', 'Đơn vị tính', 'Số lượng', 'Đơn giá', 'Tổng'], ...rows, ['Tổng', null, null, null, null, 5000]]), 'A');
        return new File([X.write(wb, { type: 'array', bookType: 'xlsx' })], 'a.xlsx'); };
      const loi = async (p) => { try { await p; return ''; } catch (e) { return e.message; } };
      const m1 = await loi(N.parseXuatExcel(file([['C1', 'Cam', 'Kg', 1, 5000, 5000], [null, 'Chanh', null, null, null, null]])));
      ok(/dòng 6 "Chanh": số lượng để trống/.test(m1), `Excel: dòng chỉ có tên, số lượng trống → báo dòng 6 (${m1.slice(0, 120)})`);
      const m2 = await loi(N.parseXuatExcel(file([['C1', 'Cam', 'Kg', 'hai', 5000, 5000]])));
      ok(/dòng 5 "Cam": số lượng "hai" không đọc được/.test(m2), `Excel: số lượng là chữ → báo dòng 5 (${m2.slice(0, 120)})`);
      const P = await N.parseXuatExcel(file([['C1', 'Cam', 'Kg', 1, 5000, 5000]])).catch((e) => ({ err: e.message }));
      ok(P.lines?.length === 1 && P.lines[0].qty === 1, 'Excel: phiếu đúng vẫn đọc bình thường');
    }
    // Hàng hoá: quản lý cơ sở không được giao (role=ql&noassign=1) không thấy nút đối soát hàng; Chủ / QLT / QL được giao thấy như cũ
    {
      const P = new URLSearchParams(location.search); const role = P.get('role'); const khong = role === 'ql' && !!P.get('noassign');
      const { rpc } = await import('../js/sb.js');
      const nid = await rpc('app__test_ca_hang', { p_id: 182 }).catch(() => null);   // máy chủ giả: một lần hàng kho tổng đã nhận, chưa đối soát (cơ sở của ca 182)
      const G = await rpc('app_gh_inbox', { p_branch: null }).catch(() => null);
      const d = ((G && G.rows) || []).find((x) => x.id === nid) || ((G && G.rows) || []).find((x) => x.state !== 'dang_chuyen' && !x.recon_at && x.doc_no);
      if (!d || !G.can_recon) r.push('ĐẠT Hàng hoá: (không có lần giao chờ đối soát / vai không đối soát — bỏ qua)');
      else {
        await di('#/hang-hoa/doi-soat?ds=' + d.id); await wait('.gh-wrap h1', 50); await sleep(300);
        const nut = $$('.gh-one, .gh-fix, .gh-all, #gh-done, #gh-reopen, #gh-rdel, .bu-ok, .bu-un, .bu-fix').length;
        ok(khong ? nut === 0 : nut > 0, `Hàng hoá › đối soát lần giao ${d.id}: ${khong ? 'quản lý không được giao — không có nút đối soát' : 'có nút đối soát như cũ'} (${nut} nút)`);
        await di('#/hang-hoa?id=' + d.id); await wait('#hh-head', 50); await sleep(300);
        const lk = $$('#hh-head a').filter((a) => /Quản lý đối soát|Xác nhận hàng giao bù/.test(txt(a))).length;
        ok(khong ? lk === 0 : true, `Hàng hoá › lần nhận ${d.id}: ${khong ? 'không có nút Quản lý đối soát' : 'mở được'} (${lk})`);
      }
    }
    await trang('Lịch tổng', '#/quan-ly/lich-tong?tuan=2026-11-09');
    await trang('Lịch cơ sở', '#/quan-ly/lich-co-so?tuan=2026-11-09');
    await trang('Hôm nay', '#/hom-nay');
    await trang('Việc', '#/viec');
    await trang('Sổ thu chi › Tổng', '#/quan-ly/so-thu-chi?tab=tong');
    if (hep && $('#stc-page')) {   // a10b.8: số âm ở Tổng không rơi dòng
      const neg = $$('#stc-page td, #stc-page .num, #stc-page b').filter((e) => vis(e) && /^[−-]\d{1,3}(\.\d{3})+/.test(txt(e)) && e.children.length === 0);
      const roi = neg.filter((e) => { const lh = parseFloat(getComputedStyle(e).lineHeight) || 20; return e.getBoundingClientRect().height > lh * 1.6; });
      ok(roi.length === 0, `Sổ thu chi › Tổng: số âm không rơi xuống dòng (${neg.length} số, ${roi.length} rơi${roi.length ? ': ' + roi.slice(0, 3).map(txt).join(' | ') : ''})`);
    }
    await trang('Sổ thu chi › Sổ thu', '#/quan-ly/so-thu-chi?tab=thu');
    await trang('Sổ thu chi › Sổ chi', '#/quan-ly/so-thu-chi?tab=chi');
    if ($('.stc-qn')) await trang('Sổ thu chi › Quỹ ngoài', '#/quan-ly/so-thu-chi?cn=ngoai&tab=tong');
    await trang('Yêu cầu duyệt', '#/quan-ly/cho-duyet');
    if (await trang('Chốt tháng', '#/quan-ly/chot-thang') && hep) {   // a10b.8: "28.350.000 đ" không tách "đ" xuống dòng
      const vnd = $$('#root *').filter((e) => vis(e) && e.children.length === 0 && /^\d{1,3}(\.\d{3})+\s?đ$/.test(txt(e)));
      const roi = vnd.filter((e) => { const lh = parseFloat(getComputedStyle(e).lineHeight) || 20; return e.getBoundingClientRect().height > lh * 1.6; });
      ok(roi.length === 0, `Chốt tháng: số tiền "… đ" không tách dòng (${vnd.length} số, ${roi.length} tách)`);
    }
    await trang('Bảng công', '#/quan-ly/bao-cao?tab=bang-cong');
    if (await trang('Nhân viên', '#/quan-ly/nhan-vien') && !hep) {   // a10b.7: cột Tài khoản không ngắt giữa chữ, nút Tài khoản ▾ không bị cắt mép phải khung bảng
      const tw = $('#root .table-wrap')?.getBoundingClientRect();
      const cut = $$('#root table .acc-menu > summary').filter(vis).filter((e) => tw && e.getBoundingClientRect().right > tw.right + 1);
      ok(cut.length === 0, `Nhân viên: nút Tài khoản ▾ nằm trong khung bảng, không bị cắt (${cut.length} nút bị cắt)`);
      const word = $$('#root table td[data-label="Tài khoản"]').filter(vis).filter((e) => getComputedStyle(e).wordBreak === 'break-all');
      ok(word.length === 0, `Nhân viên: chữ trong cột Tài khoản không ngắt giữa chữ (${word.length})`);
    }
    if (await trang('Phiếu chốt ca đã gửi', '#/ca/phieu?id=182')) {   // a10b.15: ô đã khoá không nền trắng
      await sleep(600);
      const kh = $$('#pc-form input, #pc-form select, #pc-form textarea').filter((e) => vis(e) && !['checkbox', 'radio', 'hidden', 'file'].includes(e.type) && (e.disabled || e.readOnly));
      const trang0 = kh.filter((e) => /rgb\(255, 255, 255\)/.test(getComputedStyle(e).backgroundColor));
      ok(trang0.length === 0, `Phiếu chốt ca: ô đã khoá có nền xám nhạt (${kh.length} ô khoá, ${trang0.length} còn nền trắng)`);
    }
    await trang('Hàng hoá › Kiểm soát', '#/hang-hoa/kiem-soat');
    if (await trang('Đối soát ca ①', '#/ca/doi-soat?id=182&tab=viec') && hep) {   // a10b.6: các nút ở bước ① không dính nhau
      const bs = $$('#root .btn').filter(vis).map((e) => e.getBoundingClientRect());
      let dinh = 0; for (let i = 0; i < bs.length; i++) for (let j = 0; j < bs.length; j++) { if (i === j) continue; const a = bs[i], b = bs[j];
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 4 && b.top >= a.bottom - 1 && b.top - a.bottom < 4) dinh++; }
      ok(dinh === 0, `Đối soát ca ①: nút không dính sát nút hàng dưới (${dinh} cặp)`);
    }
  } catch (e) { r.push('LỖI flow: ' + e.message + ' ' + String(e.stack).slice(0, 300)); }
  const er = (window.__ERR || []).filter((e) => !/404/.test(e)); if (er.length) r.push('LỖI console: ' + er.slice(0, 3).join(' | '));
  const hong = r.filter((m) => m.startsWith('LỖI')); out.length = 0; out.push({ route: 't273g', title: `${r.length - hong.length} đạt, ${hong.length} hỏng`, errs: hong, text: r.join(' · ') });
};

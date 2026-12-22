// Bước 104: menu Hàng hoá tách hẳn khỏi chốt ca — Nhận hàng (không cần phiếu chốt ca: chụp ảnh → chọn món → lặp → gửi; không hoá đơn),
// Đối soát (theo từng ảnh), Kiểm soát (thiếu → chờ giao bù, thừa → chờ hoá đơn bổ sung, tiền tháng), đường dẫn cũ tự chuyển; Chốt ca / phiếu ca không còn khung hàng.
// role=chu (confirm=1). Không dùng dữ liệu thật.
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (s, r) => ($(s, r)?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 1500) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const setFiles = (inp, files) => { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); };
  const setv = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; await wait(sel); await sleep(1000); };
  const W = () => `rộng ${document.documentElement.clientWidth}/${document.documentElement.scrollWidth}`;
  const r = []; window.confirm = () => true;
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(2500);
    const { rpc } = await import('../js/sb.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const id = await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXT104', ship_at: day + ' 08:15', total: 300000, lines: [
      { code: 'A1', name: 'Sữa đặc thử', unit: 'Hộp', qty: 10, price: 20000, amount: 200000 }, { code: 'A2', name: 'Đường thử', unit: 'Kg', qty: 5, price: 10000, amount: 50000 },
      { code: 'A3', name: 'Cà phê thử', unit: 'Gói', qty: 2, price: 20000, amount: 40000 }, { code: 'A4', name: 'Khăn giấy thử', unit: 'Gói', qty: 1, price: 10000, amount: 10000 }] } });
    const cv = document.createElement('canvas'); cv.width = 60; cv.height = 40; cv.getContext('2d').fillRect(0, 0, 60, 40);
    const img = () => new Promise((ok) => cv.toBlob((b) => ok(new File([b], 'hang.png', { type: 'image/png' })), 'image/png'));
    // menu
    await go('#/hang-hoa/nhan', '#ivt-page');   // 18/12: quản lý / Chủ về trang Hàng hoá theo phiếu IVT (#ivt-page); thẻ theo lần nhận ở danh sách cũ #/hang-hoa/cu
    r.push(`menu Hàng hoá: ${$$('.hub-tabs a').map((a) => a.innerText.replace(/\s+/g, ' ')).join(' | ')} · Quản lý ca còn Giao hàng: ${/Giao hàng/.test(txt('.sidebar'))} · ${W()}`);
    r.push(`trang Nhận hàng: ${$$('.branch-tabs a').map((a) => a.innerText.replace(/\s+/g, ' ')).join(' ')} · thẻ: ${txt('.hh-card').slice(0, 90)} · nút không HĐ ${!!$('.gh-nohd, #hh-nohd')}`);
    // Chốt ca không còn thẻ hàng (17/12: từ 01/12 Chốt ca xem từng ngày, không còn bảng tuần .cw-bar → nhận trang bằng thanh ngày .ccn-bar như flow_ccn)
    await go('#/ca', '.ccn-bar'); r.push(`Chốt ca còn thẻ hàng: ${!!$('#gh-home, .gh-hero')}`);
    // đường dẫn cũ
    location.hash = '#/quan-ly/giao-hang?nhan=' + id; await wait('#gh-recv .gh-prog'); await sleep(800);
    r.push(`link cũ → ${location.hash.split('?')[0]}`);
    location.hash = '#/ke-toan/hoa-don?cn=1'; for (let i = 0; i < 100 && !location.hash.startsWith('#/hang-hoa'); i++) await sleep(100); await sleep(800);
    r.push(`link cũ kế toán → ${location.hash.split('?')[0]}`);
    // nhận hàng KHÔNG cần mở phiếu chốt ca
    await go('#/hang-hoa/nhan?nhan=' + id, '#gh-recv .gh-prog');
    r.push(`mở nhận: ${txt('#gh-recv h1')} · ${txt('#gh-recv .sub')} · ${txt('.gh-prog')} · ${W()}`);
    const sel = (name) => $$('.gh-sel').find((x) => x.innerText.includes(name));
    const tick = (name) => { const c = sel(name).querySelector('.gh-c'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); };
    setFiles($('#gh-shot'), [await img()]); await wait('.gh-pickc'); await sleep(300);
    tick('Sữa'); tick('Đường'); setv(sel('Đường').querySelector('.gh-q'), '4'); await sleep(200);
    setv($$('.gh-note').find((n) => !n.hidden).querySelector('input'), 'thiếu 1 bao'); $('#gh-ps').click(); await sleep(2500); await wait('.gh-th');
    setFiles($('#gh-shot'), [await img()]); await wait('.gh-pickc'); await sleep(300);
    tick('Cà phê'); setv(sel('Cà phê').querySelector('.gh-q'), '3'); await sleep(200);
    setv($$('.gh-note').find((n) => !n.hidden).querySelector('input'), 'kho giao dư 1 gói'); $('#gh-ps').click(); await sleep(2500);
    $$('.gh-none').find((b) => b.closest('.gh-li').innerText.includes('Khăn')).click(); await wait('dialog[open] form'); await sleep(200);
    let f = $$('dialog[open] form').pop(); f.nt.value = 'không có trong thùng'; f.requestSubmit(); await sleep(800);
    await wait('#gh-dshot', 300); setFiles($('#gh-dshot'), [await img()]); await sleep(3000); await wait('#gh-send', 300); 
    r.push(`hết món: ${txt('.gh-prog')} · nút ${txt('#gh-send')}`);
    // 17/12: từ 30/11 gửi xong về trang Nhận hàng hoá mới #/hang-hoa?cn=… (danh sách #hh-list), không còn danh sách cũ .gh-wrap .card
    $('#gh-send').click(); await sleep(3000); await wait('#ivt-page');   // 18/12: quản lý / Chủ về trang Hàng hoá theo phiếu IVT (#ivt-page); thẻ theo lần nhận ở danh sách cũ #/hang-hoa/cu
    let G = await rpc('app_gh_inbox', { p_branch: 1 }); let D = G.rows.find((x) => x.id === id);
    r.push(`sau gửi: ${D.state} · phiếu ca ${D.received_report_id ?? 'không gắn'} · ${D.lines.map((l) => l.name.split(' ')[0] + '=' + l.qty_received).join(' ')} · ${D.photos.length} ảnh · về ${location.hash}`);
    // tệp 271: không còn tự gõ món nhận không hoá đơn — quản lý tạo phiếu giao trước (chọn món từ danh sách), nhân viên nhận như hàng có hoá đơn
    await go('#/hang-hoa/nhan?cn=1', '#hh-list, .hh-wrap'); r.push(`nút tự gõ cũ: ${!!$('.gh-nohd')} · nhắc: ${txt('#hh-nv-khd')}`);
    if ($('.gh-nohd')) window.__ERR.push('Còn nút tự gõ món nhận không hoá đơn');
    const kD = await rpc('app_hh_item_add', { p_name: 'Đá viên thử', p_code: null, p_unit: 'Bao' }); const kL = await rpc('app_hh_item_add', { p_name: 'Ly giấy thử', p_code: null, p_unit: 'Cây' });
    const pk = await rpc('app_hh_khd_save', { p_id: null, p: { branch_id: 1, work_date: day, note: 'tài xế giao, chưa có phiếu', lines: [{ key: kD, qty: 3 }, { key: kL, qty: 1.5 }] } });
    await go('#/hang-hoa/nhan?nhan=' + pk, '#gh-recv .gh-prog');
    r.push(`phiếu giao mở: ${txt('#gh-recv h1')} · ${txt('.gh-prog')} · ${$$('.gh-li').map((x) => x.innerText.replace(/\s+/g, ' ')).join(' / ')}`);
    setFiles($('#gh-shot'), [await img()]); await wait('.gh-pickc'); await sleep(300);
    $$('.gh-sel .gh-c').forEach((c) => { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }); $('#gh-ps').click(); await sleep(3000);
    await wait('#gh-dshot', 300); setFiles($('#gh-dshot'), [await img()]); await sleep(3000); await wait('#gh-send', 300); r.push(`nút: ${txt('#gh-send')}`); $('#gh-send').click(); await sleep(3000);
    G = await rpc('app_gh_inbox', { p_branch: 1 }); const K = G.rows.find((x) => x.id === pk);
    r.push(`phiếu giao máy chủ: ${K.state} · ${K.lines.map((l) => l.name + '=' + l.qty_received + '/' + l.qty_plan + ' ' + (l.unit || '')).join(', ')} · ${K.photos.length} ảnh · về ${location.hash}`);
    if (K.state !== 'cho_hoa_don' || K.lines.some((l) => Number(l.qty_received) !== Number(l.qty_plan))) window.__ERR.push('Phiếu giao không hoá đơn nhận sai: ' + K.state);
    // đối soát
    await go('#/hang-hoa/cu?cn=1&xem=toi', '#hh-list');   // 18/12: quản lý / Chủ về trang Hàng hoá theo phiếu IVT (#ivt-page); thẻ theo lần nhận ở danh sách cũ #/hang-hoa/cu
    r.push(`trang Đối soát: ${$$('.hh-chips a').map((a) => a.innerText.replace(/\s+/g, ' ')).join(' | ')} · ${W()}`);
    await go('#/hang-hoa/doi-soat?ds=' + id, '.ds-top');
    for (let k = 0; k < 8 && $('.gh-one, .gh-all'); k++) { $('.gh-one, .gh-all').click(); await sleep(1200); }
    $('#gh-done').click(); await sleep(3000);
    r.push(`đối soát xong: ${(await rpc('app_nh_list', { p_month: day.slice(0, 7), p_branch: 1 })).rows.find((x) => x.id === id).recon_at ? 'đã xác nhận' : 'CHƯA'} · về ${location.hash}`);
    // kiểm soát
    await go('#/hang-hoa/kiem-soat?cn=1', '.ks-wrap');
    r.push(`Kiểm soát: ${$$('.ks-h').map((h) => h.innerText.replace(/\s+/g, ' ')).join(' | ')} · tiền: ${txt('.ks-money .ks-kv')} · ${W()}`);
    r.push(`chờ giao bù: ${$$('.ks-sec')[0].querySelectorAll('.ks-row').length ? txt('.ks-sec .ks-row .grow') : 'KHÔNG'}`);
    // phiếu xuất sau có giao bù
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXT104B', ship_at: day + ' 15:00', total: 60000, lines: [
      { code: 'A2', name: 'Đường thử', unit: 'Kg', qty: 1, price: 10000, amount: 10000 }, { code: 'A1', name: 'Sữa đặc thử', unit: 'Hộp', qty: 2, price: 20000, amount: 40000 }, { code: 'A4', name: 'Khăn giấy thử', unit: 'Gói', qty: 1, price: 10000, amount: 10000 }] } });
    await go('#/hang-hoa/kiem-soat?cn=1', '.ks-wrap');
    // tệp 330: "Đã giao bù" bấm tay chỉ chọn hàng nhận dư ngoài hoá đơn — dòng Đường đã có trên phiếu xuất PXT104B không còn chọn được (kiểu cũ làm giảm tiền phải trả kho)
    $$('.ks-row').find((x) => x.innerText.includes('Đường')).querySelector('button.ks-bu').click(); await wait('dialog[open] form'); await sleep(300);
    f = $$('dialog[open] form').pop(); r.push(`hộp giao bù Đường: ${$$('.ks-cand', f).length} dòng chọn được · ${(f.querySelector('.alert')?.innerText || '').replace(/\s+/g, ' ').slice(0, 90)}`);
    if ($$('.ks-cand', f).length || f.querySelector('button[type=submit]')) window.__ERR.push('Hộp Đã giao bù còn cho chọn dòng đã có trên phiếu xuất');
    f.querySelector('[data-x]').click(); await sleep(300);
    $$('.ks-row').find((x) => x.innerText.includes('Khăn')).querySelector('.ks-cancel').click(); await wait('dialog[open] form'); await sleep(300);
    f = $$('dialog[open] form').pop(); f.requestSubmit(); await sleep(300); r.push(`huỷ thiếu lý do: ${txt('dialog[open] .ks-err')}`);
    f.rs.value = 'đã giao'; f.requestSubmit(); await sleep(300); const ngan = txt('dialog[open] .ks-err'); r.push(`huỷ lý do ngắn: ${ngan}`);   // tệp 330: lý do ít nhất 3 chữ
    if (!/ít nhất 3 chữ/.test(ngan)) window.__ERR.push('Huỷ với lý do 2 chữ không bị chặn');
    f.rs.value = 'kho đã trừ tiền'; f.requestSubmit(); await sleep(2500); await wait('.ks-wrap');
    // tệp 211 (anh Tiến chốt 29/11): hàng thừa KHÔNG còn sang "Chờ hoá đơn bổ sung" mà tự tách thành phiếu nhận chưa có phiếu xuất.
    // Bản cũ bấm "Đã có hoá đơn" ngay ở món Cà phê thừa; nay: (1) Cà phê không nằm ở Kiểm soát, đã có phiếu tách; (2) kế toán ghép phiếu kho ghi 0,5
    // (đã nhận 1) vào phiếu tách → phiếu tách thừa 0,5 → theo luật cũ "chờ hoá đơn bổ sung" → nút "Đã có hoá đơn" vẫn được thử như trước.
    if ($$('.ks-row').some((x) => x.innerText.includes('Cà phê'))) throw new Error('Cà phê thừa vẫn nằm ở Kiểm soát (trái tệp 211)');
    const SP = (await rpc('app_nh_list', { p_month: day.slice(0, 7), p_branch: 1 })); const sp = [...(SP.rows || []), ...(SP.open || [])].find((x) => x.split_from === id);
    r.push(`hàng thừa tách phiếu: ${sp ? sp.lines.map((l) => l.name + '=' + l.qty_received).join(', ') + ' · ' + sp.state : 'KHÔNG CÓ'}`);
    await rpc('app_nh_create', { p: { branch_id: 1, doc_no: 'PXT104C', ship_at: day + ' 16:00', total: 5000, merge_id: sp.id, lines: [{ code: 'A3', name: 'Cà phê thử', unit: 'Gói', qty: 0.5, price: 10000, amount: 5000 }] } });
    await go('#/hang-hoa/kiem-soat?cn=1', '.ks-wrap');
    $$('.ks-row').find((x) => x.innerText.includes('Cà phê')).querySelector('.ks-hd').click(); await wait('dialog[open] form'); await sleep(300);
    f = $$('dialog[open] form').pop(); r.push(`HĐ bổ sung tự điền tiền: ${f.amt.value}`); f.ref.value = 'BS-0001'; f.requestSubmit(); await sleep(2500); await wait('.ks-wrap');
    r.push(`sau xử lý: ${$$('.ks-h').map((h) => h.innerText.replace(/\s+/g, ' ')).join(' | ')} · tiền: ${txt('.ks-money .ks-kv')}`);
    r.push(`đã xử lý: ${$$('.ks-done').map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 70)).join(' / ')}`);
    $$('.ks-done').find((x) => x.innerText.includes('Khăn')).querySelector('.ks-undo').click(); await sleep(2500); await wait('.ks-wrap');   // tệp 330: Đường không còn ghép tay → thử Hoàn tác ở món Khăn đã huỷ
    r.push(`hoàn tác huỷ Khăn: ${$$('.ks-h').map((h) => h.innerText.replace(/\s+/g, ' ')).join(' | ')} · phải trả ${txt('.ks-money .ks-tot:last-child')}`);
    // bước 106: đã xác nhận xong thì không bỏ đối soát từng món được; mở lại bị chặn khi kế toán đã xử lý
    const ln = (await rpc('app_nh_list', { p_month: day.slice(0, 7), p_branch: 1 })).rows.find((x) => x.id === id).lines.find((l) => l.name.startsWith('Đường'));
    const e1 = await rpc('app_nh_uncheck', { p_line: ln.id }).then(() => 'được (SAI)', (e) => e.message);
    const e2 = await rpc('app_gh_recon_reopen', { p_id: id }).then(() => 'được (SAI)', (e) => e.message);
    r.push(`bỏ đối soát khi đã xong: ${e1} · mở lại: ${e2}`);
    if (new URLSearchParams(location.search).get('dung')) { await go('#/hang-hoa/kiem-soat?cn=1', '.ks-wrap'); await new Promise(() => {}); }
  } catch (e) { r.push('LỖI ' + e.stack); window.__ERR.push('Bài thử dừng giữa chừng: ' + (e.message || e)); }
  out.push({ route: 'hàng hoá 104', title: r.join(' || '), len: 0, errs: [...window.__ERR] });
};

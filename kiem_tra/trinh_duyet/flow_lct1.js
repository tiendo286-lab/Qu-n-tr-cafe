// Luật chốt tiền — đợt 1 (anh Tiến chốt 03/12/2026, máy chủ tệp 270): ca đã gửi nhưng CHƯA Hoàn thành đối soát thì tiền của ca
// chưa vào Sổ thu chi — không cộng vào tồn quỹ, không nằm trong sổ; chỉ hiện mờ ở khung "ca chờ đối soát", có nút sang trang đối soát ca.
// Hoàn thành đối soát xong thì tiền tự vào sổ. Dữ liệu thử: ca 172, 182 chưa Hoàn thành.
// Chạy role chu / qlt / ql, index.html và test/phone.html. Kết quả: out[].lct1 = { ok, fail }.
import { MONTH } from './stc_fixture.js';
import { rpc } from '../js/sb.js';
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = async (sel, n = 200) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const num = (s) => Number(String(s).replace(/[^\d]/g, '')) * (/[−-]\s*\d/.test(String(s)) ? -1 : 1);
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  const go = async (tab, sel) => { location.hash = `#/quan-ly/so-thu-chi?tab=tong&cn=1&thang=2026-10&t=${Date.now()}`; await sleep(300); await wait('.stc-tabs'); await sleep(200);   // sang tháng khác rồi về: buộc đọc lại sổ tháng 11
    location.hash = `#/quan-ly/so-thu-chi?tab=${tab}&cn=1&thang=2026-11&t=${Date.now()}`; await sleep(300); await wait(sel); await sleep(500); };
  const ton = () => { const b = $$('.stc-big'); return { tm: num(txt($('.v', b[1]))), ck: num(txt($('.v', b[2]))) }; };
  const CHO = [172, 182];
  const cua = MONTH.items.filter((x) => CHO.includes(Number(x.ca_id)) && !x.void);
  const net = (pm, id) => cua.filter((x) => x.pm === pm && (!id || Number(x.ca_id) === id)).reduce((s, x) => s + (x.book === 'thu' ? 1 : -1) * Number(x.amount), 0);
  await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1200);
  try {
    // A. chưa bật luật (mọi ca đã vào sổ) — lấy số gốc để so
    window.__CACHO = false; await go('tong', '.stc-big'); const A = ton();
    ok(!$('#stc-cho'), '1. không có ca chờ → không có khung "chờ đối soát"');
    // B. bật luật: 2 ca chưa Hoàn thành rời sổ
    window.__CACHO = true; await go('tong', '.stc-big'); const B = ton();
    const box = $('#stc-cho');
    ok(!!box && txt(box).includes('còn 2 ca chờ đối soát') && txt(box).includes('chưa tính vào tồn quỹ'), '2. tab Tổng: khung "Còn 2 ca chờ đối soát — chưa tính vào tồn quỹ"');
    ok(B.tm === A.tm - net('tm') && B.ck === A.ck - net('ck'), `3. tồn quỹ bớt đúng tiền của 2 ca chờ (TM ${A.tm} → ${B.tm}, cần ${A.tm - net('tm')}; TK ${A.ck} → ${B.ck}, cần ${A.ck - net('ck')})`);
    ok($$('.stc-choc', box).length === 2 && CHO.every((id) => !!$(`.stc-choc[data-ca="${id}"]`, box)), '4. mỗi ca chờ một dòng (172, 182)');
    const c182 = $('.stc-choc[data-ca="182"]', box);
    ok(($('a', c182)?.getAttribute('href') || '').includes('#/ca/doi-soat?id=182'), '5. nút "Đối soát ca này" dẫn sang trang đối soát của đúng ca (' + $('a', c182)?.getAttribute('href') + ')');
    ok($$('.stc-chor', c182).length === cua.filter((x) => Number(x.ca_id) === 182).length && txt(c182).includes('chờ đối soát — chưa tính'), '6. ca 182: liệt kê đủ khoản của ca, có nhãn "Chờ đối soát — chưa tính"');
    ok(!$('input, select, textarea, button', box), '7. khung chờ chỉ để xem: không có ô sửa, không có nút sửa / xoá');
    const dd = $$('.stc-dd'); ok(dd.length > 0 && num(txt($('.end', dd[0]))) === B.tm, '8. tồn cuối ngày mới nhất = tồn quỹ mới');
    if (window.innerWidth <= 400) ok(document.documentElement.scrollWidth <= window.innerWidth + 1 && box.getBoundingClientRect().right <= window.innerWidth + 1, `9. tab Tổng không tràn ngang 390px (${document.documentElement.scrollWidth}/${window.innerWidth})`);
    // C. Sổ thu / Sổ chi: khoản của ca chờ không nằm trong sổ, chỉ ở khung chờ
    for (const book of ['thu', 'chi']) {
      await go(book, '.stc-pay'); const bx = $('#stc-cho'); const so = $('#stc-book');
      const need = cua.filter((x) => x.book === book);
      ok(!!bx && $$('.stc-chor', bx).length === need.length, `10. Sổ ${book}: khung chờ chỉ có khoản ${book} của ca chờ (${$$('.stc-chor', bx || document).length}/${need.length})`);
      ok(!!so && !$$('a[href*="doi-soat?id=172"], a[href*="doi-soat?id=182"]', so).length, `11. Sổ ${book}: trong sổ không còn dòng nào dẫn về ca 172 / 182`);
      if (window.innerWidth <= 400) ok(document.documentElement.scrollWidth <= window.innerWidth + 1, `12. Sổ ${book} không tràn ngang 390px`);
    }
    // D. Hoàn thành đối soát ca 182 → tiền ca này vào sổ, còn 1 ca chờ
    await rpc('app__test_ca_done', { p_id: 182 });
    await go('tong', '.stc-big'); const C = ton();
    ok(txt($('#stc-cho')).includes('còn 1 ca chờ đối soát') && !$('.stc-choc[data-ca="182"]'), '13. Hoàn thành ca 182 → khung chờ còn 1 ca');
    ok(C.tm === B.tm + net('tm', 182) && C.ck === B.ck + net('ck', 182), `14. tiền ca 182 tự vào tồn quỹ (TM ${B.tm} → ${C.tm}, TK ${B.ck} → ${C.ck})`);
    // E. Hoàn thành nốt → hết khung chờ, tồn quỹ về đúng số gốc
    await rpc('app__test_ca_done', { p_id: 172 });
    await go('tong', '.stc-big'); const E = ton();
    ok(!$('#stc-cho') && E.tm === A.tm && E.ck === A.ck, `15. mọi ca Hoàn thành → hết khung chờ, tồn quỹ đủ như cũ (TM ${E.tm}/${A.tm}, TK ${E.ck}/${A.ck})`);
    // F. Mở lại ca 182 → tiền rời sổ lại (anh Tiến đồng ý câu 2)
    await rpc('app__test_ca_done', { p_id: 182, p_on: false });
    await go('tong', '.stc-big'); const G = ton();
    ok(!!$('.stc-choc[data-ca="182"]') && G.tm === A.tm - net('tm', 182) && G.ck === A.ck - net('ck', 182), '16. Mở lại ca 182 → tiền ca rời tồn quỹ, ca hiện lại ở khung chờ');
  } catch (e) { bad.push('LỖI CHẠY: ' + (e?.message || e)); }
  window.__CACHO = false;
  out.push({ lct1: { ok: good, fail: bad } });
};

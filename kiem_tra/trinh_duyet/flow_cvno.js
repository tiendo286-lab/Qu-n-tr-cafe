// 29/11 (anh Tiến): khối Khách nợ ở Công việc gập gọn — mỗi cơ sở một dòng (số khoản · lâu nhất · tổng), bấm mới mở từng khoản.
// role=chu (Việc của tôi + Tất cả công việc), role=ql (Việc của tôi); máy tính + test/phone.html. Dữ liệu giả: pc_gia.js (LHP 3 khoản 250.000đ, ĐK 1 khoản 200.000đ).
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 300) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const go = async (h, sel) => { location.hash = '#/__tam'; await sleep(300); location.hash = h; await wait(sel, 600); await sleep(900); };
  const fit = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth;
  const role = new URLSearchParams(location.search).get('role');
  const r = []; let bad = 0; const ok = (c, m) => { r.push((c ? 'ĐẠT ' : 'LỖI ') + m); if (!c) bad += 1; };
  const check = async (ten, link) => {
    const gs = $$('details.pc-debtg');
    ok(gs.length === 2 && !$('.pc-debt'), `${ten}: khách nợ gập thành 2 dòng theo cơ sở, không còn mỗi khoản một thẻ (thấy ${gs.length} dòng)`);
    if (gs.length !== 2) return;
    const s0 = txt($('summary', gs[0])), s1 = txt($('summary', gs[1]));
    ok(/LHP/i.test(s0) && /3 khoản/i.test(s0) && s0.includes('250.000') && /lâu nhất 4 ngày/i.test(s0), `${ten}: dòng LHP ghi 3 khoản · lâu nhất 4 ngày · 250.000đ ("${s0}")`);
    ok(/ĐK/i.test(s1) && /1 khoản/i.test(s1) && s1.includes('200.000'), `${ten}: dòng ĐK ghi 1 khoản · 200.000đ ("${s1}")`);
    ok(gs.every((g) => !g.open) && $$('.pc-debt1').length === 4 && $$('.pc-debt1').every((x) => !x.checkVisibility()), `${ten}: đang gập — chưa hiện từng khoản`);
    ok(!!$('a[href*="so-thu-chi?cn=1&tab=tong&xem=no"]', gs[0]) === link,   // 04/12: Công nợ nay là khung Ai còn nợ ở tab Tổng của Sổ thu chi
       `${ten}: ${link ? 'có' : 'không có'} nút Mở Công nợ trên dòng cơ sở`);
    ok(fit(), `${ten}: gập — không tràn ngang`);
    $('summary .grow', gs[0]).click(); await sleep(300);
    const rows = $$('.pc-debt1', gs[0]);
    ok(gs[0].open && rows.length === 3 && rows.every((x) => x.checkVisibility()) && /khách minh/i.test(txt(rows[0])) && txt(rows[0]).includes('120.000') && /hẹn mai trả/i.test(txt(rows[1])),
      `${ten}: bấm dòng LHP → mở 3 khoản, có tên, số tiền, ghi chú`);
    ok(!gs[1].open, `${ten}: dòng ĐK vẫn gập`);
    ok(fit(), `${ten}: mở — không tràn ngang`);
  };
  try {
    await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(2000);
    await go('#/viec', '#pc-body');
    ok(/4 khoản/i.test(txt($$('.pc-cat').find((c) => /khách nợ/i.test(txt(c))))), 'Việc của tôi: tiêu đề khối ghi 4 khoản');
    ok(/khách nợ cần đôn đốc 4/i.test(txt($('.pc-stats'))), 'Việc của tôi: ô Khách nợ cần đôn đốc = 4');
    await check('Việc của tôi', true);
    if (role === 'chu') {
      await go('#/quan-ly/giao-viec', '#pc-body');
      if (!$('details.pc-debtg')) { const b = $$('button, a').find((x) => /đang mở|tất cả công việc/i.test(txt(x))); b?.click(); await sleep(900); }
      await check('Tất cả công việc', false);
    }
  } catch (e) { r.push('LỖI ngoại lệ: ' + e.message); bad += 1; }
  out.push({ route: `khách nợ gập (Công việc) [${role}]`, title: `ĐẠT ${r.filter((x) => x.startsWith('ĐẠT')).length} · LỖI ${bad} || ` + r.join(' || '), len: 0, errs: [...r.filter((x) => x.startsWith('LỖI')), ...(window.__ERR || [])] });
};

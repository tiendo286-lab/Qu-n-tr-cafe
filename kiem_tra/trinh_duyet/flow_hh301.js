// Tệp 301 (09/12/2026): quản lý được giao việc hàng ở cơ sở nào thì thấy nút đối soát hàng ở cơ sở đó.
// Web hỏi thẳng máy chủ danh sách cơ sở KHÔNG được làm hàng hoá (app_hh_cs_khac), không suy từ lịch Chốt ca (app_ca_lich) như trước.
// Chạy role=ql | chu | qlt (index.html và --phone). Máy chủ giả nh_gia.js: window.__HH_CS_KHAC = [id cơ sở].
export default async ({ sleep, out }) => {
  const $ = (s) => document.querySelector(s);
  const wait = async (sel, n = 200) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const role = new URLSearchParams(location.search).get('role') || 'chu';
  const good = [], bad = []; const ok = (c, m) => (c ? good : bad).push(m);
  await wait('#root .page-head, #root h1, #root .appbar', 600); await sleep(1500);
  const LOG = (n) => (window.__LOG || []).filter((x) => x[0] === 'rpc' && x[1] === n);
  let lan = 0; const moi = async () => (await import(`../js/hh_cs.js?thu301=${++lan}`)).csKhac();   // mỗi lần một bản mới (bỏ nhớ 2 phút)
  try {
    window.__HH_CS_KHAC = [2, 29];
    const n0 = LOG('app_hh_cs_khac').length, c0 = LOG('app_ca_lich').length;
    const k = await moi();
    if (role === 'ql') {
      ok(k.size === 2 && k.has(2) && k.has(29) && !k.has(3), `ql: đúng danh sách cơ sở không được làm hàng (${[...k]})`);
      ok(LOG('app_hh_cs_khac').length === n0 + 1 && LOG('app_ca_lich').length === c0, 'ql: hỏi app_hh_cs_khac một lần, không đọc lịch Chốt ca');
      window.__HH_CS_KHAC = []; ok((await moi()).size === 0, 'ql: được giao mọi cơ sở → không ẩn gì');
      window.__RPC_HOOK = (n) => { if (n === 'app_hh_cs_khac') throw new Error('mất mạng'); };
      ok((await moi()).size === 0, 'ql: máy chủ lỗi → coi như được (hiện nút, máy chủ vẫn chặn)'); window.__RPC_HOOK = null;
      const m = await import(`../js/hh_cs.js?thu301=${++lan}`); window.__HH_CS_KHAC = [3]; await m.csKhac(); const n1 = LOG('app_hh_cs_khac').length; await m.csKhac();
      ok(LOG('app_hh_cs_khac').length === n1, 'ql: gọi lại trong 2 phút không hỏi lại máy chủ');
    } else {
      ok(k.size === 0 && LOG('app_hh_cs_khac').length === n0, `${role}: không hỏi, không ẩn gì`);
    }
    location.hash = '#/__tam'; await sleep(200); location.hash = '#/hang-hoa'; await wait('#ivt-page .ivt-tong', 100); await sleep(1500);   // 18/12: trang Hàng hoá = theo phiếu IVT
    ok(!!$('#ivt-page .ivt-tong') && !$('#ivt-loi') && !document.querySelector('#root .alert.error:not([hidden])'), `${role}: trang Hàng hoá mở bình thường`);
    if (window.innerWidth <= 400) ok(document.documentElement.scrollWidth <= window.innerWidth + 1, `${role}: không tràn ngang`);
  } catch (e) { bad.push('LỖI CHẠY: ' + (e?.message || e)); }
  window.__RPC_HOOK = null; window.__HH_CS_KHAC = null;
  out.push({ hh301: { ok: good, fail: bad } });
};

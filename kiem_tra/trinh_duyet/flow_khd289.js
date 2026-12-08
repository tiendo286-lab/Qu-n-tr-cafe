// Tệp 288 + 289 (anh Tiến 08/12/2026): Chủ bật / tắt quản lý được tạo phiếu giao không hoá đơn cho mọi cơ sở — khung ở Danh sách hàng hoá. Dữ liệu giả.
//  role=chu: khung "Quản lý tạo phiếu giao cho mọi cơ sở" có đủ quản lý, bật → lưu + nhãn "Mọi cơ sở", tải lại vẫn bật, tắt → bỏ; không tràn ngang.
//  role=qlt / kt: không có khung.
//  role=ql: không có khung, gọi thẳng bật bị chặn; chưa bật → tạo phiếu cho cơ sở khác bị chặn, cơ sở mình được; bật → cơ sở khác được (tạo + huỷ).
export default async ({ sleep, out }) => {
  const $ = (s, r = document) => r.querySelector(s); const all = (s, r = document) => [...r.querySelectorAll(s)];
  const txt = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const wait = async (sel, n = 100) => { for (let i = 0; i < n && !$(sel); i++) await sleep(100); return !!$(sel); };
  const fails = [], seen = []; const check = (ok, l) => { (ok ? seen : fails).push(l); };
  const go = async (h, sel) => { location.hash = '#/doi-mat-khau'; await sleep(300); location.hash = h; await wait(sel, 120); await sleep(900); };
  const ngang = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
  try {
    await wait('#root .appbar, #root .page-head', 600); await sleep(2500); $('#rm-close')?.click();
    const { rpc } = await import('../js/sb.js');
    const { DATA: T } = await import('../test/data.js');
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const me = await rpc('app_me'); const role = me.role;
    const P0 = { ...me.perms }; const r0 = me.role;
    const asChu = async (f) => { Object.assign(me.perms, { ke_toan: true, doi_soat: true }); me.role = 'chu'; try { return await f(); } finally { me.role = r0; for (const k of Object.keys(me.perms)) if (!(k in P0)) delete me.perms[k]; Object.assign(me.perms, P0); } };
    T.employee_branches = T.employee_branches || [];
    if (me.employee_id && !T.employee_branches.some((e) => e.employee_id === me.employee_id && e.branch_id === 1)) T.employee_branches.push({ employee_id: me.employee_id, branch_id: 1 });
    await asChu(() => rpc('app_nh_create', { p: { branch_id: 2, doc_no: 'K289W0', ship_at: day + ' 06:00', total: 60000, lines: [{ code: 'S1', name: 'NƯỚC CỐT SẢ', unit: 'Chai', qty: 2, price: 30000, amount: 60000 }] } }));
    const PG = '#/hang-hoa/phieu-giao?ds=1';

    if (role === 'chu') {
      await go(PG, '#pg-list');
      check(!!$('#pg-khd') && /Quản lý tạo phiếu giao cho mọi cơ sở/.test(txt($('#pg-khd'))), 'Chủ: có khung Quản lý tạo phiếu giao cho mọi cơ sở');
      check(all('.pg-khd-r').length === 3 && /quản lý ĐK, HS/.test(txt($('#pg-khd'))) && /chưa giao cơ sở/.test(txt($('#pg-khd'))), 'Chủ: đủ 3 quản lý, ghi cơ sở đang quản lý');
      const c = $('.pg-khd-c[data-acc="903"]');
      check(c && !c.checked && /Cơ sở mình/.test(c.closest('.pg-khd-r').querySelector('.pg-khd-st').textContent), 'Chủ: ban đầu chưa bật, nhãn Cơ sở mình');
      c.click(); for (let i = 0; i < 30 && !(T.hh_khd_ids || []).includes(903); i++) await sleep(100); await sleep(300);
      check((T.hh_khd_ids || []).includes(903) && c.checked && /Mọi cơ sở/.test(c.closest('.pg-khd-r').querySelector('.pg-khd-st').textContent), 'Chủ: bấm bật → lưu, nhãn đổi Mọi cơ sở');
      await go(PG, '#pg-khd');
      check($('.pg-khd-c[data-acc="903"]')?.checked && !$('.pg-khd-c[data-acc="902"]')?.checked, 'Chủ: tải lại trang vẫn bật đúng người');
      check(ngang(), 'Chủ: không tràn ngang');
      $('.pg-khd-c[data-acc="903"]').click(); for (let i = 0; i < 30 && (T.hh_khd_ids || []).includes(903); i++) await sleep(100); await sleep(300);
      check(!(T.hh_khd_ids || []).includes(903) && /Cơ sở mình/.test($('.pg-khd-c[data-acc="903"]').closest('.pg-khd-r').querySelector('.pg-khd-st').textContent), 'Chủ: bấm tắt → bỏ, nhãn Cơ sở mình');
    } else {
      await go(PG, '#pg-list');
      check(!$('#pg-khd'), `${role}: không có khung bật / tắt`);
      check(ngang(), `${role}: không tràn ngang`);
    }
    if (role === 'ql') {
      let c1 = false; try { await rpc('app_hh_khd_people_set', { p_account: me.account_id, p_on: true }); } catch (e) { c1 = /Chỉ Chủ/.test(e.message); }
      check(c1 && !(T.hh_khd_ids || []).includes(me.account_id), 'Quản lý: tự bật cho mình bị chặn');
      const tao = (br) => rpc('app_hh_khd_save', { p_id: null, p: { branch_id: br, work_date: day, note: 'thu 289', lines: [{ key: 'S1', qty: 1 }] } });
      let c2 = false; try { await tao(2); } catch (e) { c2 = /cơ sở khác/.test(e.message); }
      check(c2, 'Quản lý chưa bật: tạo phiếu cho cơ sở khác bị chặn');
      let ok1 = false; try { ok1 = !!(await tao(1)); } catch (e) { ok1 = false; }
      check(ok1, 'Quản lý chưa bật: tạo phiếu cho cơ sở mình được');
      T.hh_khd_ids = [...(T.hh_khd_ids || []), me.account_id];
      let id2 = null; try { id2 = await tao(2); } catch (e) { id2 = null; }
      check(!!id2, 'Quản lý được bật: tạo phiếu cho cơ sở khác được');
      let h = false; try { await rpc('app_hh_khd_cancel', { p_id: Number(id2), p_reason: 'thu' }); h = true; } catch (e) { h = false; }
      check(h, 'Quản lý được bật: huỷ phiếu cơ sở khác được');
      T.hh_khd_ids = T.hh_khd_ids.filter((x) => x !== me.account_id);
    }
  } catch (e) { fails.push('LỖI ' + (e && e.stack || e)); }
  out.push({ route: 'khd289', title: seen.join(' · '), errs: fails });
};

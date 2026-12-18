// Giả lập chốt lương theo ngày (tệp A — phần việc 2 của kế hoạch 19/12/2026): app_bln_thang / app_bln_ngay_doc / app_bln_ngay_chot / app_bln_ngay_mo /
// app_bln_ngay_so_bu — cùng thứ tự kiểm và câu báo như máy chủ; khoá theo ngày cho app_bc_hrm_xong (đoạn 8 chữ số đầu tiên của khoá là ngày).
// Bài thử đặt window.__BLN (giữ trạng thái giữa các lần gọi):
//   { hom_nay?: 'YYYY-MM-DD',
//     ngay: { 'YYYY-MM-DD': { chua_duyet, file_moi, chot: { luc, boi, nguon }, trang, do_n, may: { tong, cho, xong, loi }, mo, kiem_yc, kiem_luc, dong_ls } },
//     so: { d: [số lúc chốt] }, ls: { d: [dòng lịch sử] }, may: { d: [dòng sổ máy sửa HRM của ngày] } }
// Mặc định một ngày: chưa chốt, duyệt xong, file HRM đủ mới. Tháng đã Chốt tháng: window.__LUONG[tháng] = { qua_han: true } (như cv_gia).
export function makeBln(T, me, CA) {
  const now = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
  const S = () => { const s = (window.__BLN ||= {}); s.ngay ||= {}; s.so ||= {}; s.ls ||= {}; s.may ||= {}; return s; };
  const homNay = () => S().hom_nay || now().slice(0, 10);
  const xem = () => ['chu', 'ql_tong'].includes(me.role);
  const dm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;
  const ngayOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));
  const thangMo = (d) => { const k = window.__LUONG?.[String(d).slice(0, 7)]; return !(k?.qua_han && !k.mo); };
  const cacNgay = (m) => { const [y, t] = m.split('-').map(Number), n = new Date(Date.UTC(y, t, 0)).getUTCDate(); return Array.from({ length: n }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`); };
  let lsId = 0, soId = 0;
  const ls = (d, loai, ghi, dong = null) => (S().ls[d] ||= []).push({ id: ++lsId, luc: now(), loai, boi_ten: me.name, dong, ghi, so: null });
  const muc = (d) => { const o = S().ngay[d] || {}, may = S().may[d] || [], dem = (f) => may.filter(f).length;
    return JSON.parse(JSON.stringify({ d, buoi: o.buoi ?? 0, chua_duyet: o.chua_duyet ?? 0, chot: o.chot || null, mo: o.mo || null, trang: o.chot ? o.trang ?? null : null, do_n: o.do_n ?? 0,
      may: o.may || { tong: dem((s) => s.trang !== 'huy'), cho: dem((s) => ['cho', 'cho_xoa'].includes(s.trang)), xong: dem((s) => ['da_lam', 'da_thay', 'da_hoan'].includes(s.trang)), loi: dem((s) => ['loi', 'loi_xoa'].includes(s.trang)) },
      kiem_yc: o.kiem_yc || null, kiem_luc: o.kiem_luc || null, so_n: (S().so[d] || []).length, dong_ls: o.dong_ls || [], file_moi: o.file_moi ?? true })); };
  const KHOA_NGAY = /^(bln|blt|blv|blc|blh|bld|bla|blg|blp|blk|blb):/;
  const daChot = (d) => !!S().ngay[d]?.chot;
  const chan = (d) => { if (daChot(d)) throw new Error(`Ngày ${dm(d)} đã chốt lương. Chủ bấm Mở lại ngày ở Chốt tháng › Đối soát lương HRM rồi mới sửa được.`); };
  // việc mới của Chốt ngày — các phép kiểm chính của app__bln_so_them (giữ như app_hrm_so_dong_y): khoá, loại, nguồn, ngày, tiền, mã
  const KV = /^((x2|tru|lich|go):\d+|gio:\d+:\d+|gq:\d+:\d{8}:[^:]+|tc:\d+:\d{8}:\d+)$/;
  const kiemViec = (x, d) => { const k = String(x?.k || '');
    if (!KV.test(k) || !['cong', 'tru', 'lich', 'gio'].includes(x.loai) || !['x2', 'tru', 'phat', 'quen', 'go', 'gq', 'tc'].includes(x.nguon)) throw new Error(`Việc không hợp lệ (${k || '?'}).`);
    if (x.d !== d) throw new Error(`Việc ${k} có ngày ${x.d || '?'} không phải ngày ${dm(d)}.`);
    if (!(Number(x.tien) > 0)) throw new Error(`Việc ${k} chưa có số tiền.`);
    if (x.nguon === 'tc' && !(Number(x.tien) <= 50000)) throw new Error(`Việc không hợp lệ (${k}).`);
    if (!String(x.ma ?? '').trim()) throw new Error(`Việc ${k} thiếu mã nhân viên HRM.`); };
  const F = {
    app_bln_thang({ p_month }) {
      if (!xem()) throw new Error('Chỉ Chủ / Quản lý tổng xem đối soát lương HRM.');
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p_month || '')) throw new Error('Tháng không hợp lệ (dạng 2026-11).');
      return { la_chu: me.role === 'chu', hom_nay: homNay(), nk_thang: {}, thang_chot: !thangMo(`${p_month}-01`), ngay: cacNgay(p_month).map(muc) };
    },
    app_bln_ngay_doc({ p_ngay }) {
      if (!xem()) throw new Error('Chỉ Chủ / Quản lý tổng xem đối soát lương HRM.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p_ngay || '')) throw new Error('Ngày không hợp lệ.');
      const c = (x) => JSON.parse(JSON.stringify(x || []));
      return { d: p_ngay, so: c(S().so[p_ngay]), ls: c(S().ls[p_ngay]), may: c((S().may[p_ngay] || []).filter((s) => s.nguon !== 'kh')) };
    },
    app_bln_ngay_chot({ p_ngay, p_so, p_chon, p_moi, p_xoa, p_bo }) {
      if (!xem()) throw new Error('Chỉ Chủ / Quản lý tổng chốt ngày.');
      if (!ngayOk(p_ngay)) throw new Error('Ngày không hợp lệ.');
      if (p_ngay >= homNay()) throw new Error('Ngày chưa qua.');
      if (!thangMo(p_ngay)) throw new Error(`Tháng ${p_ngay.slice(5, 7)}/${p_ngay.slice(0, 4)} đã Chốt tháng.`);
      const o = (S().ngay[p_ngay] ||= {});
      if (o.chot) throw new Error(`Ngày ${dm(p_ngay)} đã chốt — tải lại trang.`);
      if ((o.chua_duyet ?? 0) > 0) throw new Error(`Còn ${o.chua_duyet} buổi chưa duyệt xong.`);
      if (o.file_moi === false) throw new Error(`Chờ file HRM được Tính lại lương sau ngày ${dm(p_ngay)}.`);
      if (!Array.isArray(p_so ?? [])) throw new Error('Số lúc chốt không hợp lệ — tải lại trang.');
      const cho = (p_so || []).filter((z) => z && z.cho === true).length;
      if (cho > 0) throw new Error(`Còn ${cho} chỗ chưa chọn cách xử lý.`);
      const moi = Array.isArray(p_moi) ? p_moi : [], xo = (p_xoa || []).map(Number), may = (S().may[p_ngay] ||= []);
      if (moi.length + xo.length > 60) throw new Error(`Quá 60 việc một lần (${moi.length + xo.length} việc) — anh xem lại ngày này, làm bớt bằng tay.`);
      moi.forEach((x) => kiemViec(x, p_ngay));
      for (const id of xo) { const s = may.find((z) => Number(z.id) === id); if (!s) throw new Error(`Việc #${id} không thuộc ngày ${dm(p_ngay)}.`); s.trang = s.trang === 'cho' ? 'huy' : 'cho_xoa'; }
      for (const x of moi) may.push({ id: 960000 + (++soId), k: x.k, loai: x.loai, nguon: x.nguon, e: x.e ?? null, ma: x.ma, ten: x.ten || '', ngay: p_ngay, ca: x.ca || '', cs: x.cs || '', tien: Number(x.tien), gc: x.gc || '', gio: x.gio || null, truoc: x.truoc || null, trang: 'cho', tao_luc: now() });
      const lai = !!o.da_chot;
      Object.assign(o, { chot: { luc: now(), boi: me.name, nguon: 'nut' }, da_chot: true, trang: may.some((s) => ['cho', 'cho_xoa'].includes(s.trang)) ? 'dang_sua' : 'khop', do_n: 0, kiem_yc: null });
      S().so[p_ngay] = JSON.parse(JSON.stringify((p_so || []).map(({ cho: _c, ...z }) => z)));
      const nC = Array.isArray(p_chon) ? p_chon.length : 0, nB = Array.isArray(p_bo) ? p_bo.length : 0;
      ls(p_ngay, lai ? 'chot_lai' : 'chot', `${nC} chỗ đã chọn · ${moi.length} việc máy · ${nB} việc bỏ tích`);
      for (const x of Array.isArray(p_chon) ? p_chon : []) ls(p_ngay, 'chon', String(x.chu || x.cach || ''), x.dong || null);
      for (const x of Array.isArray(p_bo) ? p_bo : []) ls(p_ngay, 'bo_tich', `${x.chu || x.k || ''} — anh bỏ tích, máy không làm`, x.dong || null);
      return muc(p_ngay);
    },
    app_bln_ngay_mo({ p_ngay, p_ly_do }) {
      if (me.role !== 'chu') throw new Error('Chỉ Chủ mở lại ngày đã chốt.');
      if (!ngayOk(p_ngay)) throw new Error('Ngày không hợp lệ.');
      const why = String(p_ly_do ?? '').trim();
      if (!why) throw new Error('Ghi lý do mở lại.');
      if (why.length > 500) throw new Error('Lý do quá dài (tối đa 500 chữ).');
      if (!thangMo(p_ngay)) throw new Error(`Tháng ${p_ngay.slice(5, 7)}/${p_ngay.slice(0, 4)} đã Chốt tháng — mở lại tháng trước rồi mới mở được ngày.`);
      const o = S().ngay[p_ngay];
      if (!o?.chot) throw new Error(`Ngày ${dm(p_ngay)} chưa chốt — tải lại trang.`);
      Object.assign(o, { chot: null, trang: null, mo: { luc: now(), boi: me.name, ly_do: why } });
      ls(p_ngay, 'mo', `${me.name} mở lại: ${why}`);
      return muc(p_ngay);
    },
    app_bln_ngay_so_bu({ p_ngay, p_so }) {
      if (me.role !== 'chu') throw new Error('Chỉ Chủ ghi bù số lúc chốt.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p_ngay || '')) throw new Error('Ngày không hợp lệ.');
      if (!daChot(p_ngay)) throw new Error(`Ngày ${dm(p_ngay)} chưa chốt — tải lại trang.`);
      if ((S().so[p_ngay] || []).length) return muc(p_ngay);
      S().so[p_ngay] = JSON.parse(JSON.stringify((p_so || []).map(({ cho: _c, ...z }) => z)));
      ls(p_ngay, 'so_bu', 'Số lúc chốt lấy lúc lên bản mới');
      return muc(p_ngay);
    },
  };
  // khoá theo ngày (như máy chủ): dấu chọn có ngày (đoạn 8 chữ số đầu tiên) ở ngày đã chốt → báo "đã chốt lương"
  const xong0 = CA.app_bc_hrm_xong;
  if (xong0) F.app_bc_hrm_xong = function (a) {
    const k = String(a?.p_k || ''), m = KHOA_NGAY.test(k) ? /:(\d{8})(:|$)/.exec(k) : null;
    if (m) chan(`${m[1].slice(0, 4)}-${m[1].slice(4, 6)}-${m[1].slice(6)}`);
    return xong0.call(this, a);
  };
  return F;
}

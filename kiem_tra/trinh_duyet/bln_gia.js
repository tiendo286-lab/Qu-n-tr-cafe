// Giả lập chốt lương theo ngày (tệp A — phần việc 2 của kế hoạch 19/12/2026): app_bln_thang / app_bln_ngay_doc / app_bln_ngay_chot / app_bln_ngay_mo
// — cùng thứ tự kiểm và câu báo như máy chủ; khoá theo ngày cho app_bc_hrm_xong (đoạn 8 chữ số đầu tiên của khoá là ngày).
// Tệp B (phần việc 8): app_bln_viec (Cho máy sửa lại / Thử lại) · app_bln_kiem_yc (Kiểm tra) · app_bln_dong_tu_sua (Anh tự sửa trên HRM) · app_bln_kiem_ghi (ghi kết quả so).
// Tệp C (phần việc 10 – 12): app_bln_khoan_day (tích / bỏ tích "Đẩy lên HRM" của một khoản = dấu dkt:<id> + việc sổ kh:<id>) · app_bc_hrm_khoan_save / _del có luật tệp C
//   (khoản đã lên HRM không sửa; việc chờ / lỗi huỷ + bỏ dấu) · app_hrm_so_thang trả cả việc của sổ theo ngày (window.__BLN.may) như máy chủ (một bảng hrm_sua_so).
// Bài thử đặt window.__BLN (giữ trạng thái giữa các lần gọi):
//   { hom_nay?: 'YYYY-MM-DD',
//     ngay: { 'YYYY-MM-DD': { chua_duyet, file_moi, chot: { luc, boi, nguon }, trang, do_n, may: { tong, cho, xong, loi }, mo, kiem_yc, kiem_luc, dong_ls } },
//     so: { d: [số lúc chốt] }, ls: { d: [dòng lịch sử] }, may: { d: [dòng sổ máy sửa HRM của ngày] } }
// Mặc định một ngày: chưa chốt, duyệt xong, file HRM đủ mới. Tháng đã Chốt tháng: window.__LUONG[tháng] = { qua_han: true } (như cv_gia).
export function makeBln(T, me, CA) {
  const now = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
  const S = () => { const s = (window.__BLN ||= {}); s.ngay ||= {}; s.so ||= {}; s.ls ||= {}; s.may ||= {}; s.khoa ||= {}; return s; };   // khoa: tệp 363 — { ngày: [{ dong, ks, luc, boi_ten }] }
  const homNay = () => S().hom_nay || now().slice(0, 10);
  const xem = () => ['chu', 'ql_tong'].includes(me.role);
  const dm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;
  const ngayOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));
  const thangMo = (d) => { const k = window.__LUONG?.[String(d).slice(0, 7)]; return !(k?.qua_han && !k.mo); };
  const cacNgay = (m) => { const [y, t] = m.split('-').map(Number), n = new Date(Date.UTC(y, t, 0)).getUTCDate(); return Array.from({ length: n }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`); };
  let lsId = 0, soId = 0;
  // số dòng lịch sử luôn lớn hơn mọi dòng bài thử tự thêm (máy chủ: bigserial tăng dần)
  const ls = (d, loai, ghi, dong = null, so = null) => { const L = (S().ls[d] ||= []); lsId = Math.max(lsId, ...L.map((l) => Number(l.id) || 0)) + 1;
    L.push({ id: lsId, luc: now(), loai, boi_ten: me.name, dong, ghi, so }); };
  const muc = (d) => { const o = S().ngay[d] || {}, may = (S().may[d] || []).filter((s) => s.nguon !== 'kh'), dem = (f) => may.filter(f).length;
    const dl = [...new Set([...(o.dong_ls || []), ...(S().ls[d] || []).filter((l) => ['doi', 'khop_lai', 'so'].includes(l.loai) && l.dong).map((l) => l.dong)])];
    return JSON.parse(JSON.stringify({ d, buoi: o.buoi ?? 0, chua_duyet: o.chua_duyet ?? 0, chot: o.chot || null, mo: o.mo || null, trang: o.chot ? o.trang ?? null : null, do_n: o.do_n ?? 0,
      may: o.may || { tong: dem((s) => !['huy', 'lam_lai'].includes(s.trang)), cho: dem((s) => ['cho', 'cho_xoa'].includes(s.trang)), xong: dem((s) => ['da_lam', 'da_thay', 'da_hoan'].includes(s.trang)), loi: dem((s) => ['loi', 'loi_xoa'].includes(s.trang)) },
      kiem_yc: o.kiem_yc || null, kiem_luc: o.kiem_luc || null, so_n: (S().so[d] || []).length, dong_ls: dl, file_moi: o.file_moi ?? true })); };
  const KHOA_NGAY = /^(bln|blt|blv|blc|blh|bld|bla|blg|blp|blk|blb|blq):/;   // blq: Máy bù cả ca (tệp 339)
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
  // ghi việc vào sổ của ngày (như app__bln_so_them): huỷ / chờ xoá trước · làm lại việc lỗi (Thử lại) · việc mới kèm khoá dòng, bỏ qua nếu cùng khoá còn đang chạy
  const them = (d, moi, xoa, lai) => { const xo = (xoa || []).map(Number), may = (S().may[d] ||= []);
    if (moi.length + xo.length > 60) throw new Error(`Quá 60 việc một lần (${moi.length + xo.length} việc) — anh xem lại ngày này, làm bớt bằng tay.`);
    moi.forEach((x) => kiemViec(x, d));
    for (const id of xo) { const s = may.find((z) => Number(z.id) === id); if (!s) throw new Error(`Việc #${id} không thuộc ngày ${dm(d)}.`); s.trang = s.trang === 'cho' ? 'huy' : 'cho_xoa'; }
    for (const id of (lai || []).map(Number)) { const s = may.find((z) => Number(z.id) === id);
      if (s?.trang === 'loi') Object.assign(s, { trang: 'cho', loi: null }); else if (s?.trang === 'loi_xoa') Object.assign(s, { trang: 'cho_xoa', loi: null }); }
    let n = 0;
    for (const x of moi) { if (may.some((z) => z.k === x.k && ['cho', 'da_lam', 'da_thay', 'loi'].includes(z.trang))) continue;
      may.push({ id: 960000 + (++soId), k: x.k, loai: x.loai, nguon: x.nguon, e: x.e ?? null, ma: x.ma, ten: x.ten || '', ngay: d, ca: x.ca || '', cs: x.cs || '', tien: Number(x.tien), gc: x.gc || '',
        gio: x.gio || null, truoc: x.truoc || null, dong: x.dong || null, trang: 'cho', tao_luc: now() }); n++; }
    return n; };
  const F = {
    app_bln_thang({ p_month }) {
      if (!xem()) throw new Error('Chỉ Chủ / Quản lý tổng xem đối soát lương HRM.');
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p_month || '')) throw new Error('Tháng không hợp lệ (dạng 2026-11).');
      // nk_thang: nhật ký máy theo tháng (tệp 312 / 370 — tinh, lay, tinh_khop, file_at); bài thử đặt window.__BLN.nk = { 'YYYY-MM': { … } } (rà soát lần 10 + 11)
      return { la_chu: me.role === 'chu', hom_nay: homNay(), nk_thang: JSON.parse(JSON.stringify(S().nk || {})), thang_chot: !thangMo(`${p_month}-01`), ngay: cacNgay(p_month).map(muc) };
    },
    // tệp 341 (23/12/2026): người mới — 2 ngày đi làm đầu tiên (chỉ đọc); bài thử đặt window.__BLN.moi = { id người: [ngày 1, ngày 2] }
    app_bln_nguoi_moi({ p_month }) {
      if (!xem()) throw new Error('Chỉ Chủ / Quản lý tổng xem bảng lương theo ngày.');
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p_month || '')) throw new Error('Tháng không hợp lệ (dạng 2026-11).');
      return JSON.parse(JSON.stringify(S().moi || {}));
    },
    app_bln_ngay_doc({ p_ngay }) {
      if (!xem()) throw new Error('Chỉ Chủ / Quản lý tổng xem đối soát lương HRM.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p_ngay || '')) throw new Error('Ngày không hợp lệ.');
      const c = (x) => JSON.parse(JSON.stringify(x || []));
      return { d: p_ngay, so: c(S().so[p_ngay]), ls: c(S().ls[p_ngay]), may: c((S().may[p_ngay] || []).filter((s) => s.nguon !== 'kh')), khoa: c(S().khoa[p_ngay]), may_hoi: S().may_hoi || null };   // may_hoi: tệp 364 — lần cuối máy hỏi việc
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
      { const nh = CA?.__nhhChua?.(p_ngay) || [];   // 30/12: ca nghỉ hẳn chưa chọn tiền (nhh_gia) — Chủ chọn ở khung Nghỉ hẳn của ngày trước khi chốt
        if (nh.length) throw new Error(`Còn ca nghỉ hẳn chưa chọn tiền: ${nh.map((x) => `${x.code} ${x.branch} ${x.ca}`).join(', ')} — Chủ chọn Phạt 200.000đ / Trừ cả ca / Không trừ rồi mới chốt ngày.`); }
      if (!Array.isArray(p_so ?? [])) throw new Error('Số lúc chốt không hợp lệ — tải lại trang.');
      const cho = (p_so || []).filter((z) => z && z.cho === true).length;
      if (cho > 0) throw new Error(`Còn ${cho} chỗ chưa chọn cách xử lý.`);
      const moi = Array.isArray(p_moi) ? p_moi : [], may = (S().may[p_ngay] ||= []);
      them(p_ngay, moi, p_xoa, null);
      const lai = !!o.da_chot;
      Object.assign(o, { chot: { luc: now(), boi: me.name, nguon: 'nut' }, da_chot: true, trang: may.some((s) => ['cho', 'cho_xoa'].includes(s.trang)) ? 'dang_sua' : 'khop', do_n: 0, kiem_yc: null });
      S().so[p_ngay] = JSON.parse(JSON.stringify((p_so || []).map(({ cho: _c, ...z }) => z)));
      delete S().khoa[p_ngay];   // tệp 363: ngày đã chốt thì bỏ khoá riêng từng dòng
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
    // tệp B: Cho máy sửa lại theo số đã chốt / Thử lại việc lỗi — chỉ Chủ, ngày đang chốt, tháng chưa Chốt tháng; việc cùng khoá đã thấy trên HRM → lam_lai
    app_bln_viec({ p_ngay, p_moi, p_xoa, p_lai }) {
      if (me.role !== 'chu') throw new Error('Chỉ Chủ cho máy sửa lại ngày đã chốt.');
      if (!ngayOk(p_ngay)) throw new Error('Ngày không hợp lệ.');
      if (!thangMo(p_ngay)) throw new Error(`Tháng ${p_ngay.slice(5, 7)}/${p_ngay.slice(0, 4)} đã Chốt tháng.`);
      if (p_moi != null && !Array.isArray(p_moi)) throw new Error('Danh sách việc không hợp lệ.');
      const o = S().ngay[p_ngay];
      if (!o?.chot) throw new Error(`Ngày ${dm(p_ngay)} chưa chốt — tải lại trang.`);
      const moi = p_moi || [], may = (S().may[p_ngay] ||= []), ks = new Set(moi.map((x) => x?.k));
      let nl = 0;
      for (const z of may) if (z.trang === 'da_thay' && z.nguon !== 'kh' && ks.has(z.k)) { Object.assign(z, { trang: 'lam_lai', loi: 'HRM đổi sau chốt — máy làm lại' }); nl += 1; }
      const nv = them(p_ngay, moi, p_xoa, p_lai);
      ls(p_ngay, 'sua_lai', `${me.name} cho máy sửa lại: ${nv} việc mới${nl ? ` (làm lại ${nl} việc)` : ''}${(p_lai || []).length ? ` · thử lại ${p_lai.length} việc lỗi` : ''}${(p_xoa || []).length ? ` · huỷ / hoàn lại ${p_xoa.length} việc` : ''}`);
      if (may.some((z) => z.nguon !== 'kh' && ['cho', 'cho_xoa'].includes(z.trang))) o.trang = 'dang_sua';
      return muc(p_ngay);
    },
    // tệp 363 (anh Tiến chốt 28/12/2026): "Sửa các dòng đã chọn" — chỉ Chủ, ngày đã qua CHƯA chốt, duyệt xong, file HRM mới; việc vào sổ đánh dấu som, khoá dòng
    app_bln_sua_som({ p_ngay, p_moi, p_khoa, p_lai }) {
      if (me.role !== 'chu') throw new Error('Chỉ Chủ cho máy sửa HRM trước khi chốt ngày.');
      if (!ngayOk(p_ngay)) throw new Error('Ngày không hợp lệ.');
      if (p_ngay >= homNay()) throw new Error('Ngày chưa qua.');
      if (!thangMo(p_ngay)) throw new Error(`Tháng ${p_ngay.slice(5, 7)}/${p_ngay.slice(0, 4)} đã Chốt tháng.`);
      const moi = p_moi || [], lai = (p_lai || []).map(Number);
      if (!Array.isArray(moi)) throw new Error('Danh sách việc không hợp lệ.');
      if (!moi.length && !lai.length) throw new Error('Chưa chọn việc nào.');
      if (moi.some((z) => !z || z.nguon === 'kh' || !String(z.dong ?? '').trim())) throw new Error('Việc không hợp lệ (thiếu dòng, hoặc là khoản ngoài ca) — tải lại trang.');
      const o = (S().ngay[p_ngay] ||= {});
      if (o.chot) throw new Error(`Ngày ${dm(p_ngay)} đã chốt — tải lại trang.`);
      if ((o.chua_duyet ?? 0) > 0) throw new Error(`Còn ${o.chua_duyet} buổi chưa duyệt xong.`);
      if (o.file_moi === false) throw new Error(`Chờ file HRM được Tính lại lương sau ngày ${dm(p_ngay)}.`);
      const may = (S().may[p_ngay] ||= []);
      them(p_ngay, moi, null, lai);
      const ks = new Set(moi.map((x) => x.k)); let ns = 0;
      for (const z of may) if (z.nguon !== 'kh' && z.trang === 'cho' && !z.som && ks.has(z.k)) { z.som = true; ns += 1; ls(p_ngay, 'sua_som', `máy sẽ làm việc ${z.k} · ${z.ten || z.ma}`, z.dong); }
      if (!ns && !lai.length) throw new Error('Không có việc nào máy làm thêm được (việc đã giao máy rồi?) — tải lại trang.');
      const n8 = p_ngay.replace(/-/g, ''), K = (S().khoa[p_ngay] ||= []);
      for (const x of Array.isArray(p_khoa) ? p_khoa : []) { const dg = String(x?.dong ?? '').trim(); if (!dg || !moi.some((e) => String(e.dong).trim() === dg)) continue;
        const kk = (Array.isArray(x.ks) ? x.ks : []).map(String).filter((k) => /^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$/.test(k) && ((/:(\d{8})(:|$)/.exec(k) || [])[1] || n8) === n8);
        const cu = K.find((y) => y.dong === dg); if (cu) Object.assign(cu, { ks: [...new Set([...cu.ks, ...kk])], luc: now(), boi_ten: me.name }); else K.push({ dong: dg, ks: [...new Set(kk)], luc: now(), boi_ten: me.name }); }
      ls(p_ngay, 'sua_som', `${me.name} cho máy sửa HRM trước khi chốt ngày: ${ns} việc${lai.length ? ` · thử lại ${lai.length} việc lỗi` : ''}`);
      return muc(p_ngay);
    },
    // tệp 363: Chủ mở lại một dòng đã khoá — huỷ việc còn chờ của dòng, việc đã làm giữ nguyên
    app_bln_dong_mo({ p_ngay, p_dong }) {
      if (me.role !== 'chu') throw new Error('Chỉ Chủ mở lại dòng máy đã sửa.');
      if (!ngayOk(p_ngay)) throw new Error('Ngày không hợp lệ.');
      const dg = String(p_dong ?? '').trim(); if (!dg) throw new Error('Thiếu dòng — tải lại trang.');
      if (!thangMo(p_ngay)) throw new Error(`Tháng ${p_ngay.slice(5, 7)}/${p_ngay.slice(0, 4)} đã Chốt tháng.`);
      const K = (S().khoa[p_ngay] ||= []), i = K.findIndex((y) => y.dong === dg);
      if (i < 0) throw new Error('Dòng này không khoá — tải lại trang.');
      let nh = 0, nd = 0;
      for (const z of S().may[p_ngay] || []) { if (!z.som || z.dong !== dg || z.nguon === 'kh') continue;
        if (z.trang === 'cho') { Object.assign(z, { trang: 'huy', xoa_yc_luc: now() }); nh += 1; } else if (['da_lam', 'da_thay', 'loi'].includes(z.trang)) nd += 1; }
      K.splice(i, 1);
      ls(p_ngay, 'mo_dong', `${me.name} mở lại dòng${nh ? ` · huỷ ${nh} việc máy chưa làm` : ''}${nd ? ` · ${nd} việc máy đã làm trên HRM giữ nguyên (đổi ý thì anh tự sửa lại trên HRM)` : ''}`, dg);
      return muc(p_ngay);
    },
    // tệp B: nút Kiểm tra — máy lấy số HRM ở lượt kế tiếp; còn việc chờ máy thì chặn
    app_bln_kiem_yc({ p_ngay }) {
      if (!xem()) throw new Error('Chỉ Chủ / Quản lý tổng bấm Kiểm tra.');
      if (!ngayOk(p_ngay)) throw new Error('Ngày không hợp lệ.');
      const o = S().ngay[p_ngay];
      if (!o?.chot) throw new Error(`Ngày ${dm(p_ngay)} chưa chốt — tải lại trang.`);
      const may = (S().may[p_ngay] || []).filter((z) => z.nguon !== 'kh'), tg = may.filter((z) => !['huy', 'lam_lai'].includes(z.trang)).length, cg = may.filter((z) => ['cho', 'cho_xoa'].includes(z.trang)).length;
      if (cg > 0) throw new Error(`Máy đang làm ${tg - cg}/${tg} việc — chờ máy làm xong.`);
      if (o.kiem_yc) return muc(p_ngay);
      o.kiem_yc = now(); ls(p_ngay, 'kiem', `${me.name} bấm Kiểm tra`);
      return muc(p_ngay);
    },
    // tệp B: "Anh tự sửa trên HRM" một dòng của ngày đã chốt (Chủ / Quản lý tổng); dòng lúc chốt không có → dòng tối thiểu, bỏ nhận thì xoá dòng tối thiểu
    app_bln_dong_tu_sua({ p_ngay, p_dong, p_bat }) {
      if (!xem()) throw new Error('Chỉ Chủ / Quản lý tổng nhận tự sửa trên HRM.');
      if (!ngayOk(p_ngay)) throw new Error('Ngày không hợp lệ.');
      const dg = String(p_dong ?? '').trim().slice(0, 200);
      if (!dg) throw new Error('Thiếu dòng — tải lại trang.');
      if (!daChot(p_ngay)) throw new Error(`Ngày ${dm(p_ngay)} chưa chốt — tải lại trang.`);
      const so = (S().so[p_ngay] ||= []), z = so.find((x) => x.dong === dg);
      if (p_bat) { if (z) Object.assign(z, { tu_sua_luc: now(), tu_sua_boi: me.id ?? null }); else so.push({ id: 970000 + (++soId), ngay: p_ngay, dong: dg, tu_sua_luc: now(), tu_sua_boi: me.id ?? null }); }
      else if (z) { if (z.web == null && z.hrm == null && z.dich == null && z.cach == null) so.splice(so.indexOf(z), 1); else Object.assign(z, { tu_sua_luc: null, tu_sua_boi: null }); }
      ls(p_ngay, 'tu_sua', `${me.name}${p_bat ? ' nhận tự sửa trên HRM' : ' bỏ nhận tự sửa trên HRM'}`, dg);
      return muc(p_ngay);
    },
    // tệp B: ghi kết quả so file HRM với số lúc chốt — mỗi ngày đang chốt, file mới hơn lần ghi trước; dòng đổi giống dòng gần nhất thì bỏ; có đỏ mới → thông báo
    app_bln_kiem_ghi({ p_month, p_file_at, p_ket }) {
      if (!xem()) throw new Error('Chỉ Chủ / Quản lý tổng ghi kết quả so HRM.');
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p_month || '')) throw new Error('Tháng không hợp lệ (dạng 2026-11).');
      const fa = String(p_file_at || '').replace('T', ' ').slice(0, 19);
      if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(fa)) throw new Error('Giờ file HRM không hợp lệ.');
      if (!Array.isArray(p_ket ?? [])) throw new Error('Kết quả so không hợp lệ — tải lại trang.');
      let cnt = 0;
      for (const x of p_ket || []) {
        const d = x?.d; if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '') || d.slice(0, 7) !== p_month) continue;
        const o = S().ngay[d]; if (!o?.chot || String(o.kiem_luc || '') >= fa) continue;
        if (['dang_sua', 'khop', 'doi'].includes(x.trang)) o.trang = x.trang;
        if (/^\d{1,5}$/.test(String(x.do_n ?? ''))) o.do_n = Number(x.do_n);
        if (o.kiem_yc && fa > String(o.kiem_yc)) o.kiem_yc = null;
        o.kiem_luc = fa;
        ls(d, 'kiem', String(x.kiem?.ghi || '').trim() || `Kiểm tra file HRM ${fa}`, null, x.kiem?.so || null);
        const L = S().ls[d], moc = Math.max(0, ...L.filter((l) => ['chot', 'chot_lai'].includes(l.loai)).map((l) => Number(l.id)));
        let moi = 0;
        for (const y of Array.isArray(x.dong) ? x.dong : []) {
          if (!y?.dong || !['doi', 'khop_lai', 'so'].includes(y.loai)) continue;
          const r = L.filter((l) => l.dong === y.dong && ['doi', 'khop_lai', 'so'].includes(l.loai) && Number(l.id) > moc).sort((a, b) => b.id - a.id)[0];
          if (r && r.loai === y.loai && JSON.stringify(r.so ?? null) === JSON.stringify(y.so ?? null)) continue;
          ls(d, y.loai, String(y.ghi || '').trim() || 'HRM đổi', y.dong, y.so || null);
          if (y.loai === 'doi') moi += 1;
        }
        if (moi) ls(d, 'thong_bao', `Đã báo 1 Chủ: ${moi} dòng HRM đổi sau chốt`);
        cnt += 1;
      }
      return cnt;
    },
  };
  // ---- tệp C: khoản ngoài ca đẩy lên HRM. Việc kh:<id> nằm chung sổ theo ngày (S().may[ngày khoản]); dấu "đẩy lên HRM" = dkt:<id> trong window.__BCH_XONG[tháng]
  const tatSo = () => Object.values(S().may).flat();
  const dkt = (m, id, bat) => { const X = (window.__BCH_XONG ||= {}); if (bat) { const a = new Set(X[m] || []); a.add(`dkt:${id}`); X[m] = [...a]; } else for (const t of Object.keys(X)) X[t] = (X[t] || []).filter((k) => k !== `dkt:${id}`); };
  F.app_bln_khoan_day = function ({ p_id, p_bat, p_viec } = {}) {
    if (!xem()) throw new Error('Bạn không có quyền thực hiện thao tác này.');
    const kh = (window.__BCH_KHOAN || []).find((x) => Number(x.id) === Number(p_id));
    if (!kh) throw new Error('Khoản này không còn — tải lại trang.');
    const m = String(kh.d).slice(0, 7), kk = `kh:${kh.id}`;
    if (!thangMo(kh.d)) throw new Error(`Tháng ${m.slice(5)}/${m.slice(0, 4)} đã chốt bảng công — Chủ mở lại rồi mới đẩy lên HRM.`);
    const s = tatSo().find((z) => z.k === kk && ['cho', 'da_lam', 'da_thay', 'loi'].includes(z.trang));
    if (p_bat) {
      if (!s) { if (!p_viec || typeof p_viec !== 'object' || !String(p_viec.ma ?? '').trim()) throw new Error('Thiếu mã nhân viên HRM của khoản — tải lại trang.');
        (S().may[kh.d] ||= []).push({ id: 960000 + (++soId), k: kk, loai: kh.cong ? 'cong' : 'tru', nguon: 'kh', e: Number(kh.e), emp: Number(kh.e), ma: String(p_viec.ma).trim(), ten: String(p_viec.ten || '').slice(0, 200),
          ngay: kh.d, ca: '', cs: kh.cs, tien: Number(kh.tien), gc: kh.ly_do, trang: 'cho', tao_luc: now() }); }
      else if (s.trang === 'loi') Object.assign(s, { trang: 'cho', loi: null });   // tích lại việc lỗi = Thử lại
      dkt(m, kh.id, true);
    } else {
      if (s && ['da_lam', 'da_thay'].includes(s.trang)) throw new Error('Khoản đã lên HRM — không bỏ tích được.');
      if (s) Object.assign(s, { trang: 'huy', xoa_yc_luc: now() });   // máy không xoá phiếu khoản: chờ / lỗi → huỷ
      dkt(m, kh.id, false);
    }
    const v = tatSo().filter((z) => z.k === kk).sort((a, b) => b.id - a.id)[0];
    return { id: kh.id, viec: v ? JSON.parse(JSON.stringify(v)) : null };
  };
  const sv0 = CA.app_bc_hrm_khoan_save;
  if (sv0) F.app_bc_hrm_khoan_save = function (a = {}) {
    if (a.p_id == null) return sv0.call(this, a);
    const kk = `kh:${a.p_id}`;
    if (tatSo().some((z) => z.k === kk && ['da_lam', 'da_thay'].includes(z.trang))) throw new Error('Khoản đã lên HRM — không sửa được. Muốn bỏ: anh tự xoá phiếu trên HRM rồi bấm Xoá.');
    const r = sv0.call(this, a);
    tatSo().filter((z) => z.k === kk && ['cho', 'loi'].includes(z.trang)).forEach((z) => Object.assign(z, { trang: 'huy', xoa_yc_luc: now() }));
    dkt('', a.p_id, false);
    return r;
  };
  const del0 = CA.app_bc_hrm_khoan_del;
  if (del0) F.app_bc_hrm_khoan_del = function (a = {}) {
    const kk = `kh:${a.p_id}`;
    for (const z of tatSo()) { if (z.k !== kk) continue;
      if (['cho', 'loi'].includes(z.trang)) Object.assign(z, { trang: 'huy', xoa_yc_luc: now() });
      else if (['da_lam', 'da_thay'].includes(z.trang)) Object.assign(z, { trang: 'da_hoan', xoa_luc: now(), loi: 'Anh xoá khoản — đã tự xoá phiếu trên HRM' }); }
    const r = del0.call(this, a); dkt('', a.p_id, false); return r;
  };
  // sổ tháng (tệp 312) như máy chủ: một bảng — việc theo tuần (cv_gia, T.hrm_so) + việc theo ngày / khoản (S().may), bỏ việc đã huỷ
  const so0 = CA.app_hrm_so_thang;
  if (so0) F.app_hrm_so_thang = function (a = {}) {
    const x = so0.call(this, a), m = String(a.p_month || '');
    const ngay = tatSo().filter((z) => String(z.ngay).startsWith(m) && z.trang !== 'huy').map((z) => JSON.parse(JSON.stringify({ emp: z.e ?? null, ...z })));
    return { ...x, so: [...(x?.so || []), ...ngay].sort((p, q) => Number(p.id) - Number(q.id)) };
  };
  // khoá theo ngày (như máy chủ): dấu chọn có ngày (đoạn 8 chữ số đầu tiên) ở ngày đã chốt → báo "đã chốt lương"
  const xong0 = CA.app_bc_hrm_xong;
  if (xong0) F.app_bc_hrm_xong = function (a) {
    const k = String(a?.p_k || ''), m = KHOA_NGAY.test(k) ? /:(\d{8})(:|$)/.exec(k) : null;
    if (m) chan(`${m[1].slice(0, 4)}-${m[1].slice(4, 6)}-${m[1].slice(6)}`);
    if (Object.values(S().khoa).flat().some((y) => (y.ks || []).includes(k))) throw new Error('Dòng này máy đã nhận việc sửa trên HRM — Chủ bấm Mở lại dòng rồi mới đổi được.');   // tệp 363
    return xong0.call(this, a);
  };
  return F;
}

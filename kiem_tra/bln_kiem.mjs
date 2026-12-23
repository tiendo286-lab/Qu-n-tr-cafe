// Bài thử docs/js/bln_kiem.js (Chốt lương theo ngày, phần việc 7): sau khi máy lấy file HRM mới, so số HRM của từng ngày đã chốt với số lúc chốt
// rồi ghi kết quả một lần (app_bln_kiem_ghi). Máy chủ và số liệu tháng đều giả; mã, tên, số tiền giả.
// Chạy: node kiem_tra/bln_kiem.mjs
import './_dem_jsc.js';   // jsc không có console / process
import { kiemThang } from '../docs/js/bln_kiem.js';
import { soChot } from '../docs/js/bln_ngay_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const J = (x) => JSON.stringify(x);
const TH = '2026-12', D = '2026-12-07', D2 = '2026-12-08', D3 = '2026-12-09';
const W0 = (o = {}) => ({ in: '06:45', out: '12:30', gio: 5.75, luong: 115000, muc: 20000, phat: 0, cong: 0, tru: 0, ...o });
const H0 = (o = {}) => ({ cs: 'LHP', ten: 'Ca Sáng', vao: '06:44', ra: '12:31', gio: 5.75, luong: 115000, phat: 0, pc: 0, cong: 0, tru: 0, tu: 0, qi: 0, qo: 0, tg: '06:45 - 12:30', ps: false, thuc: 115000, ...o });
// một dòng như bangLuongNgay trả về (mặc định: ca Sáng LHP, hai bên khớp)
const R = (o = {}) => ({ e: 901, code: '901', name: 'Nhân viên Một', d: D, cs: 'LHP', ca: 'Sáng', kieu: 'lam', r: 501, nhan: [], hrmVi: '', lech: [], lechP: [], ghi: [], items: [], web: W0(), hrm: H0(), tt: 'khop', ...o });
const C0 = (d) => ({ duyet: new Set(), boTich: new Set(), viec: [], bo: [], khop: [], d });
// số lúc chốt như bln_ngay_so lưu (thêm cột của bảng)
const soLuu = (rows, d) => soChot(rows, C0(d)).map((s, i) => ({ id: i + 1, ngay: d, ...s, tu_sua_luc: null, tu_sua_boi: null }));
const LS_CHOT = (d) => [{ id: 1, luc: `${d} 23:00:00`, loai: 'chot', boi_ten: 'Chủ thử', dong: null, ghi: '0 chỗ đã chọn · 0 việc máy · 0 việc bỏ tích', so: null }];

// máy chủ giả: app_bln_thang (ngày nào đang chốt, nhật ký máy), app_bln_ngay_doc (số lúc chốt, lịch sử, sổ máy của ngày), app_bln_kiem_ghi (ghi lại)
function gia({ chot = [D], doc = {}, nk = { [TH]: { tinh: '2026-12-10 08:31:00', lay: '2026-12-10 08:40:00' } }, at = '2026-12-10 08:39:00', rows = {}, L = { ca: [] } } = {}) {
  const goi = [];
  const rpc = async (ten, a = {}) => {
    goi.push([ten, a]);
    if (ten === 'app_bln_thang') return { la_chu: true, nk_thang: nk, ngay: [D, D2, D3].map((d) => ({ d, chot: chot.includes(d) ? { luc: `${d} 23:00:00`, boi: 'Chủ thử', nguon: 'nut' } : null })) };
    if (ten === 'app_bln_ngay_doc') return doc[a.p_ngay] || { d: a.p_ngay, so: [], ls: [], may: [] };
    if (ten === 'app_bln_kiem_ghi') return (a.p_ket || []).length;
    throw Error('rpc lạ: ' + ten);
  };
  const napThang = async (m) => ({ month: m, at, L, B: L ? { ngay: Object.fromEntries(Object.entries(rows).map(([d, rs]) => [d, { rows: rs }])) } : null });
  return { goi, rpc, napThang, ghi: () => goi.filter(([t]) => t === 'app_bln_kiem_ghi').map(([, a]) => a) };
}

// ---- K1 (kế hoạch). Ngày đã chốt mà HRM phạt quay lại → app_bln_kiem_ghi nhận do_n = 1, ngày đỏ, có dòng lịch sử "doi"
{ const so = soLuu([R()], D), g = gia({ doc: { [D]: { d: D, so, ls: LS_CHOT(D), may: [] } }, rows: { [D]: [R({ hrm: H0({ phat: 200000, tu: 200000 }) })] } });
  const r = await kiemThang(TH, g), ghi = g.ghi(), k = ghi[0]?.p_ket?.[0];
  ok(ghi.length === 1 && ghi[0].p_month === TH && ghi[0].p_ket.length === 1, `K1a. gọi app_bln_kiem_ghi đúng một lần cho tháng, một ngày (${J(ghi).slice(0, 300)})`);
  ok(k?.d === D && k?.do_n === 1 && k?.trang === 'doi', `K1b. ngày bị phạt quay lại → trang doi, do_n = 1 (${J(k).slice(0, 300)})`);
  ok(k?.dong?.length === 1 && k.dong[0].loai === 'doi' && k.dong[0].dong === so[0].dong && k.dong[0].so?.phat === 200000 && k.dong[0].ghi === 'HRM phạt lại',
    `K1c. một dòng lịch sử "doi" mang số HRM mới (${J(k?.dong)})`);
  ok(/^File HRM 08:40 10\/12 · /.test(k?.kiem?.ghi || '') && /còn đỏ 1 dòng/.test(k?.kiem?.ghi || '') && k?.kiem?.so?.doi === 1, `K1d. dòng Kiểm tra: giờ lần lấy file cuối (08:40, muộn hơn giờ file lưu 08:39) · còn đỏ 1 dòng (${k?.kiem?.ghi})`);
  ok(r.ngay === 1 && r.do === 1, `K1e. trả { ngay: 1, do: 1 } (${J(r)})`);
  ok(g.goi.filter(([t]) => t === 'app_bln_ngay_doc').map(([, a]) => a.p_ngay).join() === D, 'K1f. chỉ đọc ngày đang chốt (ngày chưa chốt không đọc)'); }

// ---- K2. Giờ file gửi lên = muộn hơn giữa giờ file đang lưu và lần máy lấy file cuối của tháng (HRM không đổi thì web không lưu lại file — vẫn là một lần Kiểm tra)
{ const so = soLuu([R()], D), g = gia({ doc: { [D]: { d: D, so, ls: LS_CHOT(D), may: [] } }, rows: { [D]: [R()] }, at: '2026-12-09 08:39:00' });
  await kiemThang(TH, g); const a = g.ghi()[0];
  ok(a?.p_file_at === '2026-12-10 08:40:00', `K2a. file không đổi (giờ lưu 09/12) mà máy vừa lấy 10/12 08:40 → giờ Kiểm tra 10/12 08:40 (${a?.p_file_at})`);
  const k = a?.p_ket?.[0];
  ok(k?.trang === 'khop' && k?.do_n === 0 && !k?.dong?.length && /ngày ✅ Khớp/.test(k?.kiem?.ghi || ''), `K2b. HRM như lúc chốt → khớp, không dòng lịch sử số (${J(k).slice(0, 300)})`); }

// ---- K3. Việc máy chưa xong của dòng lệch → "máy đang sửa", không đỏ (bản thiết kế: báo đỏ giả)
{ const so = soLuu([R()], D); so[0].viec = ['x2:71'];
  const may = [{ id: 5, k: 'x2:71', loai: 'cong', nguon: 'x2', trang: 'da_lam', tien: 99000, ten: 'Nhân viên Một', ca: 'Sáng', cs: 'LHP', ngay: D }];
  so[0].dich = { ...so[0].dich, cong: 99000 };
  const g = gia({ doc: { [D]: { d: D, so, ls: LS_CHOT(D), may } }, rows: { [D]: [R()] } });
  await kiemThang(TH, g); const k = g.ghi()[0]?.p_ket?.[0];
  ok(k?.trang === 'dang_sua' && k?.do_n === 0 && /máy đang sửa 1 dòng/.test(k?.kiem?.ghi || '') && /0\/1 việc đã thấy trên HRM/.test(k?.kiem?.ghi || ''), `K3. việc máy đã làm chưa thấy trên HRM → máy đang sửa (${k?.kiem?.ghi})`); }

// ---- K4. Không có ngày đang chốt / chưa có file HRM → không ghi gì
{ const g = gia({ chot: [], rows: { [D]: [R()] } }); const r = await kiemThang(TH, g);
  ok(!g.ghi().length && r.ngay === 0 && r.do === 0, `K4a. không ngày nào đang chốt → không gọi app_bln_kiem_ghi (${J(r)})`); }
{ const so = soLuu([R()], D), g = gia({ L: null, doc: { [D]: { d: D, so, ls: LS_CHOT(D), may: [] } } }); const r = await kiemThang(TH, g);
  ok(!g.ghi().length && r.ngay === 0, 'K4b. tháng chưa có file HRM → không so, không ghi'); }

// ---- K5. Nhiều ngày đang chốt: một lần gọi, mỗi ngày một mục; dòng lúc chốt không còn trên file → số bây giờ 0 (đỏ khi đích khác 0)
{ const so1 = soLuu([R()], D), so2 = soLuu([R({ d: D2 })], D2);
  const g = gia({ chot: [D, D2], doc: { [D]: { d: D, so: so1, ls: LS_CHOT(D), may: [] }, [D2]: { d: D2, so: so2, ls: LS_CHOT(D2), may: [] } }, rows: { [D]: [R()], [D2]: [] } });
  const r = await kiemThang(TH, g), ghi = g.ghi(), ket = ghi[0]?.p_ket || [];
  ok(ghi.length === 1 && J(ket.map((x) => [x.d, x.trang])) === J([[D, 'khop'], [D2, 'doi']]), `K5a. hai ngày, một lần gọi; ngày 08/12 mất dòng trên file → đỏ (${J(ket.map((x) => [x.d, x.trang, x.do_n]))})`);
  ok(r.do === 1 && r.ngay === 2, `K5b. tổng dòng đỏ 1, 2 ngày (${J(r)})`); }

// ---- K6. Thiếu hàm phụ thuộc → báo lỗi rõ (không gọi bừa)
{ let loi = ''; try { await kiemThang(TH, {}); } catch (e) { loi = e.message; }
  ok(/rpc/.test(loi) && /napThang/.test(loi), `K6. thiếu rpc / napThang → báo lỗi (${loi})`);
  let loi2 = ''; try { await kiemThang('2026-13', gia()); } catch (e) { loi2 = e.message; }
  ok(/Tháng không hợp lệ/.test(loi2), `K6b. tháng sai → báo lỗi (${loi2})`); }

// ---- K7. Ngày đang chốt mà chưa có số lúc chốt (đổi từ Chốt tuần, chưa ghi bù) → bỏ qua, không báo đỏ cả ngày
{ const so = soLuu([R()], D), g = gia({ chot: [D, D2], doc: { [D]: { d: D, so, ls: LS_CHOT(D), may: [] }, [D2]: { d: D2, so: [], ls: [], may: [] } }, rows: { [D]: [R()], [D2]: [R({ d: D2 })] } });
  await kiemThang(TH, g); const ket = g.ghi()[0]?.p_ket || [];
  ok(J(ket.map((x) => x.d)) === J([D]), `K7. ngày 08/12 chưa có số lúc chốt → không có trong kết quả (${J(ket.map((x) => x.d))})`); }

console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `bln_kiem: ĐẠT ${n}/${n} ý`);
process.exit(hong.length ? 1 : 0);

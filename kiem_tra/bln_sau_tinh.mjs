// Bài thử hàm thuần docs/js/bln_sau_tinh.js (Chốt lương theo ngày — so số HRM sau khi chốt, mục 8 bản thiết kế, Task 5). Mã, tên, số tiền đều giả.
// Chạy: node kiem_tra/bln_sau_tinh.mjs
import './_dem_jsc.js';   // jsc không có console / process
import { soSauChot, trangSau, khopLai, lsDong, kiemTom, doiSo, soGon, sauNgay, suaLai, chuDoi, chuDoi2, lsNgay, tienHrm, tienDich } from '../docs/js/bln_sau_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const J = (x) => JSON.stringify(x);
const eq = (a, b, m) => ok(J(a) === J(b), `${m} — được ${J(a)}, mong ${J(b)}`);

// số HRM của một dòng (như soChot: hrm) · số lúc chốt một dòng · dòng bây giờ (soChot của file mới — chỉ cần dong + hrm)
const H = (o = {}) => ({ gio: 5.75, luong: 115000, cong: 0, tru: 0, phat: 0, tc: 0, vao: '06:44', ra: '12:31', tu: 0, ...o });
const DL = '901||LHP|Sáng|lam', DN = '906||LHP|Sáng|nghi';
const S = (o = {}) => ({ dong: DL, emp: 901, ma: '901', cs: 'LHP', ca: 'Sáng', kieu: 'lam', web: { gio: 5.75, luong: 115000, cong: 0, tru: 0, phat: 0, tc: 0 },
  hrm: H(), dich: { gio: 5.75, cong: 0, tru: 0, phat: 0, tc: 0 }, cach: 'khop', viec: [], cho: false, tao_luc: '2026-12-09 10:00:00', ...o });
const NAY = (dong, h) => ({ dong, hrm: h });
// dòng nghỉ (bỏ ca, nhờ quản lý tìm): lúc chốt HRM không phạt (máy đã gỡ lịch), đích phạt 0
const HN = (o = {}) => H({ gio: 0, luong: 0, vao: '', ra: '', ...o });
const SN = (o = {}) => S({ dong: DN, emp: 906, ma: '906', kieu: 'nghi', web: { gio: 0, luong: null, cong: 0, tru: 0, phat: 0, tc: 0 }, hrm: HN(), dich: { gio: 0, cong: 0, tru: 0, phat: 0, tc: 0 }, cach: 'may', ...o });
const GO = (o = {}) => ({ id: 71, k: 'go:931312', loai: 'lich', nguon: 'gq', emp: 906, ma: '906', ngay: '2026-12-08', ca: 'Sáng', cs: 'LHP', tien: 200000, trang: 'da_thay', ...o });
const mot = (l, d) => l.find((x) => x.dong === d);

// S1. HRM bây giờ đúng số đích → khớp
{ const l = soSauChot({ so: [S()], nay: [NAY(DL, H())], may: [] });
  ok(l.length === 1 && l[0].trang === 'khop' && J(l[0].doi) === '[]' && l[0].truoc?.luong === 115000 && l[0].bay?.gio === 5.75, `S1. bay = dich → khớp (${J(l)})`); }

// S2. phạt 200.000 quay lại, dòng không có việc máy → HRM đổi sau chốt, đổi "phạt"
{ const l = soSauChot({ so: [SN()], nay: [NAY(DN, HN({ phat: 200000, tu: 200000 }))], may: [] });
  ok(l[0].trang === 'doi' && J(l[0].doi) === J(['phạt']) && l[0].bay.phat === 200000 && l[0].dich.phat === 0, `S2. phạt quay lại, không có việc → 'doi', doi = ['phạt'] (${J(l[0])})`); }

// S3. (Review Focus 2) như S2 nhưng việc gỡ lịch của dòng đang 'da_lam' (máy làm rồi, chưa thấy trên HRM) → máy đang sửa, không đỏ
{ const so = SN({ viec: ['go:931312'], hrm: HN({ phat: 200000, tu: 200000 }) });
  const l = soSauChot({ so: [so], nay: [NAY(DN, HN({ phat: 200000, tu: 200000 }))], may: [GO({ trang: 'da_lam' })] });
  const l2 = ['cho', 'loi', 'cho_xoa'].map((t) => soSauChot({ so: [so], nay: [NAY(DN, HN({ phat: 200000, tu: 200000 }))], may: [GO({ trang: t })] })[0].trang);
  ok(l[0].trang === 'dang_sua' && l2.every((t) => t === 'dang_sua'), `S3. còn việc máy cho / da_lam / loi / cho_xoa → 'dang_sua' (${l[0].trang} · ${l2.join(',')})`); }

// S4. anh nhận "Anh tự sửa trên HRM" (sau chốt: tu_sua_luc; lúc chốt: cach tu_sua) → chờ anh sửa
{ const a = soSauChot({ so: [SN({ tu_sua_luc: '2026-12-10 09:00:00' })], nay: [NAY(DN, HN({ phat: 200000 }))], may: [] })[0];
  const b = soSauChot({ so: [SN({ cach: 'tu_sua' })], nay: [NAY(DN, HN({ phat: 200000 }))], may: [] })[0];
  ok(a.trang === 'cho_anh' && b.trang === 'cho_anh', `S4. tu_sua_luc / cach tu_sua → 'cho_anh' (${a.trang} · ${b.trang})`); }

// S5. dòng mới chỉ có trên HRM (người không có ca) → đỏ, truoc = null; S5b. dòng lúc chốt không còn trên file → số bây giờ là 0
{ const DM = '0|777|LHP|Sáng|hrm', l = soSauChot({ so: [S()], nay: [NAY(DL, H()), NAY(DM, H({ gio: 5, luong: 100000 }))], may: [] }), x = mot(l, DM);
  ok(x && x.trang === 'doi' && x.truoc === null && x.bay.luong === 100000 && x.doi.includes('giờ'), `S5. dòng mới chỉ có trên HRM → 'doi', truoc null (${J(x)})`);
  const m = soSauChot({ so: [S(), SN()], nay: [], may: [] });
  ok(mot(m, DL).trang === 'doi' && mot(m, DL).bay.gio === 0 && J(mot(m, DL).doi) === J(['giờ']) && mot(m, DN).trang === 'khop',
    `S5b. dòng lúc chốt không còn trên file → số bây giờ 0: ca đi làm đỏ "giờ", dòng nghỉ đích 0 vẫn khớp (${J(m)})`); }

// S6. lịch sử có 'doi' của dòng, bây giờ khớp → khopLai chứa dòng đó (dòng chưa từng đỏ / đang đỏ thì không); đỏ trước lần chốt lại thì không tính
{ const ls = [{ id: 1, luc: '2026-12-09 10:00:00', loai: 'chot', dong: null }, { id: 2, luc: '2026-12-15 08:31:00', loai: 'doi', dong: DN, so: { phat: 200000 } }];
  const l = soSauChot({ so: [S(), SN()], nay: [NAY(DL, H()), NAY(DN, HN())], may: [] });
  const lai = [...ls, { id: 3, luc: '2026-12-17 09:00:00', loai: 'chot_lai', dong: null }];
  ok(J(khopLai(ls, l)) === J([DN]) && J(khopLai(lai, l)) === '[]', `S6. đỏ rồi về khớp → khopLai = [dòng nghỉ]; sau Chốt lại thì không (${J(khopLai(ls, l))} · ${J(khopLai(lai, l))})`); }

// S7. ví dụ của anh (dòng nghỉ 08/12): 15/12 HRM phạt lại, 15/12 Chủ bấm Cho máy gỡ lịch lại, 16/12 máy gỡ xong → về 0
{ const so = SN({ viec: ['go:931312'] }), chot = { id: 1, luc: '2026-12-09 10:00:00', loai: 'chot', dong: null, ghi: '3 chỗ đã chọn · 2 việc máy · 0 việc bỏ tích' };
  const ls1 = [chot];
  const l15 = soSauChot({ so: [so], nay: [NAY(DN, HN({ phat: 200000, tu: 200000 }))], may: [GO()] });
  const d15 = doiSo({ so: [so], ls: ls1, list: l15, may: [GO()] });
  ok(d15.length === 1 && d15[0].dong === DN && d15[0].loai === 'doi' && d15[0].ghi === 'HRM phạt lại' && d15[0].so.phat === 200000, `S7a. 15/12 HRM phạt lại → một dòng 'doi' "HRM phạt lại" (${J(d15)})`);
  const ls2 = [...ls1, { id: 2, luc: '2026-12-15 08:31:00', loai: 'doi', dong: DN, ghi: d15[0]?.ghi, so: d15[0]?.so },
    { id: 3, luc: '2026-12-15 10:00:00', loai: 'sua_lai', dong: DN, ghi: 'Chủ bấm Cho máy gỡ lịch lại' }];
  const may16 = [GO(), GO({ id: 88, k: 'go:931312:2', dong: DN, trang: 'da_lam' })];   // việc làm lại (mang khoá dòng)
  const l16 = soSauChot({ so: [so], nay: [NAY(DN, HN())], may: may16 });
  const d16 = doiSo({ so: [so], ls: ls2, list: l16, may: may16 });
  ok(l16[0].trang === 'khop' && d16.length === 1 && d16[0].loai === 'khop_lai' && d16[0].ghi === 'máy gỡ lịch lại', `S7b. 16/12 về đúng số đích sau việc làm lại → 'khop_lai' "máy gỡ lịch lại" (${J(d16)})`);
  const ls3 = [...ls2, { id: 4, luc: '2026-12-16 08:30:00', loai: d16[0]?.loai, dong: DN, ghi: d16[0]?.ghi, so: d16[0]?.so }];
  eq(lsDong(ls3, DN, [so]).map((x) => x.chu), ['09/12 chốt: 0', '15/12: −200.000 · HRM phạt lại', '16/12: 0 · máy gỡ lịch lại'], 'S7c. lịch sử dòng đúng ví dụ của anh');
  ok(lsDong(ls3, DL, [S()]).length === 0, 'S7d. dòng không đổi số thì không có lịch sử'); }

// S8. bù giờ: việc 'gio' đã thấy trên HRM, giờ HRM 4,5 → 15 → một dòng 'so' "máy bù giờ ra 22:00"; gọi lại với lịch sử đã có số 15 → không ra dòng nào
{ const B = { id: 90, k: 'gio:940001:901', loai: 'gio', nguon: 'quen', emp: 901, ngay: '2026-12-08', ca: 'Tối', cs: 'LHP', tien: 20000, gio: { ben: 'ra', gio: '22:00', cu: '07:30' }, trang: 'da_thay' };
  const so = S({ dong: '901||LHP|Tối|lam', ca: 'Tối', hrm: H({ gio: 4.5, luong: 90000, ra: '' }), dich: { gio: 15, cong: 0, tru: 0, phat: 20000, tc: 0 }, cach: 'may', viec: [B.k] });
  const nay = [NAY(so.dong, H({ gio: 15, luong: 300000, phat: 20000, ra: '22:00' }))];
  const l = soSauChot({ so: [so], nay, may: [B] }), ls = [{ id: 1, luc: '2026-12-09 10:00:00', loai: 'chot', dong: null }];
  const d = doiSo({ so: [so], ls, list: l, may: [B] });
  ok(l[0].trang === 'khop' && d.length === 1 && d[0].loai === 'so' && /máy bù giờ ra 22:00/.test(d[0].ghi) && d[0].so.gio === 15, `S8a. máy bù giờ → dòng 'so' "máy bù giờ ra 22:00" (${J(d)})`);
  const d2 = doiSo({ so: [so], ls: [...ls, { id: 2, luc: '2026-12-10 08:30:00', loai: 'so', dong: so.dong, ghi: d[0]?.ghi, so: d[0]?.so }], list: l, may: [B] });
  ok(d2.length === 0, `S8b. chạy lại với lịch sử đã có số mới → không ghi thêm (${J(d2)})`); }

// S9. (thêm) máy làm xong mà HRM chưa đổi (lúc chốt phạt 200.000, đích 0, việc 'da_thay', file vẫn 200.000): đỏ lần đầu → ghi một dòng 'doi' để có thông báo; lần sau không ghi lặp
{ const so = SN({ viec: ['go:931312'], hrm: HN({ phat: 200000, tu: 200000 }) }), nay = [NAY(DN, HN({ phat: 200000, tu: 200000 }))], ls = [{ id: 1, luc: '2026-12-09 10:00:00', loai: 'chot', dong: null }];
  const l = soSauChot({ so: [so], nay, may: [GO()] }), d = doiSo({ so: [so], ls, list: l, may: [GO()] });
  const d2 = doiSo({ so: [so], ls: [...ls, { id: 2, luc: '2026-12-10 08:30:00', loai: 'doi', dong: DN, ghi: d[0]?.ghi, so: d[0]?.so }], list: l, may: [GO()] });
  ok(l[0].trang === 'doi' && d.length === 1 && d[0].loai === 'doi' && d[0].ghi === 'HRM còn phạt' && d2.length === 0, `S9. số không đổi mà thành đỏ → một dòng 'doi' "HRM còn phạt", không lặp (${J(d)} · ${J(d2)})`); }

// S10. trạng thái ngày: có đỏ → 'doi'; có máy đang sửa / chờ anh → 'dang_sua'; khớp hết mà sổ còn việc chờ → 'dang_sua'; khớp hết → 'khop'
{ const T = (...t) => t.map((x, i) => ({ dong: `d${i}`, trang: x }));
  ok(trangSau(T('khop', 'doi', 'dang_sua')) === 'doi' && trangSau(T('khop', 'cho_anh')) === 'dang_sua' && trangSau(T('khop', 'dang_sua')) === 'dang_sua'
    && trangSau(T('khop'), [GO({ trang: 'cho' })]) === 'dang_sua' && trangSau(T('khop', 'khop'), [GO()]) === 'khop' && trangSau([]) === 'khop',
  `S10. trangSau (${[trangSau(T('khop', 'doi')), trangSau(T('khop', 'cho_anh')), trangSau(T('khop'), [GO({ trang: 'cho' })]), trangSau(T('khop'))].join(',')})`); }

// S11. dòng lịch sử "Kiểm tra": giờ file, việc đã thấy / chưa thấy, ngày thành gì
{ const l = [{ dong: DL, trang: 'khop' }, { dong: DN, trang: 'doi' }], may = [GO(), GO({ id: 72, k: 'x2:931211', loai: 'cong', nguon: 'x2', ten: 'Nhân viên Hai', tien: 115000, trang: 'da_lam' }), GO({ id: 73, k: 'lich:1', trang: 'huy' })];
  const t = kiemTom({ list: l, may, fileAt: '2026-12-16 08:31:00' });
  ok(/^File HRM 08:31 16\/12/.test(t.ghi) && /1\/2 việc đã thấy trên HRM ✓/.test(t.ghi) && /chưa thấy: lập phiếu cộng 115\.000đ · Nhân viên Hai/.test(t.ghi) && /còn đỏ 1 dòng/.test(t.ghi)
    && t.so.viec === 2 && t.so.thay === 1 && t.so.doi === 1 && t.so.khop === 1 && t.so.file === '2026-12-16 08:31:00', `S11. kiemTom (${J(t)})`);
  const k = kiemTom({ list: [{ dong: DL, trang: 'khop' }], may: [GO()], fileAt: '2026-12-17T08:30:05+07:00' });
  ok(/^File HRM 08:30 17\/12 · 1\/1 việc đã thấy trên HRM ✓ · ngày ✅ Khớp$/.test(k.ghi), `S11b. khớp hết (${k.ghi})`); }

// ---- phần việc 8: phần "HRM đổi sau chốt" của ngày đã chốt (sauNgay), việc máy sửa lại được (suaLai), chữ "lúc chốt → bây giờ" (chuDoi), lịch sử xếp giờ (lsNgay)
// S12. sauNgay: dòng đỏ trước, rồi chờ anh sửa / máy đang sửa, rồi dòng đã về; dòng khớp chưa từng đỏ không vào; việc máy lỗi riêng
{ const DM = '907||LHP|Chiều|lam', DR = '908||LHP|Sáng|nghi', DK = '909||LHP|Sáng|lam';
  const ls = [{ id: 1, luc: '2026-12-11 09:00:00', loai: 'chot' }, { id: 5, luc: '2026-12-13 08:35:00', loai: 'doi', dong: DR, so: HN({ phat: 200000 }) }, { id: 6, luc: '2026-12-14 08:35:00', loai: 'khop_lai', dong: DR, so: HN() }];
  const so = [SN({ viec: ['go:931312'], hrm: HN({ phat: 200000 }) }), S({ dong: DM, emp: 907 }), SN({ dong: DR, emp: 908 }), S({ dong: DK, emp: 909, tu_sua_luc: '2026-12-15 10:00:00' }), S()];
  const list = [{ dong: DR, trang: 'khop' }, { dong: DN, trang: 'doi' }, { dong: DM, trang: 'doi' }, { dong: DK, trang: 'cho_anh' }, { dong: DL, trang: 'khop' }];
  const may = [GO(), GO({ id: 72, k: 'tru:1', loai: 'tru', nguon: 'tru', trang: 'loi', loi: 'Chưa có mã HRM' }), GO({ id: 73, k: 'go:2', trang: 'loi_xoa' }), GO({ id: 74, k: 'go:3', trang: 'huy' })];
  const t = sauNgay({ so, ls, may, list });
  eq(t.dong.map((x) => [x.dong, x.trang, x.ve]), [[DN, 'doi', false], [DM, 'doi', false], [DK, 'cho_anh', false], [DR, 'khop', true]], 'S12a. sauNgay: đỏ → chờ anh → đã về, bỏ dòng khớp chưa từng đỏ');
  ok(t.n === 2 && t.loi.map((m) => m.id).join(',') === '72,73' && t.dong[0].s?.dong === DN && t.dong.every((x) => x.lucChot), `S12b. 2 dòng đỏ, việc lỗi 72 + 73, mỗi dòng kèm số lúc chốt (${J({ n: t.n, loi: t.loi.map((m) => m.id) })})`);
  // dòng tối thiểu (anh nhận tự sửa dòng HRM mới thêm sau chốt) / dòng chỉ có bây giờ: không có số lúc chốt
  const t2 = sauNgay({ so: [{ dong: DM, tu_sua_luc: '2026-12-15 10:00:00', viec: [] }], ls: [], may: [], list: [{ dong: DM, trang: 'cho_anh' }, { dong: DK, trang: 'doi', truoc: null }] });
  ok(t2.dong.length === 2 && t2.dong.every((x) => !x.lucChot) && t2.n === 1, `S12c. dòng không có số lúc chốt: lucChot = false (${J(t2.dong.map((x) => [x.dong, x.lucChot]))})`);
  const t3 = sauNgay({});
  ok(J(t3.dong) === '[]' && t3.n === 0 && J(t3.loi) === '[]', 'S12d. không có gì → rỗng'); }

// S13. suaLai: "Cho máy sửa lại theo số đã chốt" chỉ khi phạt quay lại (gỡ lịch lại) hoặc phiếu mất (lập lại), việc đã thấy trên HRM, trang còn tính ra việc
{ const so = SN({ viec: ['go:931312'], hrm: HN({ phat: 200000 }) });
  const x = (o = {}) => ({ dong: DN, trang: 'doi', bay: soGon(HN({ phat: 200000 })), dich: { gio: 0, cong: 0, tru: 0, phat: 0, tc: 0 }, doi: ['phạt'], s: so, ...o });
  const v = { k: 'go:931312', loai: 'lich', nguon: 'go', e: 906, ma: '906', d: '2026-12-08', ca: 'Sáng', cs: 'LHP', tien: 200000, gc: 'Gỡ lịch', truoc: { phat: 200000 } };
  eq(suaLai(x(), [GO()], [v, { k: 'x2:9', loai: 'cong' }]), [{ ...v, dong: DN }], 'S13a. phạt quay lại + gỡ lịch đã thấy trên HRM → gỡ lịch lại (việc trang tính bây giờ, kèm khoá dòng)');
  eq(suaLai(x(), [GO({ trang: 'da_hoan' })], [v]), [], 'S13b. việc anh đã Hoàn lại → không sửa lại');
  eq(suaLai(x({ bay: soGon(HN({ gio: 2 })), doi: ['giờ'] }), [GO()], [v]), [], 'S13c. đỏ vì giờ → không có việc máy sửa được');
  eq(suaLai(x(), [GO()], []), [], 'S13d. trang không còn tính ra việc này → không có nút');
  eq(suaLai(x({ trang: 'dang_sua' }), [GO()], [v]), [], 'S13e. dòng không đỏ → không có');
  eq(suaLai(x({ s: null }), [GO()], [v]), [], 'S13e2. dòng không có số lúc chốt → không có');
  const sL = S({ viec: ['x2:931211'], dich: { gio: 5.75, cong: 115000, tru: 0, phat: 0, tc: 0 } }), v2 = { k: 'x2:931211', loai: 'cong', nguon: 'x2', e: 901, ma: '901', d: '2026-12-08', ca: 'Sáng', cs: 'LHP', tien: 115000 };
  const xL = { dong: DL, trang: 'doi', bay: soGon(H()), dich: { gio: 5.75, cong: 115000, tru: 0, phat: 0, tc: 0 }, doi: ['cộng'], s: sL }, mX = GO({ id: 75, k: 'x2:931211', loai: 'cong', nguon: 'x2' });
  eq(suaLai(xL, [mX], [v2]), [{ ...v2, dong: DL }], 'S13f. phiếu cộng mất → lập lại');
  eq(suaLai({ ...xL, bay: soGon(H({ cong: 230000 })) }, [mX], [v2]), [], 'S13g. phiếu cộng thừa (không phải mất) → không lập lại');
  const sT = S({ viec: ['tru:931212'], dich: { gio: 5.75, cong: 0, tru: 50000, phat: 0, tc: 0 } }), v3 = { k: 'tru:931212', loai: 'tru', nguon: 'tru', tien: 50000 };
  eq(suaLai({ dong: DL, trang: 'doi', bay: soGon(H()), dich: sT.dich, doi: ['trừ'], s: sT }, [GO({ id: 76, k: 'tru:931212', loai: 'tru', nguon: 'tru' })], [v3]), [{ ...v3, dong: DL }], 'S13h. phiếu trừ mất → lập lại'); }

// S14. chuDoi: "lúc chốt → bây giờ" từng cột đổi (lúc chốt = số đích đã chốt); dòng lúc chốt không có
{ eq(chuDoi({ lucChot: true, doi: ['phạt'], dich: { gio: 0, cong: 0, tru: 0, phat: 0, tc: 0 }, bay: soGon(HN({ phat: 200000 })) }), 'phạt: lúc chốt 0 → bây giờ 200.000', 'S14a. phạt quay lại');
  eq(chuDoi({ lucChot: true, doi: ['giờ', 'cộng'], dich: { gio: 5, cong: 115000, tru: 0, phat: 0, tc: 0 }, bay: soGon(H({ gio: 2.5, cong: 0 })) }), 'giờ: lúc chốt 5 → bây giờ 2,5 · cộng: lúc chốt 115.000 → bây giờ 0', 'S14b. đổi giờ + mất phiếu cộng');
  eq(chuDoi({ lucChot: false, doi: ['giờ', 'lương'], bay: soGon(H()) }), 'lúc chốt không có dòng này → bây giờ HRM có giờ 5,75 · lương 115.000', 'S14c. dòng HRM mới sau chốt');
  // S14d. chuDoi2: hai ô "Lúc chốt" | "Bây giờ" của bản vẽ (làm giống bản vẽ 22/12) — cùng số với chuDoi
  eq(JSON.stringify(chuDoi2({ lucChot: true, doi: ['giờ', 'cộng'], dich: { gio: 5, cong: 115000, tru: 0, phat: 0, tc: 0 }, bay: soGon(H({ gio: 2.5, cong: 0 })) })), JSON.stringify({ luc: 'giờ 5 · cộng 115.000', bay: 'giờ 2,5 · cộng 0' }), 'S14d. hai ô lúc chốt / bây giờ');
  eq(JSON.stringify(chuDoi2({ lucChot: false, doi: ['giờ', 'lương'], bay: soGon(H()) })), JSON.stringify({ luc: 'không có dòng này', bay: 'HRM có giờ 5,75 · lương 115.000' }), 'S14e. dòng HRM mới sau chốt: hai ô'); }
// S14f (bảng ngày đã chốt theo bản vẽ): "Số đã chốt" = tiền HRM đích lúc chốt (lương theo giờ đích + cộng − trừ − phạt, không tính tiền ăn thông ca)
eq(tienDich({ hrm: { gio: 5, luong: 100000 }, web: { gio: 5, luong: 100000 }, dich: { gio: 5, cong: 99000, tru: 0, phat: 0 } }), 199000, 'S14f. giờ đích = giờ HRM: lương HRM + phiếu cộng đích');
eq(tienDich({ hrm: { gio: 0, luong: 0 }, web: { gio: 5, luong: 110000 }, dich: { gio: 5, cong: 0, tru: 0, phat: 0 } }), 110000, 'S14f. giờ đích = giờ web (máy bù giờ): lương web');
eq(tienDich({ hrm: { gio: 4, luong: 80000 }, web: { gio: 6, luong: 120000 }, dich: { gio: 5, cong: 0, tru: 0, phat: 200000 } }), -100000, 'S14f. giờ đích khác cả hai: theo đơn giá HRM, trừ phạt');
eq(tienDich({ hrm: { gio: 5, luong: 100000 }, web: null, dich: { gio: 0, cong: 0, tru: 0, phat: 0 } }), 0, 'S14f. đích không giờ (nghỉ / trả ngoài) → 0');
eq(tienDich(null), null, 'S14f. dòng không có số lúc chốt → null');

// S15. lịch sử xếp theo giờ rồi theo số; tiền HRM thực nhận của một số HRM
{ eq(lsNgay([{ id: 3, luc: '2026-12-12 08:00:00' }, { id: 2, luc: '2026-12-11 09:00:00' }, { id: 1, luc: '2026-12-11 09:00:00' }]).map((x) => x.id), [1, 2, 3], 'S15a. lsNgay xếp theo giờ rồi số');
  ok(tienHrm(HN({ phat: 200000 })) === '−200.000' && tienHrm(H()) === '115.000' && tienHrm(null) === '0' && J(lsNgay()) === '[]', `S15b. tienHrm (${tienHrm(HN({ phat: 200000 }))} · ${tienHrm(H())})`); }

console.log(hong.length ? `HỎNG ${hong.length}/${n} ý:\n  - ${hong.join('\n  - ')}` : `ĐẠT ${n}/${n} ý`);
process.exit(hong.length ? 1 : 0);

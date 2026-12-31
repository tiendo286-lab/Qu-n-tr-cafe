-- Bài thử tệp 370 (rà soát 31/12/2026 lần 9 + lần 10): app__hrm_nk_thang() thêm 'tinh_khop' = lần máy bấm Tính lại lương cuối cùng mà SAU đó máy lấy
--   file HRM khớp file trên web ("đã lưu số liệu mới" / "HRM không đổi so với bản đang lưu"; bỏ "tháng đã chốt bảng công — không ghi đè"); 'tinh', 'lay' giữ nguyên.
-- Chạy trên CSDL cục bộ (bản sao) sau khi chạy tệp 370, hoặc chạy thử trên máy chủ thật: dựng nhật ký giả ở tháng 2099-0x rồi RAISE 'REPORT>>' — tự hoàn tác.
do $test$
declare r jsonb; m jsonb; rep text[] := '{}'; bad int := 0;
  quyen_ok boolean;
begin
  insert into public.hrm_may_nk(luc, loai, thang, ghi) values
  -- 2099-01: Tính lại 07:00 · lưu mới 08:00 · HRM không đổi 09:00 · không ghi đè 10:00 · Tính lại 11:00 rồi lấy file hỏng (không có dòng lấy)
    ('2099-01-05 07:00:00', 'tinh_lai', '2099-01', 'Máy bấm Tính lại lương tháng 01/2099 trước khi lấy file.'),
    ('2099-01-05 08:00:00', 'lay_file', '2099-01', 'Lấy file HRM tháng 01/2099: đã lưu số liệu mới.'),
    ('2099-01-05 09:00:00', 'lay_file', '2099-01', 'Lấy file HRM tháng 01/2099: HRM không đổi so với bản đang lưu.'),
    ('2099-01-05 10:00:00', 'lay_file', '2099-01', 'Lấy file HRM tháng 01/2099: tháng đã chốt bảng công — không ghi đè.'),
    ('2099-01-05 11:00:00', 'tinh_lai', '2099-01', 'Máy bấm Tính lại lương tháng 01/2099 trước khi lấy file.'),
  -- 2099-02: có Tính lại mà chỉ lấy "không ghi đè" → tinh_khop null (khoá vẫn có — trang biết máy chủ mới)
    ('2099-02-05 07:00:00', 'tinh_lai', '2099-02', 'Máy bấm Tính lại lương tháng 02/2099 trước khi lấy file.'),
    ('2099-02-05 10:00:00', 'lay_file', '2099-02', 'Lấy file HRM tháng 02/2099: tháng đã chốt bảng công — không ghi đè.'),
  -- 2099-03 (rà soát lần 10 — tháng đã Chốt tháng): Tính lại + lưu ngày 02; máy lỗi ngày 03 (sổ máy, không ở đây); Chốt tháng; ngày 04 lấy "HRM không đổi"
  --   KHÔNG Tính lại (máy không tính lại tháng đã chốt) → tinh_khop vẫn là lần Tính lại ngày 02 (trước lúc lỗi) — trang không coi là đã thấy HRM sau lỗi
    ('2099-03-02 08:29:00', 'tinh_lai', '2099-03', 'Máy bấm Tính lại lương tháng 03/2099 trước khi lấy file.'),
    ('2099-03-02 08:31:00', 'lay_file', '2099-03', 'Lấy file HRM tháng 03/2099: đã lưu số liệu mới.'),
    ('2099-03-04 08:31:00', 'lay_file', '2099-03', 'Lấy file HRM tháng 03/2099: HRM không đổi so với bản đang lưu.'),
  -- 2099-04 (lý do lần 9): máy lỗi ngày 02 10:00; ngày 03 Tính lại + lấy "HRM không đổi" (tháng còn mở) → tinh_khop ngày 03; Chốt tháng; ngày 05 lấy
  --   "HRM không đổi" không Tính lại → vẫn ngày 03 (sau lúc lỗi — việc lỗi đã xong không đỏ lại sau Chốt tháng)
    ('2099-04-02 08:29:00', 'tinh_lai', '2099-04', 'Máy bấm Tính lại lương tháng 04/2099 trước khi lấy file.'),
    ('2099-04-02 08:31:00', 'lay_file', '2099-04', 'Lấy file HRM tháng 04/2099: đã lưu số liệu mới.'),
    ('2099-04-03 08:29:00', 'tinh_lai', '2099-04', 'Máy bấm Tính lại lương tháng 04/2099 trước khi lấy file.'),
    ('2099-04-03 08:31:00', 'lay_file', '2099-04', 'Lấy file HRM tháng 04/2099: HRM không đổi so với bản đang lưu.'),
    ('2099-04-05 08:31:00', 'lay_file', '2099-04', 'Lấy file HRM tháng 04/2099: HRM không đổi so với bản đang lưu.'),
  -- 2099-05: kết quả lạ ('xong' — tiện ích không biết) và ghi trống không phải lần lấy khớp; lỗi không phải lần lấy
    ('2099-05-01 07:00:00', 'tinh_lai', '2099-05', 'Máy bấm Tính lại lương tháng 05/2099 trước khi lấy file.'),
    ('2099-05-01 07:05:00', 'lay_file', '2099-05', 'Lấy file HRM tháng 05/2099: đã lưu số liệu mới.'),
    ('2099-05-02 07:00:00', 'tinh_lai', '2099-05', 'Máy bấm Tính lại lương tháng 05/2099 trước khi lấy file.'),
    ('2099-05-02 07:05:00', 'lay_file', '2099-05', 'Lấy file HRM tháng 05/2099: xong.'),
    ('2099-05-02 07:10:00', 'lay_file', '2099-05', null),
    ('2099-05-02 07:20:00', 'loi', '2099-05', 'Lỗi thử'),
  -- 2099-06: lấy khớp mà chưa có lần Tính lại nào (vd chỉ lấy lúc tháng đã chốt) → tinh_khop null
    ('2099-06-05 08:31:00', 'lay_file', '2099-06', 'Lấy file HRM tháng 06/2099: HRM không đổi so với bản đang lưu.');
  r := public.app__hrm_nk_thang();
  m := r->'2099-01';
  rep := rep || format('%s 1. đủ kiểu lấy + Tính lại sau lần lấy khớp cuối: tinh %s · lay %s · tinh_khop %s (lần Tính lại trước lần khớp 09:00) · không còn khoá lay_ghi',
    case when m->>'tinh' = '2099-01-05 11:00:00' and m->>'lay' = '2099-01-05 10:00:00' and m->>'tinh_khop' = '2099-01-05 07:00:00' and not (m ? 'lay_ghi')
      then 'ĐẠT' else 'LỖI' end, m->>'tinh', m->>'lay', m->>'tinh_khop');
  m := r->'2099-02';
  rep := rep || format('%s 2. chỉ có lần không ghi đè: lay %s · có khoá tinh_khop = null (%s)',
    case when m->>'lay' = '2099-02-05 10:00:00' and m ? 'tinh_khop' and jsonb_typeof(m->'tinh_khop') = 'null' then 'ĐẠT' else 'LỖI' end, m->>'lay', m->'tinh_khop');
  m := r->'2099-03';
  rep := rep || format('%s 3. tháng đã Chốt tháng, lấy "HRM không đổi" không Tính lại: tinh_khop vẫn %s (lần Tính lại trước lúc máy lỗi) · lay %s',
    case when m->>'tinh_khop' = '2099-03-02 08:29:00' and m->>'lay' = '2099-03-04 08:31:00' then 'ĐẠT' else 'LỖI' end, m->>'tinh_khop', m->>'lay');
  m := r->'2099-04';
  rep := rep || format('%s 4. Tính lại + lấy khớp sau lúc lỗi rồi Chốt tháng: tinh_khop %s (giữ sau Chốt tháng) · lay %s',
    case when m->>'tinh_khop' = '2099-04-03 08:29:00' and m->>'lay' = '2099-04-05 08:31:00' then 'ĐẠT' else 'LỖI' end, m->>'tinh_khop', m->>'lay');
  m := r->'2099-05';
  rep := rep || format('%s 5. kết quả lạ / ghi trống không tính là lấy khớp: tinh %s · lay %s · tinh_khop %s',
    case when m->>'tinh' = '2099-05-02 07:00:00' and m->>'lay' = '2099-05-02 07:10:00' and m->>'tinh_khop' = '2099-05-01 07:00:00' then 'ĐẠT' else 'LỖI' end,
    m->>'tinh', m->>'lay', m->>'tinh_khop');
  m := r->'2099-06';
  rep := rep || format('%s 6. lấy khớp mà chưa có lần Tính lại: tinh_khop = null (%s)',
    case when m ? 'tinh_khop' and jsonb_typeof(m->'tinh_khop') = 'null' then 'ĐẠT' else 'LỖI' end, m->'tinh_khop');
  -- 7. tháng thật: tinh_khop không muộn hơn tinh / lay; có tinh_khop thì sau nó có lần lấy khớp và không có lần Tính lại nào giữa nó với lần lấy khớp cuối
  select count(*) into bad from jsonb_each(r) e
   where e.key !~ '^2099-' and (coalesce(e.value->>'tinh_khop', '') > coalesce(e.value->>'tinh', '') or coalesce(e.value->>'tinh_khop', '') > coalesce(e.value->>'lay', '')
     or (e.value->>'tinh_khop' is not null and not exists (select 1 from public.hrm_may_nk n where n.thang = e.key and n.loai = 'lay_file' and n.luc >= e.value->>'tinh_khop'
           and (strpos(coalesce(n.ghi, ''), 'đã lưu số liệu mới') > 0 or strpos(coalesce(n.ghi, ''), 'HRM không đổi so với bản đang lưu') > 0))));
  rep := rep || format('%s 7. tháng thật (%s tháng): tinh_khop không muộn hơn tinh / lay, sau nó có lần lấy khớp (%s tháng sai)',
    case when bad = 0 then 'ĐẠT' else 'LỖI' end, (select count(*) from jsonb_each(r) e where e.key !~ '^2099-'), bad);
  rep := rep || (select coalesce(array_agg(format('   tháng %s: tinh %s · lay %s · tinh_khop %s', e.key, e.value->>'tinh', e.value->>'lay', e.value->>'tinh_khop') order by e.key), '{}')
                   from jsonb_each(r) e where e.key !~ '^2099-');
  -- 8. quyền: web (anon / authenticated) không gọi thẳng được hàm nội bộ
  quyen_ok := not has_function_privilege('anon', 'public.app__hrm_nk_thang()', 'execute')
              and not has_function_privilege('authenticated', 'public.app__hrm_nk_thang()', 'execute');
  rep := rep || format('%s 8. anon / authenticated không chạy được app__hrm_nk_thang', case when quyen_ok then 'ĐẠT' else 'LỖI' end);
  -- 9. sổ tệp đã chạy
  rep := rep || format('%s 9. sổ tệp đã ghi 370', case when exists (select 1 from public.app_migrations where file = '370_hrm_tinh_khop.sql') then 'ĐẠT' else 'LỖI' end);
  raise exception 'REPORT>> %', array_to_string(rep, E'\n');
end $test$;

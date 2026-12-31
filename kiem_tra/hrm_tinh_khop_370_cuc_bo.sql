-- Bài thử tệp 370 (rà soát 31/12/2026 lần 9 + 10 + 11): app__hrm_nk_thang() thêm 'tinh_khop' = lần máy bấm Tính lại lương cuối cùng mà SAU đó máy lấy
--   file HRM khớp file trên web ("đã lưu số liệu mới" / "HRM không đổi so với bản đang lưu"; bỏ "tháng đã chốt bảng công — không ghi đè") — chỉ khi file đang
--   lưu là file lần lấy khớp đó đã thấy (lưu không muộn hơn lần lấy khớp cuối) — và 'file_at' = giờ lưu file Báo cáo lương đang lưu; 'tinh', 'lay' giữ nguyên.
-- Chạy trên CSDL cục bộ (bản sao) sau khi chạy tệp 370, hoặc chạy thử trên máy chủ thật: dựng nhật ký + file giả ở tháng 2099-xx rồi RAISE 'REPORT>>' — tự hoàn tác.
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
    ('2099-06-05 08:31:00', 'lay_file', '2099-06', 'Lấy file HRM tháng 06/2099: HRM không đổi so với bản đang lưu.'),
  -- 2099-07 (rà soát lần 11): máy Tính lại 07:00 + lưu file 07:05; ngày 02 11:30 anh tải file tay lên (không có dòng nhật ký) → file lưu SAU lần lấy khớp cuối → null
    ('2099-07-01 07:00:00', 'tinh_lai', '2099-07', 'Máy bấm Tính lại lương tháng 07/2099 trước khi lấy file.'),
    ('2099-07-01 07:05:00', 'lay_file', '2099-07', 'Lấy file HRM tháng 07/2099: đã lưu số liệu mới.'),
  -- 2099-09 (lần 11): máy lưu file cùng giây với dòng "đã lưu" → vẫn là file lần lấy đó đã thấy
    ('2099-09-01 07:00:00', 'tinh_lai', '2099-09', 'Máy bấm Tính lại lương tháng 09/2099 trước khi lấy file.'),
    ('2099-09-01 07:05:00', 'lay_file', '2099-09', 'Lấy file HRM tháng 09/2099: đã lưu số liệu mới.'),
  -- 2099-10 (lần 11): có nhật ký mà web không còn file đang lưu → file_at / tinh_khop null
    ('2099-10-01 07:00:00', 'tinh_lai', '2099-10', 'Máy bấm Tính lại lương tháng 10/2099 trước khi lấy file.'),
    ('2099-10-01 07:05:00', 'lay_file', '2099-10', 'Lấy file HRM tháng 10/2099: đã lưu số liệu mới.');
  -- file Báo cáo lương đang lưu của các tháng giả (giờ lưu: máy lưu trước dòng nhật ký "đã lưu"; 07, 08 tải tay)
  insert into public.bc_hrm_file(month, loai, data, ten, n, at) values
    ('2099-01', 'luong', '{}'::jsonb, 'thử', 1, '2099-01-05 07:59:59'), ('2099-02', 'luong', '{}'::jsonb, 'thử', 1, '2099-02-05 07:00:30'),
    ('2099-03', 'luong', '{}'::jsonb, 'thử', 1, '2099-03-02 08:30:59'), ('2099-04', 'luong', '{}'::jsonb, 'thử', 1, '2099-04-02 08:30:59'),
    ('2099-05', 'luong', '{}'::jsonb, 'thử', 1, '2099-05-01 07:04:59'), ('2099-06', 'luong', '{}'::jsonb, 'thử', 1, '2099-06-01 08:00:00'),
    ('2099-07', 'luong', '{}'::jsonb, 'thử', 1, '2099-07-02 11:30:00'), ('2099-08', 'luong', '{}'::jsonb, 'thử', 1, '2099-08-01 09:00:00'),
    ('2099-09', 'luong', '{}'::jsonb, 'thử', 1, '2099-09-01 07:05:00'), ('2099-08', 'cc', '[]'::jsonb, 'thử', 1, '2099-08-02 09:00:00');
  r := public.app__hrm_nk_thang();
  m := r->'2099-01';
  rep := rep || format('%s 1. đủ kiểu lấy + Tính lại sau lần lấy khớp cuối: tinh %s · lay %s · tinh_khop %s (lần Tính lại trước lần khớp 09:00) · file_at %s · không còn khoá lay_ghi',
    case when m->>'tinh' = '2099-01-05 11:00:00' and m->>'lay' = '2099-01-05 10:00:00' and m->>'tinh_khop' = '2099-01-05 07:00:00' and m->>'file_at' = '2099-01-05 07:59:59'
      and not (m ? 'lay_ghi') then 'ĐẠT' else 'LỖI' end, m->>'tinh', m->>'lay', m->>'tinh_khop', m->>'file_at');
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
  m := r->'2099-07';
  rep := rep || format('%s 6b. file tải tay SAU lần lấy khớp cuối (lần 11): tinh_khop = null (%s) · file_at %s · tinh %s · lay %s giữ nguyên',
    case when m ? 'tinh_khop' and jsonb_typeof(m->'tinh_khop') = 'null' and m->>'file_at' = '2099-07-02 11:30:00' and m->>'tinh' = '2099-07-01 07:00:00'
      and m->>'lay' = '2099-07-01 07:05:00' then 'ĐẠT' else 'LỖI' end, m->'tinh_khop', m->>'file_at', m->>'tinh', m->>'lay');
  m := r->'2099-08';
  rep := rep || format('%s 6c. tháng chỉ có file (không nhật ký — vd quá 60 ngày): có mục, file_at %s (file Báo cáo lương, không lấy Bảng chấm công), tinh / lay / tinh_khop null',
    case when m is not null and m->>'file_at' = '2099-08-01 09:00:00' and m ? 'tinh_khop' and jsonb_typeof(m->'tinh_khop') = 'null'
      and jsonb_typeof(m->'tinh') = 'null' and jsonb_typeof(m->'lay') = 'null' then 'ĐẠT' else 'LỖI' end, m->>'file_at');
  m := r->'2099-09';
  rep := rep || format('%s 6d. máy lưu file cùng giây với dòng "đã lưu": tinh_khop %s · file_at %s',
    case when m->>'tinh_khop' = '2099-09-01 07:00:00' and m->>'file_at' = '2099-09-01 07:05:00' then 'ĐẠT' else 'LỖI' end, m->>'tinh_khop', m->>'file_at');
  m := r->'2099-10';
  rep := rep || format('%s 6e. có nhật ký mà không còn file đang lưu: file_at / tinh_khop null (%s / %s) · tinh %s',
    case when m ? 'file_at' and jsonb_typeof(m->'file_at') = 'null' and m ? 'tinh_khop' and jsonb_typeof(m->'tinh_khop') = 'null' and m->>'tinh' = '2099-10-01 07:00:00'
      then 'ĐẠT' else 'LỖI' end, m->'file_at', m->'tinh_khop', m->>'tinh');
  -- 7. tháng thật: tinh_khop không muộn hơn tinh / lay; có tinh_khop thì có file đang lưu, file lưu không muộn hơn một lần lấy khớp sau tinh_khop;
  --    file_at = giờ file Báo cáo lương đang lưu
  select count(*) into bad from jsonb_each(r) e
   where e.key !~ '^2099-' and (coalesce(e.value->>'tinh_khop', '') > coalesce(e.value->>'tinh', '') or coalesce(e.value->>'tinh_khop', '') > coalesce(e.value->>'lay', '')
     or coalesce(e.value->>'file_at', '') is distinct from coalesce((select f.at from public.bc_hrm_file f where f.month = e.key and f.loai = 'luong'), '')
     or (e.value->>'tinh_khop' is not null and not exists (select 1 from public.hrm_may_nk n where n.thang = e.key and n.loai = 'lay_file' and n.luc >= e.value->>'tinh_khop'
           and n.luc >= e.value->>'file_at'
           and (strpos(coalesce(n.ghi, ''), 'đã lưu số liệu mới') > 0 or strpos(coalesce(n.ghi, ''), 'HRM không đổi so với bản đang lưu') > 0))));
  rep := rep || format('%s 7. tháng thật (%s tháng): tinh_khop không muộn hơn tinh / lay, file đang lưu không muộn hơn lần lấy khớp sau nó, file_at đúng file đang lưu (%s tháng sai)',
    case when bad = 0 then 'ĐẠT' else 'LỖI' end, (select count(*) from jsonb_each(r) e where e.key !~ '^2099-'), bad);
  rep := rep || (select coalesce(array_agg(format('   tháng %s: tinh %s · lay %s · tinh_khop %s · file_at %s', e.key, e.value->>'tinh', e.value->>'lay', e.value->>'tinh_khop',
                   e.value->>'file_at') order by e.key), '{}') from jsonb_each(r) e where e.key !~ '^2099-');
  -- 8. quyền: web (anon / authenticated) không gọi thẳng được hàm nội bộ
  quyen_ok := not has_function_privilege('anon', 'public.app__hrm_nk_thang()', 'execute')
              and not has_function_privilege('authenticated', 'public.app__hrm_nk_thang()', 'execute');
  rep := rep || format('%s 8. anon / authenticated không chạy được app__hrm_nk_thang', case when quyen_ok then 'ĐẠT' else 'LỖI' end);
  -- 9. sổ tệp đã chạy
  rep := rep || format('%s 9. sổ tệp đã ghi 370', case when exists (select 1 from public.app_migrations where file = '370_hrm_tinh_khop.sql') then 'ĐẠT' else 'LỖI' end);
  raise exception 'REPORT>> %', array_to_string(rep, E'\n');
end $test$;

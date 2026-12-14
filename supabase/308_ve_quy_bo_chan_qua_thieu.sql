-- Tệp 308 — Phiếu Chuyển tiền về quỹ trong ca: BỎ chặn "số phiếu lớn hơn phần chuyển khoản còn thiếu của ca" (anh Tiến 14/12/2026: "vẫn cho rút bình thường"). VÙNG KHOÁ 1.
-- Vì sao: có ca tiền rút thật LỚN HƠN phần thiếu, vì trong ca còn tiền vào tài khoản chưa ghi (che bớt khoản rút) → phiếu đúng bị chặn.
-- Sau tệp này: số phiếu lớn hơn phần thiếu vẫn lưu được (web hỏi lại một câu); phần dư hiện là ca THỪA chuyển khoản, xử lý ở Xử lý lệch như mọi khoản thừa.
-- Vẫn giữ: ca không thiếu và ngân hàng không nhận âm thì không làm phiếu. Không đổi cách tính tiền của ca / tồn quỹ.
do $d308$ declare d text; n int;
  a text := $v$  if amt > rec then raise exception 'Số tiền phiếu (%) lớn hơn phần chuyển khoản còn thiếu của ca (%).', public.app__vnd(amt), public.app__vnd(rec); end if;$v$;
begin
  d := pg_get_functiondef('public.app_ca_ve_quy_save(bigint,jsonb)'::regprocedure);
  if position('bo_chan_308' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '308: app_ca_ve_quy_save đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, $v$  -- bo_chan_308 (anh Tiến 14/12): số phiếu lớn hơn phần thiếu vẫn cho lưu — phần dư thành ca thừa chuyển khoản (web hỏi lại trước khi gửi)$v$);
end $d308$;

insert into public.app_migrations(file) values ('308_ve_quy_bo_chan_qua_thieu.sql') on conflict (file) do nothing;

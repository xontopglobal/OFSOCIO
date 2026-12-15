-- Allow the admin role to invoke the existing, audited ad-review RPC.
-- Super admins are authorized by private.has_permission() regardless of explicit rows.
insert into public.role_permissions (role, permission)
values ('admin', 'ads.review')
on conflict (role, permission) do nothing;

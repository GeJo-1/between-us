select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename;

-- ===========================================================================
-- Ledge Desk: Fix Theo posts at about 1:30pm UK time instead of 7:45am (4 Dec)
--
-- Paste the whole file into the Supabase SQL editor and run it once. Safe to re-run.
--
-- Most viewers are in North America, where 7:45am UK is the middle of the night.
-- The job starts at 13:20 UK time (the video takes about 10 minutes to make) and is
-- set for both UTC hours that can be 13:20 in the UK; it goes ahead only when the UK
-- clock agrees, so nothing changes when the clocks go forward or back.
-- ===========================================================================

select cron.schedule('ledge-cartoon', '20 12,13 * * *',
  $j$select public.dispatch_workflow('cartoon.yml') where extract(hour from now() at time zone 'Europe/London') = 13$j$);

select jobname as "job", schedule as "runs at (UTC)" from cron.job
where jobname like 'ledge-%' order by jobname;

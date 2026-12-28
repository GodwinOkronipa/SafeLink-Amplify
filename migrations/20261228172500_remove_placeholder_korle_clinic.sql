-- 20261228172500_remove_placeholder_korle_clinic.sql
-- Removes the last remaining fictional placeholder clinic so 100% of listed Accra outlets are real public directory entries.
delete from public.business_providers where id = 'prov-korle-cardio';

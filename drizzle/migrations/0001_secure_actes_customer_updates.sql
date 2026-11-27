ALTER TABLE public.orders DROP CONSTRAINT orders_owner_id_fkey;
ALTER TABLE public.notifications DROP CONSTRAINT notifications_owner_id_fkey;
CREATE OR REPLACE FUNCTION public.protect_customer_order() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
IF auth.role() = 'authenticated' AND NOT public.has_role(auth.uid(), 'admin') THEN
IF TG_OP = 'INSERT' THEN
NEW.payload = NEW.payload || jsonb_build_object('status', 'created', 'needsPaymentFix', false, 'history', jsonb_build_array(jsonb_build_object('status','created','at',extract(epoch from now()) * 1000)));
ELSE
IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN RAISE EXCEPTION 'Ownership cannot change'; END IF;
NEW.payload = OLD.payload || jsonb_build_object('method',NEW.payload->'method','transferRef',NEW.payload->'transferRef','proofName',NEW.payload->'proofName','codConfirmed',NEW.payload->'codConfirmed','editNote',NEW.payload->'editNote');
END IF;
END IF;
RETURN NEW;
END $$;
CREATE TRIGGER protect_customer_order BEFORE INSERT OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.protect_customer_order();
BEGIN;

CREATE POLICY "Site admins can inspect private DXF file metadata"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'dxf-private'
  AND (SELECT public.is_site_admin())
  AND storage.allow_only_operation('object.get_authenticated_info')
);

COMMIT;

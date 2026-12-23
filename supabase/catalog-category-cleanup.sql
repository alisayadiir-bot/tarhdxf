-- Move only the reviewed products that still have their original category.
WITH moves(id, old_category, new_category) AS (
  VALUES
    ('laser-ghab-001', 'دکوراتیو و تابلو دیواری', 'قاب آینه'),
    ('laser-panel-001', 'پارتیشن و فضای باز', 'پنل'),
    ('laser-panel-002', 'پارتیشن و فضای باز', 'پنل'),
    ('dxf-7001', 'پارتیشن و فضای باز', 'پنل'),
    ('tdxf-0579', 'پارتیشن و فضای باز', 'پنل'),
    ('tdxf-0583', 'پارتیشن و فضای باز', 'پنل'),
    ('tdxf-0588', 'پارتیشن و فضای باز', 'پنل'),
    ('tdxf-0589', 'پارتیشن و فضای باز', 'پنل'),
    ('dxf-7003', 'درب و ست ورودی', 'پنجره'),
    ('dxf-7011', 'دکوراتیو و تابلو دیواری', 'چراغ و آباژور'),
    ('dxf-7012', 'دکوراتیو و تابلو دیواری', 'چراغ و آباژور'),
    ('dxf-7013', 'دکوراتیو و تابلو دیواری', 'چراغ و آباژور'),
    ('dxf-7014', 'دکوراتیو و تابلو دیواری', 'چراغ و آباژور'),
    ('dxf-7015', 'دکوراتیو و تابلو دیواری', 'چراغ و آباژور'),
    ('dxf-7016', 'دکوراتیو و تابلو دیواری', 'چراغ و آباژور'),
    ('dxf-8001', 'مبلمان و سازه فلزی', 'جعبه و هدیه'),
    ('dxf-8002', 'دکوراتیو و تابلو دیواری', 'ساعت'),
    ('dxf-8003', 'دکوراتیو و تابلو دیواری', 'جعبه و هدیه')
)
UPDATE public.products AS product
SET data = product.data || jsonb_build_object('category', moves.new_category)
  || CASE WHEN product.data->>'catalogName' = moves.old_category
    THEN jsonb_build_object('catalogName', moves.new_category)
    ELSE '{}'::jsonb
  END
FROM moves
WHERE product.id = moves.id
  AND product.data->>'category' = moves.old_category
RETURNING product.id, product.data->>'title' AS title, moves.new_category;

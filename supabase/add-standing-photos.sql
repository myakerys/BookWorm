-- Adds the "standing up" photo as the first picture of each magnetic bookmark.
-- Run this in Supabase → SQL Editor AFTER the new images are on GitHub.
-- Safe to run twice: it skips designs that already have the photo.
update public.designs
set images = array_prepend('assets/img/products/mag-' || id || '-stand.png', images)
where id in ('the-stranger', 'anne-of-green-gables', 'crime-and-punishment', 'laut-bercerita', 'cantik-itu-luka')
  and not ('assets/img/products/mag-' || id || '-stand.png' = any(images));

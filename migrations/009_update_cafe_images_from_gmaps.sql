-- ==============================================================================
-- Migration: 009_update_cafe_images_from_gmaps.sql
-- Description:
--   Widen public.cafes.image to TEXT and update all 12 Bandar Lampung / ITERA
--   cafes with their real place photo URLs verified from Google Maps.
-- ==============================================================================

BEGIN;

ALTER TABLE public.cafes
    ALTER COLUMN image TYPE TEXT;

UPDATE public.cafes
SET image = CASE id
    WHEN 'qalu-coffee' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLdoa-B9c3awczdYQZYT-R0HqKeW3Wf_R8JFcusYtbO9FVyWvbvzBPczSmm6ZZ3wmpDLm3Dws6w2Uvb30N8885tl18DDeOPj4Hb60gRDVeAPSms4_co7AU8JOEICVbPMZqRX0CaTZxGaoAMu=w408-h544-k-no'
    WHEN 'nuju-coffee-korpri' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLd_RbIofPjTrrL7IxWnDICQE3_wACAX7nXL2EzJaLHaHHzHFHYRGU7hyME9HHucGbUbu8cnc-RpPG47HWcD95g8ON7-gFSVaE6X5OqHV_HCkvsNfN8e8NgFdpFOWABF6rd6UPV6bdnTAx2X=w408-h544-k-no'
    WHEN 'adiksi-coffee-korpri' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLfZZcIJbBdiWO12FFRe2CNcN3I3CrYRN3Vb97KFJy2OgyvESamWgjPGikIZIsR--YLGhXYkwFk0COtDFVNacAye8GzbJYQDOyf9qWaI9g-DseP20QloiNUmXq8--_9Zk9ODojE8=w408-h272-k-no'
    WHEN 'tukamu-coffee-korpri' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLfDEjcVhmXH7fFSo0URlYyIYHtqSMg2yE9p5dRWeM0LTio-WMjkY41dUf7ZXGnJI54_C_raAMI8y7SXH66Sfz6d8sRTejLASQkGeFdkwEg9Ow7QpC97HaH1E-I1M_sHkdWp4l7MQw=w408-h408-k-no'
    WHEN 'toko-kopi-oma-way-halim' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLd0Rc9DBrOxz9blzVTedK1HY2nPAbnRjj9cfkT6mRcZd9LNhoh3axLWaNWQkIirmGMUqe5T8iQ1gC3A-FQ9qbtHgpq-ql26IeSX5JG5Zyu9zct4FX3_Pn0xtTd5w42bBHRficGcsms6bxM4=w408-h725-k-no'
    WHEN 'moore-coffee-pastry' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLfkDkKI4DOBoMlG1stzVT_MRI7g2bMo315AH9jUhG0l4q7iUnMEPf1JeCzIUK_SSBX5A86X8uDbYckEaFRSiwyjljgppdesDHt5xdmKEliyIBliqXaQncNWCGaAwEyDcxASa_79SQ=w408-h306-k-no'
    WHEN 'zozo-garden' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLfi22Sy5aRBm8CXWZrlf47PMQBVEczktFhz-JVrkybM07F_3kbeMTHp-fRKoXwNy2GvA5GORtDzHEZk3qEbmx6v9O-Nfhbdz9YqEYQ5-QhoXdjBanUqrvVykv-U1zqSCNQ10OqJ=w408-h544-k-no'
    WHEN 'nuju-coffee-hq' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLfbrOvwrCRLYLZRHcjcqXDgv0lj1U062nLq3W98efb3gLlkmrnK5Ny2Yb1wtRsx3JUcD3Lw4O3eL8rTsc42g9koFi-zFiVmZdmzHQgzQtr2_OIXBGEB0TkUtQ-XDcOiM9Hzi2ZM0XvdOQeA=w408-h612-k-no'
    WHEN 'els-coffee-house' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLf3rVTMX0vGUHnow0o0rGv7FPv5DAOzi0jO61OwnuG0M3W0JfpOUwVE9cbqNJGq_Mr_ubxYe-dkdOo1HLIi0xpSkb9lKX1iIfDIhmXBaFW9ja6VkcTLhAanTEvP8_jcfmor5EmHIg=w408-h306-k-no'
    WHEN 'hoffmann-lane' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLdERia77U7tEDAUbt-O3a3kjErWUyQIFaqGh64qd6TS15wlHrSeLq4aw_E806OETeQu2_CkVi1-psx7wQEZqrc0rV7wEjgNg2ChQjYwCLWKOCKCx2Y6GK7Wgnk3gXrGAddUi_T3oQdvDDBQ=w408-h509-k-no'
    WHEN 'doesoen-coffee' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLfa4Z3rL8rzxkH4THENT3YL23klfyjX5r1iWfL7G2y_oUb-vkZC7KtGgIEPOPu6T6vSkBmOLUDs7_LO6f2Cml3kT1ifBco4jnXz0HnEeOynO94l4bQ-uc9qiwqQi9riohZgCA2g7A=w408-h544-k-no'
    WHEN 'bun-kopi-kedaton' THEN 'https://lh3.googleusercontent.com/grass-cs/AABkmLcxR4oVwXasMrqtzqlM12DVe4Nilt7xTqXmnmSAt3A3uN0PFaHus3yoHwr_TdA3xI-GjpRL1gNnra24gRd-ccgPSrIgdQyguSK-uWGH4ONwqG7rygEvbk02848ru8EvCSVhICh8gpUjC19n=w408-h544-k-no'
    ELSE image
END,
updated_at = NOW()
WHERE id IN (
    'qalu-coffee',
    'nuju-coffee-korpri',
    'adiksi-coffee-korpri',
    'tukamu-coffee-korpri',
    'toko-kopi-oma-way-halim',
    'moore-coffee-pastry',
    'zozo-garden',
    'nuju-coffee-hq',
    'els-coffee-house',
    'hoffmann-lane',
    'doesoen-coffee',
    'bun-kopi-kedaton'
);

COMMIT;


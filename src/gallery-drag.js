// Only a bundled catalog slug can cross the gallery-to-canvas drag boundary.
export const GALLERY_DRAG_TYPE='application/x-groovy-catalog-site';
export const galleryTransfer=dt=>Array.from(dt?.types||[]).includes(GALLERY_DRAG_TYPE);

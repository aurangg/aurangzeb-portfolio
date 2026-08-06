export function prismicImageUrl(url, { width, quality = 70 } = {}) {
  const clean = url.split("?")[0];
  const params = new URLSearchParams({ auto: "format,compress", q: String(quality) });
  if (width) params.set("w", String(width));
  return `${clean}?${params.toString()}`;
}

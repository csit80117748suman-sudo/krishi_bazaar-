/**
 * Resolves full URL for product and profile images.
 * Works seamlessly whether backend returns full absolute URL or relative media path.
 */
export function getProductImageUrl(imagePath) {
  if (!imagePath || typeof imagePath !== "string") {
    return "/placeholder.png";
  }

  // If already absolute or blob / data URI
  if (
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://") ||
    imagePath.startsWith("blob:") ||
    imagePath.startsWith("data:")
  ) {
    return imagePath;
  }

  const apiBase = (process.env.REACT_APP_API_URL || "http://localhost:8000/api").replace(/\/api\/?$/, "");
  let cleanPath = imagePath.trim();
  if (!cleanPath.startsWith("/")) {
    cleanPath = `/${cleanPath}`;
  }

  // If path starts with /products/ instead of /media/products/
  if (!cleanPath.startsWith("/media/")) {
    cleanPath = `/media${cleanPath}`;
  }

  return `${apiBase}${cleanPath}`;
}

export function handleImageError(e) {
  if (e.target && e.target.src && !e.target.src.endsWith("/placeholder.png")) {
    e.target.src = "/placeholder.png";
  }
}

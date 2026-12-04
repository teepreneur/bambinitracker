/**
 * Request a smaller, WebP-encoded version of remote catalogue images.
 * Supabase Storage and Unsplash both accept resize params on the public URL,
 * which keeps list thumbnails cheap without changing the source asset.
 */
export function optimizedImageUrl(
    url: string | null | undefined,
    width: number,
    quality = 75
): string {
    if (!url) return '';

    const separator = url.includes('?') ? '&' : '?';

    if (url.includes('supabase.co/storage/v1/object/')) {
        return `${url}${separator}width=${width}&quality=${quality}&format=webp`;
    }

    if (url.includes('images.unsplash.com')) {
        return `${url}${separator}w=${width}&q=${quality}&fm=webp`;
    }

    return url;
}

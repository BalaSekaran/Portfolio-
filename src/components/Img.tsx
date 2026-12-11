import { getImage, srcSetOf, largest } from '../lib/images';

type Props = {
  k: string;
  alt: string;
  sizes?: string;
  eager?: boolean;
  className?: string;
};

/** Responsive WebP image with intrinsic dimensions so layout never shifts. */
export function Img({ k, alt, sizes = '100vw', eager = false, className }: Props) {
  const e = getImage(k);
  return (
    <img
      className={className}
      src={largest(e)}
      srcSet={srcSetOf(e)}
      sizes={sizes}
      width={e.width}
      height={e.height}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding={eager ? 'sync' : 'async'}
      {...(eager ? { fetchPriority: 'high' as const } : {})}
    />
  );
}

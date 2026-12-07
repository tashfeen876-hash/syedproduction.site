import type { Metadata } from 'next';
import { siteUrl } from '@/utils/whatsapp';
import { getPublishedGalleryPosts } from '@/utils/gallery';
import { settings } from '@/lib/data';
import GalleryGrid from '@/components/GalleryGrid';
import SiteFooter from '@/components/SiteFooter';
import JsonLd from '@/components/JsonLd';
import { pageBreadcrumb } from '@/utils/seo';

const { tag, title, description } = settings.sectionHeaders.gallery;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/portfolio' },
  openGraph: {
    type: 'website',
    url: `${siteUrl}/portfolio`,
    title: `${title} | Syed Production`,
    description,
    images: [{ url: '/images/og-image.jpg', width: 1200, height: 630, alt: `${title} - Syed Production` }],
  },
};

export const revalidate = 60;

export default async function PortfolioPage() {
  const galleryPosts = await getPublishedGalleryPosts();

  return (
    <>
      <JsonLd data={pageBreadcrumb(title, '/portfolio')} />
      <section className="page-hero">
        <div className="container">
          <p className="section-tag page-hero-tag">{tag}</p>
          <h1 className="page-hero-title">{title}</h1>
          <p className="page-hero-subtitle">{description}</p>
        </div>
      </section>

      <div className="section">
        <div className="container">
          <GalleryGrid posts={galleryPosts} />
        </div>
      </div>

      <SiteFooter />
    </>
  );
}

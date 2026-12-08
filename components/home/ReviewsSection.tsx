import Link from 'next/link';
import SectionHeader from '@/components/SectionHeader';
import GoogleReviews from '@/components/GoogleReviews';
import ReviewsGrid from '@/components/ReviewsGrid';

export default function ReviewsSection() {
  return (
    <section className="reviews section" id="reviews">
      <div className="container">
        <SectionHeader section="reviews" />
        <div className="reviews-widget reveal-up">
          <GoogleReviews fallback={<ReviewsGrid />} />
        </div>
        <div className="reviews-cta reveal-up">
          <Link href="/reviews" className="btn btn-outline">
            Read Genuine Client Reviews
          </Link>
        </div>
      </div>
    </section>
  );
}

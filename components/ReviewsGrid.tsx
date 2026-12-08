import { reviews } from '@/lib/data';

const STAR_PATH =
  'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z';

const CHECK_PATH = 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z';

function Stars({ rating }: { rating: number }) {
  return (
    <div className="review-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          viewBox="0 0 24 24"
          width="16"
          height="16"
          aria-hidden="true"
          style={{ opacity: star <= rating ? 1 : 0.25 }}
        >
          <path d={STAR_PATH} fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}

export default function ReviewsGrid() {
  return (
    <div className="reviews-grid-page">
      {reviews.map((review, index) => (
        <article className="review-card" key={`${review.name}-${index}`}>
          <div className="review-card-header">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="review-avatar"
              src={review.avatar}
              alt={review.name}
              width={48}
              height={48}
              loading="lazy"
              decoding="async"
            />
            <div>
              <div className="review-author">{review.name}</div>
              <div className="review-meta">
                <span>{review.city}</span>
                {review.verified && (
                  <span className="verified-badge">
                    <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
                      <path d={CHECK_PATH} fill="currentColor" />
                    </svg>
                    Verified
                  </span>
                )}
              </div>
            </div>
          </div>
          <Stars rating={review.rating} />
          <p className="review-text">{review.text}</p>
          <span className="review-service">{review.service}</span>
        </article>
      ))}
    </div>
  );
}

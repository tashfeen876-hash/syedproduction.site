'use client';

import { useCallback, useState } from 'react';
import { destinations, bookingDestinations } from '@/lib/data';
import type { Destination } from '@/types';
import { serviceEnquiry, whatsappUrl } from '@/utils/whatsapp';
import SpotlightSlider from '@/components/home/SpotlightSlider';
import DestinationModal from '@/components/DestinationModal';

/**
 * The Collection spotlight. Kept as its own island so it can sit directly
 * below the hero while the services grid stays further down the page.
 */
export default function CollectionSection() {
  const [openId, setOpenId] = useState<number | null>(null);
  const openService = useCallback((id: number) => setOpenId(id), []);
  const close = useCallback(() => setOpenId(null), []);

  const destination =
    openId === null ? null : (destinations.find((d) => d.id === openId) ?? null);

  const bookOnWhatsApp = useCallback((service: Destination) => {
    window.open(whatsappUrl(serviceEnquiry(service)), '_blank', 'noopener');
    setOpenId(null);
  }, []);

  return (
    <>
      <SpotlightSlider items={bookingDestinations} onOpen={openService} />
      <DestinationModal
        destination={destination}
        onClose={close}
        onBook={bookOnWhatsApp}
      />
    </>
  );
}

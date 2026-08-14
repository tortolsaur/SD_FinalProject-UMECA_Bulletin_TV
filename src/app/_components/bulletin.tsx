'use client';

/**
 * Bulletin Carousel Component
 * 
 * Displays bulletins in a vertical auto-scrolling carousel with an overview card.
 * Features:
 * - Auto-plays with 5-second intervals
 * - Vertical scrolling orientation
 * - Overview card showing all bulletins
 * - Individual cards for each bulletin with title, content, and timestamp
 * 
 * @component
 */

import Autoplay from "embla-carousel-autoplay";
import * as React from "react";
import type { UseEmblaCarouselType } from "embla-carousel-react";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";

type CarouselApi = UseEmblaCarouselType[1];

/**
 * Props for the CarouselOrientation component
 */
interface CarouselOrientationProps {
  bulletinData: {
    /** Unique identifier */
    Id: number;
    /** Bulletin title */
    Title: string;
    /** Bulletin content/body */
    Content: string;
    /** Publication date and time */
    DatePublished: string;
    /** Status code (1 = active) */
    Status: number;
  }[];
}

type BulletinItem = CarouselOrientationProps['bulletinData'][number];

type BulletinApiError = {
  errorType?: 'CS_API_UNREACHABLE' | 'CS_API_ERROR';
  error?: string;
};

/**
 * Bulletin carousel component with auto-play functionality
 */
export default function CarouselOrientation({ bulletinData }: CarouselOrientationProps) {
  const [api, setApi] = React.useState<CarouselApi>();
  const [displayBulletins, setDisplayBulletins] = React.useState<BulletinItem[]>(bulletinData);
  const refreshInProgressRef = React.useRef(false);
  const overviewDelayMs = 10000;
  const bulletinDelayMs = 30000;
  const delayBySlideRef = React.useRef<number[]>([]);
  const totalSlides = Math.max(1, displayBulletins.length + 1);
  delayBySlideRef.current = [overviewDelayMs, ...Array.from({ length: totalSlides - 1 }, () => bulletinDelayMs)];

  // Configure autoplay plugin
  const autoplayPlugin = React.useRef(
    Autoplay({ 
      delay: () => delayBySlideRef.current,
      stopOnInteraction: false, 
      stopOnMouseEnter: false,
      stopOnLastSnap: false
    })
  );

  const refreshBulletins = React.useCallback(async () => {
    if (refreshInProgressRef.current) {
      return;
    }

    refreshInProgressRef.current = true;

    try {
      const selectedSnap = api?.selectedScrollSnap() ?? 0;
      const response = await fetch('/api/bulletin', { cache: 'no-store' });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null) as BulletinApiError | null;
        const message = errorBody?.errorType === 'CS_API_UNREACHABLE'
          ? 'Cannot refresh: C# API server is unreachable.'
          : errorBody?.errorType === 'CS_API_ERROR'
            ? 'Cannot refresh: C# API returned an error.'
            : 'Cannot refresh: UI fetch failed.';
        console.error(message);
        return;
      }

      const nextData = await response.json();
      if (!Array.isArray(nextData)) {
        console.error('Cannot refresh: invalid bulletin payload received.');
        return;
      }

      setDisplayBulletins(nextData as BulletinItem[]);
      requestAnimationFrame(() => {
        const maxSnap = Math.max(0, nextData.length);
        api?.scrollTo(Math.min(selectedSnap, maxSnap), true);
      });
    } catch (error) {
      console.error('Cannot refresh: unexpected client refresh error.', error);
    } finally {
      refreshInProgressRef.current = false;
    }
  }, [api]);

  // Initialize autoplay when carousel API is ready
  React.useEffect(() => {
    if (!api) {
      return;
    }

    // Force start autoplay
    autoplayPlugin.current.play();
    
    console.log('✅ Carousel autoplay started - overview 10s, bulletin cards 30s');
  }, [api]);

  React.useEffect(() => {
    const onSoftRefresh = () => {
      void refreshBulletins();
    };

    window.addEventListener('bulletin-soft-refresh', onSoftRefresh as EventListener);
    return () => {
      window.removeEventListener('bulletin-soft-refresh', onSoftRefresh as EventListener);
    };
  }, [refreshBulletins]);


  return (
    <div className="w-full h-full flex items-center justify-center">
      <Carousel
        opts={{
          align: "start",
          loop: true,
          watchDrag: true
        }}
        plugins={[autoplayPlugin.current]}
        orientation="vertical"
        className="w-full max-h-full"
        setApi={setApi}
      >
        <CarouselContent className="h-[calc(100vh-300px)]">
          {/* Overview Card */}
          <CarouselItem className="basis-full">
            <div
              className="flex flex-col w-[96%] h-full px-6 py-8 mx-auto border-1 border-t-4 border-white/35 border-t-[#dc3938] bg-white/12 rounded-xl backdrop-blur-xl shadow-2xl overflow-visible"
            >
              <div className="font-bold text-7xl text-white mb-6 flex-shrink-0 leading-[1.2] pb-3 drop-shadow-lg">
                Bulletin Overview
              </div>
              <div className="text-white text-2xl flex-1 overflow-y-auto drop-shadow-md">
                <p className="mb-4 text-3xl font-bold drop-shadow-lg">Total Bulletins: {displayBulletins?.length || 0}</p>
                <div className="space-y-3">
                  {displayBulletins?.length > 0 && displayBulletins.map((item, index) => (
                    <div key={index} className="border-l-4 border-white/50 pl-4 py-2 bg-white/10 rounded-r">
                      <div className="font-bold text-3xl mb-1 text-white drop-shadow-lg">{item.Title}</div>
                      <div className="text-xl text-white font-medium drop-shadow-md">
                        Published: {new Date(item.DatePublished).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric',
                          hour: '2-digit', 
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CarouselItem>
          
          {/* Individual Bulletin Cards */}
          {displayBulletins?.length>0 &&displayBulletins.map((item, index) => (
            <CarouselItem key={index} className="basis-full">
                  <div
                    className="flex flex-col w-[96%] h-full px-6 py-8 mx-auto border-1 border-t-4 border-white/35 border-t-[#dc3938] bg-white/12 rounded-xl backdrop-blur-xl shadow-2xl overflow-visible"
                  >
                    <div className="flex items-start justify-between mb-4 flex-shrink-0">
                      <div className="font-bold text-7xl text-white line-clamp-2 leading-[1.2] pb-3 flex-1 drop-shadow-lg">{item.Title}</div>
                      <div className="text-white text-lg font-medium ml-4 mt-2 whitespace-nowrap drop-shadow-lg">
                        {new Date(item.DatePublished).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric' 
                        })}
                        <br />
                        {new Date(item.DatePublished).toLocaleTimeString('en-US', { 
                          hour: '2-digit', 
                          minute: '2-digit',
                          hour12: true 
                        })}
                      </div>
                    </div>
                    <div className="text-gray-200 text-2xl flex-1 overflow-hidden line-clamp-[10] drop-shadow-md">
                      {item.Content}
                    </div>
                  </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </div>
  )
}
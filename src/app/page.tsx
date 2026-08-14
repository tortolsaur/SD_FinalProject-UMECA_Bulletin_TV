/**
 * Home Page Component
 * 
 * Fetches and displays bulletins from the API in a carousel format.
 * Handles loading states and error conditions.
 * 
 * @page
 */

import CarouselOrientation from "./_components/bulletin";
import { headers } from 'next/headers';

/**
 * Bulletin data type from API
 */
type BulletinData = {
  Id: number;
  Title: string;
  Status: number;
  Content: string;
  DatePublished: string;
}[];

type BulletinApiError = {
  errorType?: 'CS_API_UNREACHABLE' | 'CS_API_ERROR';
  error?: string;
  details?: string;
  status?: number;
};

/**
 * Main page component - fetches and displays bulletin carousel
 */
export default async function Page() {
  try {
    // Build base URL from current request host to avoid hardcoded port issues
    const headerStore = await headers();
    const host = headerStore.get('host');
    const forwardedProto = headerStore.get('x-forwarded-proto');
    const proto = forwardedProto || 'http';
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || (host ? `${proto}://${host}` : 'http://localhost:3000');
    
    // Fetch bulletins from API (no caching for real-time updates)
    const bulletin = await fetch(`${baseUrl}/api/bulletin`, {
      cache: 'no-store'
    });

    if (!bulletin.ok) {
      const errorBody = await bulletin.json().catch(() => null) as BulletinApiError | null;

      if (errorBody?.errorType === 'CS_API_UNREACHABLE') {
        return (
          <div className="text-white text-center mt-10 text-2xl drop-shadow-lg">
            Cannot reach the C# backend server. Please start the API service.
          </div>
        );
      }

      if (errorBody?.errorType === 'CS_API_ERROR') {
        return (
          <div className="text-white text-center mt-10 text-2xl drop-shadow-lg">
            The C# backend returned an error. Please check the API server logs.
          </div>
        );
      }

      return (
        <div className="text-white text-center mt-10 text-2xl drop-shadow-lg">
          UI fetch failed while loading bulletin data.
        </div>
      );
    }
    
    const data = await bulletin.json() as BulletinData;
    
    // Debug logging for development
    console.log('📊 Fetched data:', data);
    console.log('📊 Data length:', data?.length);
    console.log('📊 First item:', data?.[0]);
    
    // Handle empty bulletin list
    if (!data || data.length <= 0) {
      return (
        <div className="text-white text-center mt-10 text-2xl drop-shadow-lg">
          No bulletins available
        </div>
      );
    } 
    
    return <CarouselOrientation bulletinData={data} />;
    
  } catch (error) {
    console.error('❌ Error fetching bulletins:', error);
    return (
      <div className="text-white text-center mt-10 text-2xl drop-shadow-lg">
        UI fetch failed while loading bulletin data.
      </div>
    );
  }
}

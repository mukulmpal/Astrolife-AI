'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { DirectionALanding } from '@/components/landing/direction-a';

export default function Home() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    try {
      const supabase = createClient();
      supabase.auth.getUser().then((result: { data: { user: User | null } }) => {
        const { data } = result;
        if (data.user) {
          setIsLoggedIn(true);
        }
      });
    } catch {
      // ignore
    }
  }, []);

  return (
    <DirectionALanding
      showTestimonials
      onGetStarted={() => router.push(isLoggedIn ? '/dashboard/kundli' : '/auth/signup')}
      onSignIn={() => router.push(isLoggedIn ? '/dashboard' : '/login')}
    />
  );
}

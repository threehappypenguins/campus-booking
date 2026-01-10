'use client';

import { MapPin, Lightning, MapTrifold, SquaresFour } from "phosphor-react"


export default function Home() {
  return (
    <main
      className="min-h-screen flex items-center justify-center px-6"
      style={{
        backgroundColor: 'var(--color-bg-muted)', // outer background
        color: 'var(--color-bg)',                 // default text color inside card
      }}
    >
      {/* Inner block */}
      <div
        className="w-full max-w-md mx-auto text-center p-10 space-y-10"
        style={{
          backgroundColor: 'var(--color-primary)', // solid NSCC blue
        }}
      >
        {/* Top icon */}
        <div className="flex justify-center mb-2">
          <div
            className="p-4 rounded-2xl shadow-lg flex items-center justify-center"
            style={{
              backgroundColor: 'var(--color-bg)',          // white square
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',     // soft shadow
            }}
          >
            <MapPin
              size={40}
              weight="bold"
              color="var(--color-primary)"                  // blue stroke
            />
          </div>

        </div>

        {/* App name + tagline */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-white">RoomFlow</h1>
          <p className="text-base text-white/80">
            Find and book spaces at NSCC
          </p>
        </div>

        {/* Feature list */}
        <div className="space-y-6 text-left">
          <Feature
            icon={
              <Lightning
                size={28}
                weight="bold"
                color="var(--color-bg-muted)"
              />
            }

            title="Quick Booking"
            description="Find and reserve rooms or desks in under 30 seconds"
          />
          <Feature
            icon={
              <MapTrifold
                size={28}
                weight="bold"
                color="var(--color-bg-muted)"
              />
            }
            title="Interactive Map"
            description="See real-time availability across all NSCC campuses"
          />
          <Feature
            icon={
              <SquaresFour
                size={28}
                weight="bold"
                color="var(--color-bg-muted)"
              />
            }
            title="Flexible Options"
            description="Book study rooms, computer desks, or quiet spaces"
          />
        </div>

        {/* CTA */}
        <div className="pt-4">
          <a
  href="/login"
  className="w-full font-semibold py-3 rounded-xl transition text-center block hover:shadow-lg hover:scale-[1.02]"
  style={{
    backgroundColor: 'var(--color-bg)',
    color: 'var(--color-primary)',
  }}
>
  Get Started
</a>



          <p className="mt-3 text-sm text-white/80">
            Login with your student credentials
          </p>
        </div>
      </div>
    </main>
  );
}

// Reusable feature component
function Feature({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-4">
      {/* Icon badge */}
      <div
        className="p-3 rounded-xl shadow-md flex items-center justify-center"
        style={{
          backgroundColor: 'var(--color-accent)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
        }}
      >
        {icon}
      </div>

      <div>
        <h3 className="text-base font-semibold text-white">{title}</h3>
        <p className="text-sm text-white/80">{description}</p>
      </div>
    </div>
  );
}
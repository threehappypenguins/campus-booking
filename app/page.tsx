'use client';

//some phosphor icons used on this landing page
import { MapPin, Lightning, MapTrifold, SquaresFour } from "phosphor-react"

export default function Home() {
  return (
    <main
      className="min-h-screen md:flex md:items-center md:justify-center"
      style={{
        backgroundColor: 'var(--color-primary)',
      }}
    >
      {/* Inner block */}
      <div
        className="min-h-screen w-full md:max-w-4xl md:mx-auto text-center p-8 md:p-12 md:space-y-10 flex flex-col md:justify-center"
        // style={{
        //   backgroundColor: 'var(--color-primary)',
        // }}
      >
        {/* Top icon */}
        <div className="flex justify-center pt-8 pb-4 md:pt-0 md:pb-0">
          <div
            className="p-4 rounded-2xl shadow-lg flex items-center justify-center"
            style={{
              backgroundColor: 'var(--color-bg)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            }}
          >
            <MapPin
              size={40}
              weight="bold"
              color="var(--color-primary)"
            />
          </div>
        </div>

        {/* App name + tagline */}
        <div className="space-y-2 pb-4 md:pb-0">
          <h1 className="text-4xl md:text-5xl font-bold text-white">RoomFlow</h1>
          <p className="text-base md:text-lg text-white/80">
            Find and book spaces at NSCC
          </p>
        </div>

        {/* Feature list */}
        <div className="space-y-6 text-left max-w-2xl mx-auto w-full flex-grow flex flex-col justify-center md:flex-grow-0">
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
        <div className="pt-4 pb-8 md:pb-0 max-w-md mx-auto w-full">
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
        className="p-3 rounded-xl shadow-md flex items-center justify-center flex-shrink-0"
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
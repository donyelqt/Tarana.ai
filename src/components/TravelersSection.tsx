import Image from "next/image";
import { barkadas, couples, family, solo_travel } from "../../public";

interface TravelerType {
  title: string;
  description: string;
  image: string;
  alt: string;
  objectPosition?: string;
}

const TRAVELERS: TravelerType[] = [
  {
    title: "Solo Traveler",
    description:
      "Go at your own pace and discover hidden gems, peaceful trails, and cozy cafés — all tailored to your vibe.",
    image: solo_travel,
    alt: "A traveler in a patterned jacket pauses beside a tree-lined road.",
  },
  {
    title: "Families",
    description:
      "Kid-friendly activities, safety-first recommendations, and flexible schedules perfect for family bonding.",
    image: family,
    alt: "A family smiling together among tall pine trees.",
    objectPosition: "50% 20%",
  },
  {
    title: "Couples",
    description:
      "From scenic walks to hidden date spots, Tarana.ai takes care of the route so you can focus on each other.",
    image: couples,
    alt: "A couple standing close with misty mountains behind them.",
  },
  {
    title: "Barkadas",
    description:
      "Whether it's food trips or thrill spots, Tarana.ai keeps your crew in sync. Real-time updates, shared plans, zero chaos.",
    image: barkadas,
    alt: "Three friends sitting together on a green hillside.",
  },
];

const TravelersSection = ({ id }: { id?: string }) => {
  const headingId = `${id ?? "travelers"}-heading`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="bg-white px-4 py-20 sm:px-6 md:py-24 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 flex flex-col gap-6 md:mb-16 md:flex-row md:items-end md:justify-between md:gap-12">
          <div>
            <p className="mb-4 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-blue-600">
              <span className="h-px w-8 bg-blue-600/30" aria-hidden="true" />
              Travel styles
            </p>
            <h2
              id={headingId}
              className="max-w-xl text-balance text-4xl font-medium leading-[1.05] tracking-[-0.02em] text-gray-900 md:text-5xl"
            >
              Perfect for{" "}
              <span className="bg-gradient-to-b from-blue-700 to-blue-500 bg-clip-text text-transparent">
                all travelers
              </span>
            </h2>
          </div>
          <p className="max-w-xs text-[15px] leading-relaxed text-gray-500 md:pb-1">
            Four ways to explore Baguio. Each itinerary is shaped around who
            you&apos;re with.
          </p>
        </div>

        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-8">
          {TRAVELERS.map((traveler, index) => (
            <article
              key={traveler.title}
              aria-labelledby={`${headingId}-${index}`}
              className="group"
            >
              <div className="relative aspect-square overflow-hidden rounded-3xl bg-gray-100 ring-1 ring-gray-900/5">
                <Image
                  src={traveler.image}
                  alt={traveler.alt}
                  fill
                  sizes="(min-width: 1280px) 300px, (min-width: 1024px) 23vw, (min-width: 640px) 46vw, calc(100vw - 2rem)"
                  className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.03] motion-reduce:transition-none"
                  style={
                    traveler.objectPosition
                      ? { objectPosition: traveler.objectPosition }
                      : undefined
                  }
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-gray-950/80 via-gray-950/25 to-transparent forced-colors:hidden"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 forced-colors:bg-white sm:p-6">
                  <p
                    className="text-[10px] font-medium uppercase tracking-[0.24em] text-white/70"
                    aria-hidden="true"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3
                    id={`${headingId}-${index}`}
                    className="mt-1.5 text-xl font-medium leading-none tracking-[-0.015em] text-white sm:text-2xl"
                  >
                    {traveler.title}
                  </h3>
                </div>
              </div>
              <p className="mt-5 text-pretty text-sm leading-relaxed text-gray-600">
                {traveler.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TravelersSection;

import { Card, CardContent } from "@/components/ui/card";

interface StatTilesProps {
  followers: number;
  following: number;
  nonFollowers: number;
  fans: number;
}

export function StatTiles({
  followers,
  following,
  nonFollowers,
  fans,
}: StatTilesProps) {
  const stats = [
    { label: "Followers", value: followers },
    { label: "Following", value: following },
    { label: "Non-followers", value: nonFollowers, highlight: true },
    { label: "Fans", value: fans },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label}>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {stat.label}
            </p>
            <p
              className={
                stat.highlight
                  ? "mt-1 text-2xl font-semibold tabular-nums tracking-tight text-indigo-600 dark:text-indigo-400"
                  : "mt-1 text-2xl font-semibold tabular-nums tracking-tight text-zinc-950 dark:text-zinc-50"
              }
            >
              {stat.value.toLocaleString()}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

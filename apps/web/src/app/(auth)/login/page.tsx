import AuthScreens from "@/components/auth-screens";
import StatisticCard from "@/components/dataUI/statistic-card";
import { ChartBarMultiple } from "@/components/dataUI/bar-chart";
import { ChartPieDonutText } from "@/components/dataUI/pie-chart";
import {
  CalendarDays,
  Dumbbell,
  ChartSpline,
  HandHeart,
  Tickets,
  Trophy,
  Users,
} from "@/components/ui/icons";
import { redirect } from "next/navigation";

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function hasUnauthorizedSignupParam(params: Record<string, string | string[] | undefined>) {
  const keys = ["error", "error_description", "message", "code"] as const;
  const values = keys
    .map((key) => params[key])
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());

  return values.some((value) => value.includes("unauthorized_signup"));
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  if (hasUnauthorizedSignupParam(params)) {
    redirect("/unauthorized" as never);
  }

  return (
     <div className="bg-background relative flex min-h-svh flex-col items-center justify-center gap-6 overflow-hidden p-6 md:p-10">
      <div className="pointer-events-auto absolute left-0 top-0 w-52.5 -translate-x-1/2 -translate-y-1/2 -rotate-1 transition-transform duration-500 ease-out hover:translate-x-0 hover:translate-y-0 hover:rotate-0 md:top-10 md:-translate-x-1/4 md:translate-y-0">
        <StatisticCard
          icon={<Users className="size-4" />}
          value="1,284"
          title="Active members"
          changePercentage="+7.4%"
          className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
        />
      </div>
      <div className="pointer-events-auto absolute right-0 top-0 w-52.5 translate-x-1/2 -translate-y-1/2 rotate-1 transition-transform duration-500 ease-out hover:translate-x-0 hover:translate-y-0 hover:rotate-0 md:top-8 md:translate-x-1/4 md:translate-y-0">
        <StatisticCard
          icon={<Tickets className="size-4" />}
          value="$42.8k"
          title="Ticket sales"
          changePercentage="+12.1%"
          className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
        />
      </div>
      <div className="pointer-events-auto absolute left-1/4 -top-6 hidden w-52.5 -translate-x-1/2 -rotate-2 transition-transform duration-500 ease-out hover:translate-y-2 hover:rotate-0 lg:block">
        <StatisticCard
          icon={<Dumbbell className="size-4" />}
          value="24.6 hrs"
          title="Training load"
          changePercentage="+3.2%"
          className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
        />
      </div>
      <div className="pointer-events-auto absolute right-1/4 -top-6 hidden w-52.5 translate-x-1/2 rotate-2 transition-transform duration-500 ease-out hover:translate-y-2 hover:rotate-0 lg:block">
        <StatisticCard
          icon={<CalendarDays className="size-4" />}
          value="18"
          title="Club events"
          changePercentage="+2 new"
          className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
        />
      </div>
      <div className="pointer-events-auto absolute bottom-0 left-0 w-52.5 -translate-x-1/3 translate-y-1/3 -rotate-2 transition-transform duration-500 ease-out hover:translate-x-0 hover:rotate-0 md:bottom-40 md:left-0 md:-translate-x-1/4 md:translate-y-0">
        <StatisticCard
          icon={<HandHeart className="size-4" />}
          value="312"
          title="Volunteer hours"
          changePercentage="+14.8%"
          className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
        />
      </div>
      <div className="pointer-events-auto absolute -bottom-16 left-1/4 hidden w-52.5 -translate-x-1/2 rotate-5 transition-transform duration-500 ease-out hover:-translate-y-4 hover:rotate-0 lg:block">
        <StatisticCard
          icon={<Users className="size-4" />}
          value="86%"
          title="Facility usage"
          changePercentage="+5.6%"
          className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
        />
      </div>
      <div className="pointer-events-auto absolute bottom-0 right-0 w-52.5 translate-x-1/3 translate-y-1/3 -rotate-2 transition-transform duration-500 ease-out hover:translate-x-0 hover:rotate-0 md:bottom-40 md:right-0 md:translate-x-1/4 md:translate-y-0">
        <StatisticCard
          icon={<Tickets className="size-4" />}
          value="9"
          title="Active sponsors"
          changePercentage="+3 pending"
          className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
        />
      </div>
      <div className="pointer-events-auto absolute -bottom-6 right-1/4 hidden w-52.5 translate-x-1/2 rotate-1 transition-transform duration-500 ease-out hover:-translate-y-3 hover:rotate-0 lg:block">
        <StatisticCard
          icon={<Trophy className="size-4" />}
          value="73%"
          title="Match win rate"
          changePercentage="+4.1%"
          className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
        />
      </div>
      <div className="pointer-events-auto absolute left-0 top-1/2 hidden w-65 -translate-x-1/4 -translate-y-1/2 rotate-1 transition-transform duration-500 ease-out hover:translate-x-0 hover:rotate-0 lg:block">
        <div className="scale-[0.72] origin-top-left">
          <ChartPieDonutText
            chartId="login-growth-channels"
            title="Growth Channels"
            subtitle="Last 90 days"
            data={[
              { name: "Referrals", value: 380, color: "var(--chart-1)" },
              { name: "Events", value: 290, color: "var(--chart-2)" },
              { name: "Social", value: 210, color: "var(--chart-3)" },
              { name: "Partnerships", value: 160, color: "var(--chart-4)" },
              { name: "Walk-ins", value: 110, color: "var(--chart-5)" },
            ]}
            footerTrend="Referrals drive the biggest lift"
            footerNote="Member acquisition is diverse and expanding"
            totalLabel="New Members"
          />
        </div>
      </div>
      <div className="pointer-events-auto absolute right-0 top-1/2 hidden w-70 translate-x-1/4 -translate-y-1/2 -rotate-1 transition-transform duration-500 ease-out hover:translate-x-0 hover:rotate-0 lg:block">
        <div className="scale-[0.68] origin-top-right">
          <ChartBarMultiple
            chartId="login-club-growth"
            title="Club Growth"
            subtitle="Last 6 months"
            data={[
              { month: "Jan", members: 48, attendance: 132 },
              { month: "Feb", members: 62, attendance: 148 },
              { month: "Mar", members: 79, attendance: 171 },
              { month: "Apr", members: 101, attendance: 196 },
              { month: "May", members: 124, attendance: 221 },
              { month: "Jun", members: 147, attendance: 249 },
            ]}
            series={[
              {
                key: "members",
                label: "New Members",
                color: "var(--chart-1)",
              },
              {
                key: "attendance",
                label: "Event Attendance",
                color: "var(--chart-2)",
              },
            ]}
            xKey="month"
            footerTrend="Momentum is building across the club"
            footerNote="Membership and attendance are growing together"
          />
        </div>
      </div>
  <AuthScreens />
    </div>
  )
}

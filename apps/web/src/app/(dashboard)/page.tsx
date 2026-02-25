import StatisticCard from "@/components/dataUI/statistic-card"
import { ChartBarMultiple } from "@/components/dataUI/bar-chart"
import { ChartPieDonutText } from "@/components/dataUI/pie-chart"
import { HandHeart, Tickets, Trophy, Users } from "@/components/ui/icons"
import { SidebarInset } from "@/components/ui/sidebar"

export default async function Home() {
  return (
    <SidebarInset>
      <div className="flex flex-1 flex-col">
        <div className="@container/main flex flex-1 flex-col gap-2">
          <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
            <div className="grid grid-cols-1 gap-4 px-4 md:grid-cols-2 xl:grid-cols-4 lg:px-6">
              <StatisticCard
                icon={<Users className="size-4" />}
                value="$1,250.00"
                title="Total Revenue"
                changePercentage="+12.5%"
                className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
              />
              <StatisticCard
                icon={<Tickets className="size-4" />}
                value="1,234"
                title="New Customers"
                changePercentage="-20%"
                className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
              />
              <StatisticCard
                icon={<HandHeart className="size-4" />}
                value="45,678"
                title="Active Accounts"
                changePercentage="+12.5%"
                className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
              />
              <StatisticCard
                icon={<Trophy className="size-4" />}
                value="4.5%"
                title="Growth Rate"
                changePercentage="+4.5%"
                className="rounded-3xl border border-foreground/10 bg-background shadow-[0_14px_34px_-28px_rgba(0,0,0,0.4)]"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 px-4 lg:grid-cols-3 lg:px-6">
              <ChartBarMultiple
                chartId="dashboard-total-visitors"
                title="Total Visitors"
                subtitle="Total for the last 3 months"
                data={[
                  { month: "Apr", members: 242, attendance: 260 },
                  { month: "May", members: 383, attendance: 420 },
                  { month: "Jun", members: 446, attendance: 400 },
                ]}
                series={[
                  {
                    key: "members",
                    label: "Desktop",
                    color: "var(--chart-1)",
                  },
                  {
                    key: "attendance",
                    label: "Mobile",
                    color: "var(--chart-2)",
                  },
                ]}
                xKey="month"
                footerTrend="Steady performance increase"
                footerNote="Meets growth projections"
                className="lg:col-span-2"
              />
              <div className="flex flex-col gap-4">
                <ChartPieDonutText
                  chartId="dashboard-traffic-source-split"
                  title="Traffic Source Split"
                  subtitle="Last 3 months"
                  data={[
                    { name: "Referrals", value: 380, color: "var(--chart-1)" },
                    { name: "Events", value: 290, color: "var(--chart-2)" },
                    { name: "Social", value: 210, color: "var(--chart-3)" },
                    { name: "Partnerships", value: 160, color: "var(--chart-4)" },
                    { name: "Walk-ins", value: 110, color: "var(--chart-5)" },
                  ]}
                  footerNeeded={false}
                  totalLabel="Visitors"
                />
                <ChartPieDonutText
                  chartId="dashboard-engagement-split"
                  title="Engagement Split"
                  subtitle="Last 3 months"
                  data={[
                    { name: "Events", value: 340, color: "var(--chart-2)" },
                    { name: "Workshops", value: 260, color: "var(--chart-3)" },
                    { name: "Social", value: 220, color: "var(--chart-4)" },
                    { name: "Competitions", value: 140, color: "var(--chart-5)" },
                  ]}
                  footerNeeded={false}
                  footerTrend="Event activity leads engagement"
                  footerNote="Workshops and social initiatives are close behind"
                  totalLabel="Engagements"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </SidebarInset>
  )
}

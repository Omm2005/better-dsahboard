"use client"

import { TrendingUp } from "@/components/ui/icons"
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

export const description = "A multiple bar chart"

type BarSeries = {
  key: string
  label: string
  color: string
}

type ChartBarMultipleProps = {
  title?: string
  subtitle?: string
  data?: Array<Record<string, number | string>>
  series?: BarSeries[]
  xKey?: string
  footerTrend?: string
  footerNote?: string
  className?: string
  barRadius?: number
  chartId?: string
}

const defaultData = [
  { month: "Jan", members: 42, attendance: 120 },
  { month: "Feb", members: 58, attendance: 142 },
  { month: "Mar", members: 76, attendance: 165 },
  { month: "Apr", members: 95, attendance: 188 },
  { month: "May", members: 121, attendance: 210 },
  { month: "Jun", members: 144, attendance: 238 },
]

const defaultSeries: BarSeries[] = [
  { key: "members", label: "New Members", color: "var(--chart-1)" },
  { key: "attendance", label: "Event Attendance", color: "var(--chart-2)" },
]

export function ChartBarMultiple({
  title = "Club Growth - Membership & Attendance",
  subtitle = "Last 6 months",
  data = defaultData,
  series = defaultSeries,
  xKey = "month",
  footerTrend = "Growing steadily month over month",
  footerNote = "Membership and event attendance are rising together",
  className,
  barRadius = 6,
  chartId,
}: ChartBarMultipleProps) {
  const chartConfig = series.reduce((acc, item) => {
    acc[item.key] = { label: item.label, color: item.color }
    return acc
  }, {} as ChartConfig)

  return (
    <Card className={`rounded-3xl overflow-hidden ${className ?? ""}`.trim()}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer id={chartId} config={chartConfig}>
          <BarChart accessibilityLayer data={data}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey={xKey}
              tickLine={false}
              tickMargin={10}
              axisLine={false}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dashed" />}
            />
            {series.map((item) => (
              <Bar
                key={item.key}
                dataKey={item.key}
                fill={`var(--color-${item.key})`}
                radius={barRadius}
              />
            ))}
          </BarChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="flex-col items-start gap-2 text-sm">
        <div className="flex gap-2 leading-none font-medium">
          {footerTrend} <TrendingUp className="h-4 w-4" />
        </div>
        <div className="text-muted-foreground leading-none">
          {footerNote}
        </div>
      </CardFooter>
    </Card>
  )
}

"use client"

import * as React from "react"
import { TrendingUp } from "@/components/ui/icons"
import { Label, Pie, PieChart } from "recharts"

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

export const description = "A donut chart with text"

type PieDatum = {
  name: string
  value: number
  color: string
}

type ChartPieDonutTextProps = {
  title?: string
  subtitle?: string
  data?: PieDatum[]
  footerTrend?: string
  footerNeeded?: boolean
  footerNote?: string
  className?: string
  innerRadius?: number
  totalLabel?: string
  chartId?: string
}

const defaultData: PieDatum[] = [
  { name: "Referrals", value: 320, color: "var(--chart-1)" },
  { name: "Events", value: 260, color: "var(--chart-2)" },
  { name: "Social", value: 190, color: "var(--chart-3)" },
  { name: "Partnerships", value: 140, color: "var(--chart-4)" },
  { name: "Walk-ins", value: 90, color: "var(--chart-5)" },
]

export function ChartPieDonutText({
  title = "Member Growth Sources",
  subtitle = "Last quarter",
  data = defaultData,
  footerNeeded = true,
  footerTrend = "Referrals lead sustained growth",
  footerNote = "Source mix stays balanced as the club scales",
  className,
  innerRadius = 60,
  totalLabel = "New Members",
  chartId,
}: ChartPieDonutTextProps) {
  const totalVisitors = React.useMemo(() => {
    return data.reduce((acc, curr) => acc + curr.value, 0)
  }, [data])

  const chartConfig = React.useMemo(() => {
    return data.reduce((acc, item) => {
      const key = item.name.toLowerCase().replace(/\s+/g, "-")
      acc[key] = { label: item.name, color: item.color }
      return acc
    }, {} as ChartConfig)
  }, [data])

  const chartData = React.useMemo(() => {
    return data.map((item) => {
      const key = item.name.toLowerCase().replace(/\s+/g, "-")
      return {
        name: item.name,
        value: item.value,
        fill: `var(--color-${key})`,
      }
    })
  }, [data])

  return (
    <Card
      className={`flex flex-col rounded-3xl overflow-hidden ${
        className ?? ""
      }`.trim()}
    >
      <CardHeader className="items-center pb-0">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        <ChartContainer
          id={chartId}
          config={chartConfig}
          className="mx-auto aspect-square max-h-[250px]"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              innerRadius={innerRadius}
              strokeWidth={5}
            >
              <Label
                content={({ viewBox }) => {
                  if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                    return (
                      <text
                        x={viewBox.cx}
                        y={viewBox.cy}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        <tspan
                          x={viewBox.cx}
                          y={viewBox.cy}
                          className="fill-foreground text-3xl font-bold"
                        >
                          {totalVisitors.toLocaleString()}
                        </tspan>
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy || 0) + 24}
                          className="fill-muted-foreground"
                        >
                          {totalLabel}
                        </tspan>
                      </text>
                    )
                  }
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>
      {footerNeeded && (
        <CardFooter className="flex-col gap-2 text-sm">
        <div className="flex items-center gap-2 leading-none font-medium">
          {footerTrend} <TrendingUp className="h-4 w-4" />
        </div>
        <div className="text-muted-foreground leading-none">
          {footerNote}
        </div>
      </CardFooter>
      )}
    </Card>
  )
}

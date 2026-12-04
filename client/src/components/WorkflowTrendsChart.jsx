
import { useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getRunDate(run) {
  const value =
    run?.created_at ??
    run?.createdAt ??
    run?.run_started_at ??
    run?.runStartedAt ??
    run?.updated_at ??
    run?.updatedAt;

  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getRunOutcome(run) {
  const conclusion = String(
    run?.conclusion ?? ""
  ).toLowerCase();

  const status = String(
    run?.status ?? ""
  ).toLowerCase();

  if (conclusion === "success") {
    return "success";
  }

  if (
    ["failure", "timed_out", "startup_failure"].includes(
      conclusion
    ) ||
    status === "failed"
  ) {
    return "failed";
  }

  return "other";
}

export default function WorkflowTrendsChart({
  workflowRuns = [],
}) {
  const chartData = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days = [];

    // Include today and the previous six calendar days.
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(today);
      date.setDate(today.getDate() - offset);

      days.push({
        date: getDateKey(date),
        day: date.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        }),
        successful: 0,
        failed: 0,
      });
    }

    const dayMap = new Map(
      days.map((item) => [item.date, item])
    );

    const runs = Array.isArray(workflowRuns)
      ? workflowRuns
      : [];

    for (const run of runs) {
      const date = getRunDate(run);
      if (!date) continue;

      const day = dayMap.get(getDateKey(date));
      if (!day) continue;

      const outcome = getRunOutcome(run);

      if (outcome === "success") {
        day.successful += 1;
      } else if (outcome === "failed") {
        day.failed += 1;
      }
    }

    return days;
  }, [workflowRuns]);

  const totalRuns = chartData.reduce(
    (sum, day) => sum + day.successful + day.failed,
    0
  );

  return (
    <section className="content-card dashboard-chart-card">
      <div className="dashboard-chart-header">
        <div>
          <h3>CI/CD Workflow Trends</h3>
          <p>
            Successful and failed workflow runs over the
            last seven calendar days.
          </p>
        </div>

        <span className="dashboard-chart-total">
          {totalRuns} completed runs
        </span>
      </div>

      {totalRuns === 0 ? (
        <div className="dashboard-chart-empty">
          <p>No completed workflow runs found for this period.</p>
          <span>
            Check that your repository has synchronized workflow
            runs with creation dates and completion results.
          </span>
        </div>
      ) : (
        <div className="dashboard-chart-visual">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart
              data={chartData}
              margin={{
                top: 12,
                right: 18,
                left: 0,
                bottom: 8,
              }}
            >
              <CartesianGrid
                stroke="#e6e3eb"
                strokeDasharray="4 4"
              />

              <XAxis
                dataKey="day"
                tick={{ fill: "#716682", fontSize: 12 }}
                axisLine={{ stroke: "#e6e3eb" }}
                tickLine={false}
              />

              <YAxis
                allowDecimals={false}
                width={35}
                tick={{ fill: "#716682", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e6e3eb",
                  background: "#ffffff",
                  color: "#281b45",
                }}
              />

              <Legend verticalAlign="bottom" />

              <Line
                type="monotone"
                dataKey="successful"
                name="Successful"
                stroke="#16a34a"
                strokeWidth={3}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />

              <Line
                type="monotone"
                dataKey="failed"
                name="Failed"
                stroke="#dc3545"
                strokeWidth={3}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

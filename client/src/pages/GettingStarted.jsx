
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  CircleHelp,
  ClipboardCheck,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  RefreshCw,
  Route,
  Server,
  ShieldAlert,
  UserRoundCheck,
  XCircle,
} from "lucide-react";
import api from "../api/api";

const initialChecks = [
  {
    id: "backend",
    title: "Backend connection",
    detail: "Check whether the backend responds.",
    status: "idle",
  },
  {
    id: "session",
    title: "Sign-in session",
    detail: "Check whether your current session is accepted.",
    status: "idle",
  },
  {
    id: "repositories",
    title: "Repository access",
    detail: "Check whether your connected repositories can be loaded.",
    status: "idle",
  },
  {
    id: "pullRequests",
    title: "Pull-request data",
    detail: "Check whether synchronized pull requests are available.",
    status: "idle",
  },
  {
    id: "workflows",
    title: "CI/CD workflow data",
    detail: "Check whether workflow records can be loaded.",
    status: "idle",
  },
  {
    id: "dependencies",
    title: "Dependency management",
    detail: "Check whether dependency information can be retrieved.",
    status: "idle",
  },
];

const learningSteps = [
  {
    number: "01",
    title: "Connect a repository",
    description:
      "Connect a GitHub repository that you own or have permission to access.",
    action: "Open repositories",
    path: "/repositories",
    icon: GitBranch,
  },
  {
    number: "02",
    title: "Synchronize pull requests",
    description:
      "Retrieve pull-request records and review changed files and branches.",
    action: "View pull requests",
    path: "/pull-requests",
    icon: GitPullRequest,
  },
  {
    number: "03",
    title: "Inspect CI/CD workflows",
    description:
      "Review workflow statuses and identify runs that need investigation.",
    action: "Open workflows",
    path: "/workflows",
    icon: Activity,
  },
  {
    number: "04",
    title: "Investigate failures and risks",
    description:
      "Use the available workflow evidence and rule-based risk factors to understand potential problems.",
    action: "Open risk analysis",
    path: "/risk-analysis",
    icon: ShieldAlert,
  },
  {
    number: "05",
    title: "Review the merge plan",
    description:
      "Set prerequisite relationships and examine the recommended pull-request sequence.",
    action: "View recommended order",
    path: "/sequencing",
    icon: Route,
  },
];

function extractArray(data, keys = []) {
  const candidates = [data, data?.data];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;

    for (const key of keys) {
      if (Array.isArray(candidate?.[key])) {
        return candidate[key];
      }
    }
  }

  return [];
}

function errorMessage(result, fallback) {
  return (
    result?.reason?.response?.data?.message ||
    fallback
  );
}

function statusLabel(status) {
  const labels = {
    idle: "Not checked",
    checking: "Checking",
    passed: "Passed",
    warning: "Needs attention",
    failed: "Failed",
    skipped: "Not checked",
  };

  return labels[status] || "Not checked";
}

function StatusIcon({ status }) {
  if (status === "passed") {
    return <CheckCircle2 size={19} aria-hidden="true" />;
  }

  if (status === "warning" || status === "skipped") {
    return <CircleAlert size={19} aria-hidden="true" />;
  }

  if (status === "failed") {
    return <XCircle size={19} aria-hidden="true" />;
  }

  if (status === "checking") {
    return (
      <RefreshCw
        size={19}
        className="spin-icon"
        aria-hidden="true"
      />
    );
  }

  return <CircleHelp size={19} aria-hidden="true" />;
}

function CheckRow({ check }) {
  const colors = {
    idle: "#65748d",
    checking: "#365bb5",
    passed: "#18794e",
    warning: "#925d08",
    failed: "#b42332",
    skipped: "#65748d",
  };

  return (
    <article
      className="content-card"
      style={{
        maxWidth: "none",
        display: "flex",
        alignItems: "flex-start",
        gap: "14px",
        padding: "17px",
        marginBottom: "12px",
      }}
    >
      <div
        style={{
          color: colors[check.status] || colors.idle,
          paddingTop: "2px",
        }}
      >
        <StatusIcon status={check.status} />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <h3 style={{ margin: "0 0 5px", fontSize: "14px" }}>
          {check.title}
        </h3>

        <p
          style={{
            margin: 0,
            color: "var(--muted)",
            fontSize: "12px",
            lineHeight: 1.7,
            overflowWrap: "anywhere",
          }}
        >
          {check.detail}
        </p>
      </div>

      <span
        style={{
          flexShrink: 0,
          color: colors[check.status] || colors.idle,
          background:
            check.status === "passed"
              ? "#e8f7ee"
              : check.status === "failed"
                ? "#fff0f1"
                : check.status === "warning"
                  ? "#fff7e7"
                  : "#edf2fa",
          borderRadius: "20px",
          padding: "5px 9px",
          fontSize: "10px",
          fontWeight: 700,
        }}
      >
        {statusLabel(check.status)}
      </span>
    </article>
  );
}

export default function GettingStarted() {
  const [mode, setMode] = useState("learn");
  const [checks, setChecks] = useState(initialChecks);
  const [running, setRunning] = useState(false);
  const [lastChecked, setLastChecked] = useState(null);
  const [unexpectedError, setUnexpectedError] = useState("");

  async function runPrechecks() {
    if (running) return;

    setRunning(true);
    setUnexpectedError("");

    setChecks(
      initialChecks.map((check) => ({
        ...check,
        status: "checking",
        detail: "Checking...",
      }))
    );

    try {
      // All three requests are read-only.
      const [backendResult, sessionResult, repositoryResult] =
        await Promise.allSettled([
          api.get("/api/health"),
          api.get("/api/auth/me"),
          api.get("/api/repositories"),
        ]);

      const repositories =
        repositoryResult.status === "fulfilled"
          ? extractArray(repositoryResult.value.data, [
              "repositories",
              "repos",
            ])
          : [];

      const next = {
        backend: {
          id: "backend",
          title: "Backend connection",
          status:
            backendResult.status === "fulfilled"
              ? "passed"
              : "failed",
          detail:
            backendResult.status === "fulfilled"
              ? "The backend responded successfully."
              : errorMessage(
                  backendResult,
                  "The backend could not be reached. Check that your server is running."
                ),
        },

        session: {
          id: "session",
          title: "Sign-in session",
          status:
            sessionResult.status === "fulfilled"
              ? "passed"
              : "failed",
          detail:
            sessionResult.status === "fulfilled"
              ? "Your current session was accepted by the API."
              : errorMessage(
                  sessionResult,
                  "Your session could not be verified. Sign in again if necessary."
                ),
        },

        repositories: {
          id: "repositories",
          title: "Repository access",
          status:
            repositoryResult.status !== "fulfilled"
              ? "failed"
              : repositories.length > 0
                ? "passed"
                : "warning",
          detail:
            repositoryResult.status !== "fulfilled"
              ? errorMessage(
                  repositoryResult,
                  "Could not load your repository list."
                )
              : repositories.length > 0
                ? `${repositories.length} connected ${
                    repositories.length === 1
                      ? "repository is"
                      : "repositories are"
                  } available.`
                : "No repositories are connected yet. Visit the Repositories page to get started.",
        },

        pullRequests: {
          id: "pullRequests",
          title: "Pull-request data",
          status: "skipped",
          detail: "Connect a repository before checking pull-request data.",
        },

        workflows: {
          id: "workflows",
          title: "CI/CD workflow data",
          status: "skipped",
          detail: "Connect a repository before checking workflow data.",
        },

        dependencies: {
          id: "dependencies",
          title: "Dependency management",
          status: "skipped",
          detail: "Connect a repository before checking dependencies.",
        },
      };

      // To keep the pre-check lightweight, inspect only the first
      // connected repository. No synchronization or writes are performed.
      if (repositories.length > 0 && repositories[0]?.id != null) {
        const repositoryId = repositories[0].id;

        const [prResult, workflowResult, dependencyResult] =
          await Promise.allSettled([
            api.get(
              `/api/repositories/${repositoryId}/pull-requests`,
              { params: { state: "all" } }
            ),
            api.get(
              `/api/repositories/${repositoryId}/workflows`
            ),
            api.get(
              `/api/repositories/${repositoryId}/dependencies`
            ),
          ]);

        const pullRequests =
          prResult.status === "fulfilled"
            ? extractArray(prResult.value.data, [
                "pullRequests",
                "pull_requests",
                "items",
              ])
            : [];

        const workflows =
          workflowResult.status === "fulfilled"
            ? extractArray(workflowResult.value.data, [
                "workflows",
                "workflowRuns",
                "workflow_runs",
                "runs",
                "items",
              ])
            : [];

        const dependencies =
          dependencyResult.status === "fulfilled"
            ? extractArray(dependencyResult.value.data, [
                "dependencies",
                "items",
              ])
            : [];

        next.pullRequests = {
          id: "pullRequests",
          title: "Pull-request data",
          status:
            prResult.status !== "fulfilled"
              ? "failed"
              : pullRequests.length > 0
                ? "passed"
                : "warning",
          detail:
            prResult.status !== "fulfilled"
              ? errorMessage(
                  prResult,
                  "Pull-request records could not be loaded."
                )
              : pullRequests.length > 0
                ? `${pullRequests.length} pull-request record(s) are available for the selected repository.`
                : "No pull-request records were returned. Check whether pull requests have been synchronized.",
        };

        next.workflows = {
          id: "workflows",
          title: "CI/CD workflow data",
          status:
            workflowResult.status !== "fulfilled"
              ? "failed"
              : workflows.length > 0
                ? "passed"
                : "warning",
          detail:
            workflowResult.status !== "fulfilled"
              ? errorMessage(
                  workflowResult,
                  "Workflow records could not be loaded."
                )
              : workflows.length > 0
                ? `${workflows.length} workflow record(s) are available.`
                : "No workflow records were returned. Check whether workflow data has been synchronized.",
        };

        next.dependencies = {
          id: "dependencies",
          title: "Dependency management",
          status:
            dependencyResult.status === "fulfilled"
              ? "passed"
              : "failed",
          detail:
            dependencyResult.status === "fulfilled"
              ? dependencies.length > 0
                ? `${dependencies.length} dependency relationship(s) are available.`
                : "Dependency information is accessible. No saved relationships were returned."
              : errorMessage(
                  dependencyResult,
                  "Dependency information could not be loaded."
                ),
        };
      }

      setChecks(initialChecks.map((check) => next[check.id]));
      setLastChecked(new Date());
    } catch {
      setUnexpectedError(
        "An unexpected error occurred while running the checks. Please try again."
      );

      setChecks((current) =>
        current.map((check) =>
          check.status === "checking"
            ? {
                ...check,
                status: "failed",
                detail: "This check did not complete.",
              }
            : check
        )
      );
    } finally {
      setRunning(false);
    }
  }

  const completedChecks = checks.filter(
    (check) => check.status === "passed"
  ).length;

  return (
    <div className="content-page">
      <header className="page-intro">
        <p className="eyebrow">HELP & READINESS</p>
        <h2>Pre-check & Learn</h2>
        <p>
          Understand how RiskAware works and check whether its main
          services and repository data are accessible.
        </p>
      </header>

      <section
        className="content-card"
        style={{ maxWidth: "none", marginBottom: "22px" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "18px",
          }}
        >
          <div className="feature-icon">
            <BookOpen size={23} aria-hidden="true" />
          </div>

          <div>
            <h3 style={{ margin: "0 0 5px" }}>
              Choose a mode
            </h3>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: "12px" }}>
              Learning is informational. Pre-checks only read existing data.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
          <button
            type="button"
            className={
              mode === "learn" ? "primary-button" : "secondary-button"
            }
            onClick={() => setMode("learn")}
          >
            <BookOpen size={16} aria-hidden="true" />
            Learn how to use RiskAware
          </button>

          <button
            type="button"
            className={
              mode === "checks" ? "primary-button" : "secondary-button"
            }
            onClick={() => setMode("checks")}
          >
            <ClipboardCheck size={16} aria-hidden="true" />
            Pre-check application
          </button>
        </div>
      </section>

      {mode === "learn" && (
        <section>
          <div className="section-heading">
            <div>
              <p className="eyebrow">GETTING STARTED</p>
              <h2>How to use RiskAware</h2>
            </div>
          </div>

          <div className="feature-grid">
            {learningSteps.map((step) => {
              const Icon = step.icon;

              return (
                <article className="feature-card" key={step.number}>
                  <div className="feature-icon">
                    <Icon size={22} aria-hidden="true" />
                  </div>

                  <p
                    style={{
                      margin: "14px 0 0",
                      color: "var(--accent)",
                      fontSize: "11px",
                      fontWeight: 800,
                    }}
                  >
                    STEP {step.number}
                  </p>

                  <h3>{step.title}</h3>

                  <p>{step.description}</p>

                  <Link className="feature-link" to={step.path}>
                    {step.action}
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>

          <div className="content-card" style={{ maxWidth: "none", marginTop: "20px" }}>
            <div className="card-heading">
              <div className="feature-icon">
                <CircleHelp size={22} aria-hidden="true" />
              </div>
              <div>
                <h3>What does RiskAware do?</h3>
                <p>
                  It helps developers inspect code changes and CI/CD
                  information before planning merges.
                </p>
              </div>
            </div>

            <p style={{ color: "var(--muted)", fontSize: "12px", lineHeight: 1.8 }}>
              Risk analysis in this project is rule-based. Failure diagnosis
              uses available evidence and patterns. The recommended merge
              order respects configured dependencies. These features provide
              guidance; they do not guarantee that a change is safe.
            </p>
          </div>
        </section>
      )}

      {mode === "checks" && (
        <section>
          <div className="content-card" style={{ maxWidth: "none", marginBottom: "18px" }}>
            <div className="card-heading">
              <div className="feature-icon">
                <ClipboardCheck size={22} aria-hidden="true" />
              </div>

              <div>
                <h3>Application readiness checks</h3>
                <p>
                  Checks use GET requests to inspect the backend, session,
                  and existing data. They do not synchronize or modify anything.
                </p>
              </div>
            </div>

            <button
              type="button"
              className="primary-button"
              onClick={runPrechecks}
              disabled={running}
            >
              <RefreshCw
                size={16}
                className={running ? "spin-icon" : ""}
                aria-hidden="true"
              />
              {running ? "Checking application..." : "Run pre-checks"}
            </button>

            {lastChecked && (
              <p style={{ color: "var(--muted)", fontSize: "11px" }}>
                Last completed: {lastChecked.toLocaleString()}.
                {" "}Passed {completedChecks} of {checks.length} checks.
              </p>
            )}

            {unexpectedError && (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                {unexpectedError}
              </div>
            )}
          </div>

          {checks.map((check) => (
            <CheckRow key={check.id} check={check} />
          ))}

          <div className="content-card" style={{ maxWidth: "none", marginTop: "18px" }}>
            <div className="card-heading">
              <div className="feature-icon">
                <Server size={22} aria-hidden="true" />
              </div>

              <div>
                <h3>How to handle the results</h3>
                <p>
                  A warning is not necessarily an application error.
                </p>
              </div>
            </div>

            <p style={{ color: "var(--muted)", fontSize: "12px", lineHeight: 1.8 }}>
              A missing repository or empty dataset may simply mean setup
              is incomplete. A failed request means the relevant endpoint
              could not be reached successfully. Check the displayed message,
              backend status, and sign-in session before troubleshooting.
            </p>

            <Link to="/repositories" className="text-link">
              Open repository setup
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      <p className="dashboard-note">
        Pre-checks inspect the first connected repository only to keep
        the operation lightweight. No GitHub synchronization, database
        writes, risk analysis, dependency changes, or merges are initiated.
      </p>
    </div>
  );
}

import { Button, Glass, Progress, Spinner } from "glisse";
import type { SibootState } from "./api";
import { runAct } from "./actions";
import { CheckIcon, ChevronRightIcon, CloseIcon, WarnIcon } from "./icons";

/** The tools whose running task can be stopped from the page. */
const STOPPABLE = ["pairing", "jit", "install", "about", "lc", "devices"];

function obj(value: unknown): Record<string, any> {
  return value && typeof value === "object" ? (value as Record<string, any>) : {};
}

/**
 * A tool's task: its progress while it runs, then what came of it (wrapped
 * from the legacy page's taskBox).
 */
export function TaskBox({
  state,
  tool,
  refresh,
  onNavigate,
}: {
  state: SibootState;
  tool: string;
  refresh: () => void;
  onNavigate?: (route: string) => void;
}) {
  const task = state.task ? obj(state.task) : null;
  const t = task && task.tool === tool ? task : null;
  if (!t || (!t.running && !t.error && !t.result)) return null;

  if (t.running) {
    const stoppable = STOPPABLE.includes(tool);
    return (
      <Glass className="group task-box" style={{ borderRadius: 16 }}>
        <div className="task-row">
          <span className="task-icon accent">
            <Spinner size="sm" aria-label="Working" />
          </span>
          <span className="task-text">
            <span className="row-title">{String(t.title || "Working")}</span>
            {t.status ? <span className="row-desc">{String(t.status)}</span> : null}
          </span>
          {stoppable ? (
            <Button size="sm" onClick={() => void runAct("cancel_task", undefined, refresh)}>
              Cancel
            </Button>
          ) : null}
        </div>
        {t.progress != null ? (
          <div className="task-progress">
            <Progress aria-label={`${String(t.title || "Task")} progress`} value={Number(t.progress)} max={100} />
          </div>
        ) : null}
      </Glass>
    );
  }

  const ok = !t.error;
  return (
    <Glass className="group task-box" style={{ borderRadius: 16 }}>
      <div className="task-row">
        <span className={`task-icon ${ok ? "good" : "bad"}`}>
          {ok ? <CheckIcon /> : <WarnIcon />}
        </span>
        <span className="task-text">
          <span className={`task-msg${ok ? "" : " error-text"}`}>
            {ok ? String(t.result || "Done") : String(t.error)}
          </span>
          {ok && tool === "install" && onNavigate ? (
            <button type="button" className="task-link" onClick={() => onNavigate("install")}>
              Go to Install
              <ChevronRightIcon />
            </button>
          ) : null}
        </span>
        <button
          type="button"
          className="task-dismiss"
          aria-label="Dismiss"
          onClick={() => void runAct("dismiss", undefined, refresh)}
        >
          <CloseIcon />
        </button>
      </div>
    </Glass>
  );
}

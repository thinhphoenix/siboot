import { useState } from "react";
import { Button, Spinner } from "../../ui";
import type { SibootState } from "../../api";
import { runAct, showToast } from "../../actions";
import { cap, fmtDay, fmtSize, hostOf } from "../../format";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, RefreshIcon } from "../../icons";
import { UpdatesCard, RemoteIcon } from "../AppsPage";
import { TaskBox } from "../../TaskBox";
import { busyOf, obj, Card, Foot, InfoRow, Section, ToolHeader } from "./common";

function Subhead({ children }: { children: React.ReactNode }) {
  return <div className="subhead-row">{children}</div>;
}

export function SourcesView({
  state,
  refresh,
  onNavigate,
  onOpenSource,
  onBack,
}: {
  state: SibootState;
  refresh: () => void;
  onNavigate: (route: string) => void;
  onOpenSource: (key: string) => void;
  onBack: () => void;
}) {
  const busy = busyOf(state);
  const refreshing = !!state.refreshing;
  const catalog = Array.isArray(state.catalog) ? state.catalog.map(obj) : [];
  const sources = Array.isArray(state.sources) ? state.sources.map(obj) : [];
  const suggested = Array.isArray(state.suggested) ? state.suggested.map(obj) : [];
  const [sourceUrl, setSourceUrl] = useState("");

  const addSource = async () => {
    const url = sourceUrl.trim();
    if (!url) {
      showToast("Paste a link first.", true);
      return;
    }
    const j = await runAct("add_source", { url }, refresh);
    if (j.ok !== false) setSourceUrl("");
  };

  return (
    <div className="page">
      <ToolHeader
        title="Sources"
        subtitle="App sources: browse apps, get a version, or hand it to LiveContainer."
        onBack={onBack}
      />

      <TaskBox state={state} tool="install" refresh={refresh} onNavigate={onNavigate} />
      <TaskBox state={state} tool="apps" refresh={refresh} onNavigate={onNavigate} />
      <UpdatesCard state={state} busy={busy} refresh={refresh} check={false} />

      <Section
        header="APPS"
        extra={refreshing ? <Spinner size="sm" aria-label="Loading sources" /> : null}
      >
        {catalog.length ? (
          catalog.map((a) => (
            <button
              key={String(a.key)}
              type="button"
              className="row row-app row-button"
              onClick={() => onOpenSource(String(a.key))}
            >
              <RemoteIcon url={a.icon} />
              <span className="row-label row-stack-text">
                <span className="row-title">{String(a.name || a.bundle_id || "App")}</span>
                <span className="row-desc ellipsis-1">
                  {String(
                    a.subtitle ||
                      a.developer ||
                      (Array.isArray(a.versions) && a.versions[0]
                        ? obj(a.versions[0]).source || ""
                        : ""),
                  )}
                </span>
              </span>
              <ChevronRightIcon className="row-chevron" />
            </button>
          ))
        ) : (
          <InfoRow>{refreshing ? "Loading sources…" : "No apps yet."}</InfoRow>
        )}
      </Section>

      <Section header="SOURCES">
        {sources.map((src) => (
          <div className="row row-app" key={String(src.url)}>
            <span className="row-label row-stack-text">
              <span className="row-title">{String(src.name || hostOf(String(src.url)))}</span>
              <span className="row-desc break">{String(src.url)}</span>
              {src.error ? <span className="row-desc error-text">{String(src.error)}</span> : null}
            </span>
            <Button
              size="sm"
              destructive
              onClick={() => void runAct("remove_source", { url: src.url }, refresh)}
            >
              Remove
            </Button>
          </div>
        ))}

        {suggested.length > 0 ? (
          <>
            <Subhead>Suggested</Subhead>
            {suggested.map((src) => (
              <div className="row row-app" key={String(src.url)}>
                <span className="row-label row-stack-text">
                  <span className="row-title">{String(src.name)}</span>
                  <span className="row-desc break">{String(src.url)}</span>
                </span>
                <Button
                  size="sm"
                  icon={<PlusIcon />}
                  disabled={busy}
                  onClick={() => void runAct("add_source", { url: src.url }, refresh)}
                >
                  Add
                </Button>
              </div>
            ))}
          </>
        ) : null}

        <Subhead>Add a source</Subhead>
        <div className="row row-link">
          <input
            className="text-field"
            type="url"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="https://"
            aria-label="Add a source"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void addSource();
            }}
          />
          <Button onClick={() => void addSource()}>Add</Button>
        </div>
      </Section>

      <div className="section-actions">
        <Button
          icon={<RefreshIcon />}
          disabled={refreshing}
          onClick={() => void runAct("sources_refresh", undefined, refresh)}
        >
          Refresh sources
        </Button>
      </div>
    </div>
  );
}

export function SourceAppView({
  state,
  refresh,
  appKey,
  onBack,
  onNavigate,
}: {
  state: SibootState;
  refresh: () => void;
  appKey: string;
  onBack: () => void;
  onNavigate: (route: string) => void;
}) {
  const busy = busyOf(state);
  const catalog = Array.isArray(state.catalog) ? state.catalog.map(obj) : [];
  const app = catalog.find((a) => String(a.key) === appKey);
  const installedList = Array.isArray(state.installed) ? state.installed.map(obj) : [];
  const installed = app
    ? installedList.find((e) => String(e.original_id) === String(app.bundle_id))
    : null;
  const versions = app && Array.isArray(app.versions) ? app.versions.map(obj) : [];
  const shots =
    app && Array.isArray(app.screenshots)
      ? app.screenshots.filter(
          (u: unknown): u is string => typeof u === "string" && u.startsWith("https://"),
        )
      : [];
  const desc = app ? String(app.description || app.subtitle || "") : "";

  return (
    <div className="page">
      {app ? (
        <header className="page-title tool-title">
          <button type="button" className="tool-back" onClick={onBack}>
            <ChevronLeftIcon />
            Sources
          </button>
          <div className="source-head">
            <RemoteIcon url={app.icon} size={64} />
            <div className="source-head-text">
              <h2>{String(app.name || app.bundle_id || "App")}</h2>
              {app.developer || app.subtitle ? (
                <p>{String(app.developer || app.subtitle)}</p>
              ) : null}
            </div>
          </div>
        </header>
      ) : (
        <ToolHeader title="Sources" backLabel="Tools" onBack={onBack} />
      )}

      {!app ? (
        <Card>
          <InfoRow>This app isn’t in your sources any more.</InfoRow>
        </Card>
      ) : (
        <>
          <TaskBox state={state} tool="install" refresh={refresh} onNavigate={onNavigate} />
          {installed ? (
            <Card>
              <div className="row dotline-row">
                <span className="dot good" />
                <span className="row-label">
                  Installed{installed.version ? `: ${String(installed.version)}` : ""}
                </span>
              </div>
            </Card>
          ) : null}
          {desc ? (
            <Card>
              <div className="row row-stack">
                <p className="desc-text">{desc}</p>
              </div>
            </Card>
          ) : null}
          {shots.length > 0 ? (
            <div className="shots-row" aria-label="Screenshots">
              {shots.map((u) => (
                <img key={u} src={u} alt="" loading="lazy" referrerPolicy="no-referrer" />
              ))}
            </div>
          ) : null}

          <Section header="VERSIONS">
            {versions.length ? (
              versions.map((v, i) => (
                <div className="row row-version" key={String(v.url || i)}>
                  <span className="row-label row-stack-text">
                    <span className="row-title">
                      {String(v.version || "")}
                      {v.channel ? ` · ${cap(String(v.channel))}` : ""}
                    </span>
                    <span className="row-desc">
                      {[
                        fmtDay(String(v.date || "")),
                        fmtSize(Number(v.size) || 0),
                        String(v.source || ""),
                        v.min_os ? `iOS ${String(v.min_os)}+` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {v.warning ? (
                      <span className="row-desc tone-warning">{String(v.warning)}</span>
                    ) : null}
                  </span>
                  <div className="row-version-actions">
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void runAct("source_get", { key: appKey, index: i }, refresh)
                      }
                    >
                      Get
                    </Button>
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void runAct(
                          "lc_install",
                          { key: appKey, index: i, name: app.name },
                          refresh,
                        )
                      }
                    >
                      To LiveContainer
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <InfoRow>No versions listed.</InfoRow>
            )}
          </Section>

          <TaskBox state={state} tool="lc" refresh={refresh} onNavigate={onNavigate} />
          <Foot>
            To LiveContainer: LiveContainer installs it inside itself (no App ID, no signing here);
            it gets this source in its Sources first when it hasn’t got it.
          </Foot>
        </>
      )}
    </div>
  );
}

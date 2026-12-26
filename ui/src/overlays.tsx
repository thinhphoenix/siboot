import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Dialog, Input, Spinner } from "glisse";
import type { SibootState } from "./api";
import { runAct, showToast } from "./actions";
import {
  closeLocalPopup,
  hideRunPopup,
  showLocalPopup,
  showRunPopup,
  useLocalPopup,
  useQuit,
  useRunPopupOpen,
  type LocalPopupSpec,
  type PopupIcon,
} from "./overlayStore";
import { IS_ISH, IS_LINUX, PLATFORM_LABEL } from "./platform";
import {
  inPip,
  offerPip,
  pipWanted,
  startPip,
  stopPip,
  usePipRevision,
} from "./pip";
import {
  openAppLink,
  openLink,
  pickPairingFile,
  saveFile,
  textToBase64,
} from "./platformActions";
import {
  FileIcon,
  InfoIcon,
  LinkIcon,
  ListIcon,
  LockIcon,
  OutIcon,
  PersonIcon,
  PlaneIcon,
  RefreshIcon,
  SealIcon,
  WarnIcon,
  WifiIcon,
} from "./icons";

function obj(value: unknown): Record<string, any> {
  return value && typeof value === "object" ? (value as Record<string, any>) : {};
}

function lines(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

const cancelled = (error: unknown): boolean => /cancelled\.$/i.test(String(error || ""));

const busyOf = (state: SibootState | null): boolean =>
  !!(state && ((state.run && state.run.running) || (state.task && state.task.running)));

function PopupIconView({ name }: { name: PopupIcon }) {
  switch (name) {
    case "warn":
      return <WarnIcon />;
    case "file":
      return <FileIcon />;
    case "link":
      return <LinkIcon />;
    case "lock":
      return <LockIcon />;
    case "person":
      return <PersonIcon />;
    case "seal":
      return <SealIcon />;
    default:
      return <InfoIcon />;
  }
}

function PopupDialog({
  icon,
  tone = "accent",
  title,
  actions,
  children,
}: {
  icon?: PopupIcon;
  tone?: "accent" | "warn" | "negative" | "positive";
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Dialog
      open
      onOpenChange={() => undefined}
      dismissible={false}
      className="siboot-dialog"
      title={
        icon ? (
          <span className="popup-title">
            <span className={`popup-title-icon ${tone}`}>
              <PopupIconView name={icon} />
            </span>
            <span>{title}</span>
          </span>
        ) : (
          title
        )
      }
      actions={actions ? <div className="popup-actions">{actions}</div> : undefined}
    >
      <div className="popup-body">{children}</div>
    </Dialog>
  );
}

function Msg({
  children,
  error = false,
  muted = false,
}: {
  children: ReactNode;
  error?: boolean;
  muted?: boolean;
}) {
  return (
    <p className={`popup-msg${error ? " error-text" : ""}${muted ? " muted" : ""}`}>{children}</p>
  );
}

function Steps({ items }: { items?: string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <ol className="popup-steps">
      {items.map((step, i) => (
        <li key={i}>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

function Notes({ items }: { items?: string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <ul className="popup-notes">
      {items.map((note, i) => (
        <li key={i}>{note}</li>
      ))}
    </ul>
  );
}

function Wait({ children, warn = false }: { children: ReactNode; warn?: boolean }) {
  return (
    <div className={`popup-wait${warn ? " warn" : ""}`} role="status" aria-live="polite">
      <Spinner size="sm" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

// ------------------------------------------------------------------ Loopback

function LoopbackButtons({ state, refresh }: { state: SibootState; refresh: () => void }) {
  const L = obj(state.loopback);
  const conf = String(L.conf || "Loopback.conf");
  const store = String(L.wireguard_store || "https://apps.apple.com/app/id1441195209");

  const saveConf = async () => {
    if (IS_ISH) {
      const text = typeof L.text === "string" ? L.text : "";
      await saveFile({ name: conf, type: "application/octet-stream", data: textToBase64(text) });
      return;
    }
    const j = await runAct("save_wireguard", undefined, refresh);
    if (j.ok !== false && j.message) showToast(String(j.message));
  };

  return (
    <div className="popup-row">
      <Button icon={<OutIcon />} onClick={() => void openLink(store)}>
        App Store
      </Button>
      <Button icon={<FileIcon />} onClick={() => void saveConf()}>
        Save {conf}
      </Button>
    </div>
  );
}

function LoopbackBody({
  state,
  refresh,
  waiting,
}: {
  state: SibootState;
  refresh: () => void;
  waiting?: string;
}) {
  const L = obj(state.loopback);
  const d = obj(state.device);
  const conf = String(L.conf || "Loopback.conf");
  const app = IS_ISH ? PLATFORM_LABEL : String(state.app_name || "a-Shell");
  const steps = IS_ISH
    ? [
        "Get WireGuard from the App Store.",
        `Tap Save ${conf} and save it in Files. In WireGuard, tap +, then Create from file or archive, and pick it.`,
        "Turn on Loopback in WireGuard, then come back here.",
      ]
    : [
        "Get WireGuard from the App Store.",
        `Tap Save ${conf}. In WireGuard, tap +, then Create from file or archive, and pick it in On My iPhone › ${app} › siboot.`,
        "Turn on Loopback in WireGuard, then come back here.",
      ];
  return (
    <>
      <Msg>
        siboot reaches this iPhone through a VPN that hands its connections back to it. Use
        WireGuard with the {conf} profile below.
      </Msg>
      <Steps items={steps} />
      <LoopbackButtons state={state} refresh={refresh} />
      {d.vpn === true ? <Msg>Loopback is on.</Msg> : null}
      {L.server === "taken" ? (
        <Msg>
          Another app holds WireGuard’s port, so siboot can’t answer it: swipe that app away in the
          App Switcher.
        </Msg>
      ) : null}
      <Notes
        items={[
          "WireGuard works only while siboot runs: keep Loopback connected while siboot works.",
          "Join Wi-Fi: WireGuard stops in Airplane Mode.",
        ]}
      />
      {waiting ? <Wait>{waiting}</Wait> : null}
    </>
  );
}

// ------------------------------------------------------------------ Lost

function QuitDialog({ state }: { state: SibootState | null }) {
  const host = String(state?.host?.name || PLATFORM_LABEL);
  return (
    <PopupDialog title="siboot has quit" icon="about">
      <Msg>Type siboot in {host} to open it again.</Msg>
    </PopupDialog>
  );
}

function LostDialog({ state, refresh }: { state: SibootState | null; refresh: () => void }) {
  const host = String(state?.host?.name || PLATFORM_LABEL);
  return (
    <PopupDialog
      title="siboot isn’t answering"
      icon="warn"
      tone="warn"
      actions={<Button onClick={refresh}>Try again</Button>}
    >
      <Msg>Type siboot in {host}. This page reconnects.</Msg>
    </PopupDialog>
  );
}

// ------------------------------------------------------------------ Questions

async function answerQuestion(q: Record<string, any>, value: unknown, refresh: () => void) {
  return runAct("answer", { id: q.id, value }, refresh);
}

function SigninQuestion({ q, refresh }: { q: Record<string, any>; refresh: () => void }) {
  const [email, setEmail] = useState(String(q.email || ""));
  const [pass, setPass] = useState("");
  const [sending, setSending] = useState(false);

  const send = () => {
    const e = email.trim();
    if (!e || !pass) {
      showToast("Enter your Apple ID and password.", true);
      return;
    }
    const p = pass;
    setPass("");
    setSending(true);
    void answerQuestion(q, { email: e, password: p }, refresh).finally(() => setSending(false));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
      e.preventDefault();
      send();
    }
  };

  return (
    <PopupDialog
      title={String(q.title || "Sign in with your Apple ID")}
      icon="person"
      actions={
        <>
          <Button variant="filled" loading={sending} onClick={send}>
            Sign in
          </Button>
          <Button onClick={() => void answerQuestion(q, null, refresh)}>Cancel</Button>
        </>
      }
    >
      {q.message ? <Msg>{q.message}</Msg> : null}
      <div className="popup-fields" onKeyDown={onKeyDown}>
        <Input
          type="email"
          placeholder="Apple ID"
          autoComplete="username"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          aria-label="Apple ID"
          value={email}
          onValueChange={setEmail}
        />
        <Input
          type="password"
          placeholder="Password"
          autoComplete="current-password"
          enterKeyHint="go"
          aria-label="Password"
          value={pass}
          onValueChange={setPass}
        />
      </div>
    </PopupDialog>
  );
}

function CodeQuestion({ q, refresh }: { q: Record<string, any>; refresh: () => void }) {
  const [value, setValue] = useState("");
  const sent = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = (v: string) => {
    if (v.length !== 6 || sent.current) return;
    sent.current = true;
    inputRef.current?.blur();
    void answerQuestion(q, v, refresh);
  };

  const onChange = (raw: string) => {
    const v = raw.replace(/\D/g, "").slice(0, 6);
    setValue(v);
    if (v.length === 6) submit(v);
  };

  const ways = lines(q.options).map((o) => {
    const [val, ...rest] = o.split("\t");
    return { value: val, label: rest.join("\t") || val };
  });

  return (
    <PopupDialog
      title={String(q.title || "Verification code")}
      icon="lock"
      actions={<Button onClick={() => void answerQuestion(q, null, refresh)}>Cancel</Button>}
    >
      {q.message ? <Msg>{q.message}</Msg> : null}
      <label className="otp-wrap">
        <input
          ref={inputRef}
          className="otp-input"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          pattern="[0-9]*"
          aria-label="Verification code"
          value={value}
          autoFocus
          onChange={(e) => onChange(e.target.value)}
        />
        <span className="otp-boxes" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className={`otp-box${i === value.length ? " on" : ""}`}>
              {value[i] || ""}
            </span>
          ))}
        </span>
      </label>
      {ways.length > 0 ? (
        <>
          <div className="popup-subhead">Other options</div>
          <div className="popup-actions">
            {ways.map((way) => (
              <Button key={way.value} onClick={() => void answerQuestion(q, way.value, refresh)}>
                {way.label}
              </Button>
            ))}
          </div>
        </>
      ) : null}
    </PopupDialog>
  );
}

function ChoiceQuestion({ q, refresh }: { q: Record<string, any>; refresh: () => void }) {
  const options = lines(q.options);
  return (
    <PopupDialog
      title={String(q.title || "Choose")}
      icon="warn"
      tone="warn"
      actions={<Button onClick={() => void answerQuestion(q, null, refresh)}>Cancel</Button>}
    >
      {q.message ? <Msg>{q.message}</Msg> : null}
      <div className="popup-actions popup-choices">
        {options.map((o) => (
          <Button
            key={o}
            destructive={o.startsWith("Revoke ")}
            style={{
              height: "auto",
              minHeight: 40,
              padding: "9px 14px",
              whiteSpace: "normal",
              lineHeight: 1.25,
            }}
            onClick={() => void answerQuestion(q, o, refresh)}
          >
            {o}
          </Button>
        ))}
      </div>
    </PopupDialog>
  );
}

function PairingQuestion({
  q,
  state,
  refresh,
}: {
  q: Record<string, any>;
  state: SibootState;
  refresh: () => void;
}) {
  const kind = String(q.kind || "");
  const canImport = !!q.import;
  const hasButton = !!q.button;

  const go = () => {
    if (kind === "pairing" && !IS_ISH) startPip("pair");
    void answerQuestion(q, true, refresh);
  };
  const importFile = () =>
    pickPairingFile((data, name) => {
      void answerQuestion(q, { import: data, name }, refresh);
    });
  const cancel = () => void answerQuestion(q, null, refresh);

  const actions =
    canImport && hasButton ? (
      <>
        <Button variant="filled" onClick={go}>
          {String(q.button)}
        </Button>
        <Button onClick={importFile}>Import pairing file</Button>
        <Button onClick={cancel}>Cancel</Button>
      </>
    ) : canImport ? (
      <>
        <Button variant="filled" onClick={importFile}>
          Import pairing file
        </Button>
        <Button onClick={cancel}>Cancel</Button>
      </>
    ) : (
      <>
        <Button variant="filled" onClick={go}>
          {String(q.button || "Continue")}
        </Button>
        <Button onClick={cancel}>Cancel</Button>
      </>
    );

  return (
    <PopupDialog
      title={String(q.title || "Pairing")}
      icon={
        kind === "pairing"
          ? undefined
          : q.loopback
            ? "link"
            : "about"
      }
      actions={actions}
    >
      {q.message ? <Msg>{q.message}</Msg> : null}
      <Steps items={lines(q.steps)} />
      {q.loopback ? <LoopbackButtons state={state} refresh={refresh} /> : null}
      <Notes items={lines(q.notes)} />
    </PopupDialog>
  );
}

function SimpleQuestion({
  q,
  refresh,
  state,
}: {
  q: Record<string, any>;
  refresh: () => void;
  state: SibootState;
}) {
  const cancel = () => void answerQuestion(q, null, refresh);
  return (
    <PopupDialog
      title={String(q.title || "siboot")}
      icon="about"
      actions={
        <>
          <Button variant="filled" onClick={() => void answerQuestion(q, true, refresh)}>
            {String(q.button || "OK")}
          </Button>
          <Button onClick={cancel}>Cancel</Button>
        </>
      }
    >
      {q.message ? <Msg>{q.message}</Msg> : null}
      <Steps items={lines(q.steps)} />
      {q.loopback ? <LoopbackButtons state={state} refresh={refresh} /> : null}
      <Notes items={lines(q.notes)} />
    </PopupDialog>
  );
}

function LoopbackQuestion({
  q,
  state,
  refresh,
}: {
  q: Record<string, any>;
  state: SibootState;
  refresh: () => void;
}) {
  const waiting = q.waiting ? String(q.waiting) : "Waiting for Loopback…";
  return (
    <PopupDialog
      title={String(q.title || "Turn on Loopback")}
      icon="link"
      actions={<Button onClick={() => void answerQuestion(q, null, refresh)}>Cancel</Button>}
    >
      <LoopbackBody state={state} refresh={refresh} waiting={waiting} />
    </PopupDialog>
  );
}

function MobileQuestion({ q, refresh }: { q: Record<string, any>; refresh: () => void }) {
  const cancel = () => void answerQuestion(q, null, refresh);
  if (q.stage === "offer") {
    const notes = lines(q.notes);
    return (
      <PopupDialog
        title={
          <>
            {String(q.title || "Try Mobile Data Mode?")} <span className="badge">Beta</span>
          </>
        }
        icon="about"
        actions={
          <>
            <Button
              variant="filled"
              icon={<PlaneIcon />}
              onClick={() => void answerQuestion(q, true, refresh)}
            >
              {String(q.button || "Continue")}
            </Button>
            {q.wifi ? (
              <Button
                icon={<WifiIcon />}
                onClick={() => void answerQuestion(q, IS_ISH ? "wifi" : false, refresh)}
              >
                {IS_ISH ? "This iPhone Is on Wi-Fi" : "Use Wi-Fi Instead"}
              </Button>
            ) : null}
            <Button onClick={() => void answerQuestion(q, false, refresh)}>Cancel</Button>
          </>
        }
      >
        {q.message ? <Msg>{q.message}</Msg> : null}
        {notes.map((n, i) => (
          <Msg key={i}>{n}</Msg>
        ))}
        {q.tip ? (
          <div className="popup-tip">
            <WifiIcon className="popup-tip-icon" />
            <span>{String(q.tip)}</span>
          </div>
        ) : null}
      </PopupDialog>
    );
  }
  return (
    <PopupDialog
      title={String(q.title || "Mobile Data Mode")}
      icon={q.stage === "airplane_on" ? "about" : "warn"}
      tone="warn"
      actions={<Button onClick={cancel}>Cancel</Button>}
    >
      {q.message ? <Msg>{q.message}</Msg> : null}
      {lines(q.notes).map((n, i) => (
        <Msg key={i}>{n}</Msg>
      ))}
      <Steps items={lines(q.steps)} />
      {q.waiting ? (
        <Wait warn={String(q.waiting).startsWith("Airplane Mode is on")}>{String(q.waiting)}</Wait>
      ) : null}
    </PopupDialog>
  );
}

function QuestionDialog({
  q,
  state,
  refresh,
}: {
  q: Record<string, any>;
  state: SibootState;
  refresh: () => void;
}) {
  const kind = String(q.kind || "");
  if (kind === "signin") return <SigninQuestion q={q} refresh={refresh} />;
  if (kind === "code") return <CodeQuestion q={q} refresh={refresh} />;
  if (kind === "choice") return <ChoiceQuestion q={q} refresh={refresh} />;
  if (kind === "pairing" || kind === "guide") {
    return <PairingQuestion q={q} state={state} refresh={refresh} />;
  }
  if (kind === "loopback") return <LoopbackQuestion q={q} state={state} refresh={refresh} />;
  if (kind === "mobile") return <MobileQuestion q={q} refresh={refresh} />;
  return <SimpleQuestion q={q} state={state} refresh={refresh} />;
}

// ------------------------------------------------------------------ Pairing

function PairingDialog({ state, refresh }: { state: SibootState; refresh: () => void }) {
  usePipRevision();
  const pairing = obj(state.pairing);
  const code = pairing.code ? String(pairing.code) : "";
  const stopped = Number(pairing.stopped || 0);
  const run = obj(state.run);
  const task = state.task ? obj(state.task) : null;
  const status = run.running ? String(run.status || "") : String(task?.status || "");
  const app = String(state.app_name || "a-Shell");
  const host = IS_ISH ? PLATFORM_LABEL : app;
  const away = stopped < 90 ? `${stopped} s` : `${Math.round(stopped / 60)} min`;
  const canShowPip = !IS_ISH && (offerPip() || (!pipWanted() && !inPip()));

  const cancel = () => {
    if (!IS_ISH) stopPip();
    void runAct(run.running ? "cancel" : "cancel_task", undefined, refresh);
  };

  return (
    <PopupDialog
      title={code ? "Enter this code in Settings" : "Waiting for Settings"}
      actions={
        <>
          {canShowPip ? (
            <Button icon={<OutIcon />} onClick={() => startPip("pair")}>
              Show Picture in Picture
            </Button>
          ) : null}
          <Button onClick={cancel}>Cancel</Button>
        </>
      }
    >
      {code ? (
        <>
          <div
            className="popup-code"
            aria-label={`Code ${code.split("").join(" ")}`}
          >
            {code.slice(0, 3)} {code.slice(3)}
          </div>
          <Msg>
            {IS_ISH
              ? IS_LINUX
                ? "Enter it in Settings."
                : "It was also sent as a notification."
              : "It’s in the Picture in Picture too."}
          </Msg>
        </>
      ) : (
        <>
          <Steps
            items={[
              "Open Settings › Privacy & Security › Developer Mode.",
              "Tap Pair with siboot at the bottom.",
              "Enter your passcode, then the code shown here.",
            ]}
          />
          <Wait>{status || "Waiting"}</Wait>
          {stopped ? (
            <Msg error>
              iOS stopped {host} for {away} while you were away, so Settings couldn’t find siboot.{" "}
              {IS_ISH
                ? IS_LINUX
                  ? "Keep the terminal in front where iOS lets it run, then open Developer Mode again."
                  : "Keep Location for iSH on Always, then open Developer Mode again."
                : "Keep the Picture in Picture open, then open Developer Mode again."}
            </Msg>
          ) : canShowPip ? (
            <Msg>The Picture in Picture keeps siboot running while you’re in Settings.</Msg>
          ) : null}
          <Notes
            items={[
              "No Pair with siboot? Go back from Developer Mode and open it again.",
              `Wi-Fi on, and ${host} on in Settings › Privacy & Security › Local Network.`,
              "Still nothing: restart the iPhone, then pair again.",
            ]}
          />
        </>
      )}
    </PopupDialog>
  );
}

// ------------------------------------------------------------------ Local

function LocalDialog({
  local,
  state,
  refresh,
}: {
  local: LocalPopupSpec;
  state: SibootState;
  refresh: () => void;
}) {
  const [value, setValue] = useState(local.input?.value ?? "");

  if (local.loopback) {
    return (
      <PopupDialog
        title={local.title || "Turn on Loopback"}
        icon="link"
        actions={
          <>
            <Button
              variant="filled"
              icon={<RefreshIcon />}
              onClick={() => void runAct("check", undefined, refresh)}
            >
              Check again
            </Button>
            <Button onClick={closeLocalPopup}>Close</Button>
          </>
        }
      >
        <LoopbackBody state={state} refresh={refresh} />
      </PopupDialog>
    );
  }

  const ok = async () => {
    const v = local.input ? value : undefined;
    closeLocalPopup();
    if (local.onok) {
      try {
        await local.onok(v);
      } catch (e) {
        showToast(e instanceof Error ? e.message : String(e), true);
      }
    }
  };

  return (
    <PopupDialog
      title={local.title || "siboot"}
      icon={local.icon || (local.danger ? "warn" : "about")}
      tone={local.danger ? "negative" : "accent"}
      actions={
        <>
          <Button
            variant={local.danger ? undefined : "filled"}
            destructive={local.danger}
            onClick={() => void ok()}
          >
            {local.ok || "OK"}
          </Button>
          <Button onClick={closeLocalPopup}>Cancel</Button>
        </>
      }
    >
      {local.message ? <Msg>{local.message}</Msg> : null}
      <Steps items={local.steps} />
      <Notes items={local.notes} />
      {local.input ? (
        <div className="popup-fields">
          <Input
            type={local.input.type || "text"}
            placeholder={local.input.placeholder}
            autoComplete={local.input.autoComplete || "off"}
            inputMode={local.input.inputMode}
            maxLength={local.input.maxLength}
            aria-label={local.title || local.input.placeholder || "Value"}
            value={value}
            onValueChange={setValue}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void ok();
              }
            }}
          />
        </div>
      ) : null}
    </PopupDialog>
  );
}

// ------------------------------------------------------------------ Run result

function RunDialog({
  state,
  refresh,
  onNavigate,
}: {
  state: SibootState;
  refresh: () => void;
  onNavigate: (route: string) => void;
}) {
  const run = obj(state.run);
  const done = run.done ? obj(run.done) : null;

  if (done) {
    const name = String(run.name || "the app");
    const notes = lines(done.notes);
    return (
      <PopupDialog
        title={done.trust ? `Last step: trust ${name}` : String(done.title || "Done")}
        icon={done.trust ? "about" : undefined}
        tone="positive"
        actions={
          <>
            {done.open ? (
              <Button
                variant="filled"
                icon={<OutIcon />}
                onClick={() => void openAppLink(String(done.open))}
              >
                Open {name}
              </Button>
            ) : null}
            {done.lc_certificate ? (
              <Button icon={<SealIcon />} onClick={() => void openAppLink(String(done.lc_certificate))}>
                Give LiveContainer the certificate
              </Button>
            ) : null}
            <Button
              variant={done.open || done.lc_certificate ? undefined : "filled"}
              onClick={hideRunPopup}
            >
              Done
            </Button>
          </>
        }
      >
        {done.trust ? (
          <Steps
            items={[
              "Open Settings › General › VPN & Device Management.",
              "Tap your Apple ID under Developer App, then Trust.",
              `Open ${name}.`,
            ]}
          />
        ) : null}
        <Notes items={notes} />
        {done.lc_certificate ? (
          <Msg>LiveContainer needs siboot’s certificate for JIT-less mode.</Msg>
        ) : null}
      </PopupDialog>
    );
  }

  const guide = run.guide ? obj(run.guide) : null;
  const guideAction = guide && Array.isArray(guide.action) ? guide.action : null;
  const guideWhat = guideAction ? String(guideAction[1]) : "";
  const guideLabel = guideAction ? String(guideAction[0]) : "";

  const runGuideAction = (what: string) => {
    if (what === "loopback") showLocalPopup({ loopback: true });
    else if (what.startsWith("https://")) void openLink(what);
    else if (what.startsWith("#")) {
      hideRunPopup();
      onNavigate(what.slice(1));
    } else void runAct(what, undefined, refresh);
  };

  return (
    <PopupDialog
      title={guide && guide.title ? String(guide.title) : "Install stopped"}
      icon="warn"
      tone="negative"
      actions={
        <>
          {guideWhat ? (
            <Button onClick={() => runGuideAction(guideWhat)}>{guideLabel}</Button>
          ) : null}
          <Button
            variant="filled"
            disabled={busyOf(state)}
            onClick={() => {
              hideRunPopup();
              void runAct("install", undefined, refresh);
            }}
          >
            Try again
          </Button>
          <Button onClick={hideRunPopup}>Close</Button>
        </>
      }
    >
      {run.error ? <Msg error>{String(run.error)}</Msg> : null}
      {guide ? <Steps items={lines(guide.steps)} /> : null}
    </PopupDialog>
  );
}

// ------------------------------------------------------------------ Mobile extras

function ConnectingDialog({ state, refresh }: { state: SibootState; refresh: () => void }) {
  const run = obj(state.run);
  return (
    <PopupDialog
      title="Connecting in Airplane Mode"
      icon="about"
      actions={
        <Button
          onClick={() => void runAct(run.running ? "cancel" : "cancel_task", undefined, refresh)}
        >
          Cancel
        </Button>
      }
    >
      <Wait>Keep Airplane Mode on until siboot asks you to turn it off.</Wait>
    </PopupDialog>
  );
}

function NoteDialog({ refresh }: { refresh: () => void }) {
  return (
    <PopupDialog
      title="You can turn off Airplane Mode"
      icon="about"
      tone="positive"
      actions={
        <Button variant="filled" onClick={() => void runAct("mobile_note", undefined, refresh)}>
          OK
        </Button>
      }
    >
      <Msg>
        siboot is done with Airplane Mode for now, and keeps its connection for what you do next.
        Turn Airplane Mode off whenever you like.
      </Msg>
    </PopupDialog>
  );
}

// ------------------------------------------------------------------ Overlays

export function Overlays({
  state,
  lost,
  refresh,
  onNavigate,
}: {
  state: SibootState | null;
  lost: number;
  refresh: () => void;
  onNavigate: (route: string) => void;
}) {
  const local = useLocalPopup();
  const runOpen = useRunPopupOpen();
  const quitShown = useQuit();
  const prevRunning = useRef(false);

  const run = obj(state?.run);
  const runRunning = !!run.running;
  const question = state?.question ? obj(state.question) : null;
  const pairing = state?.pairing ? obj(state.pairing) : null;
  const mobile = obj(state?.mobile);
  const busy = busyOf(state);

  // An install that just stopped (done, or a failure that isn't a cancel)
  // opens its own popup, as the legacy page's ui.runPopup did.
  useEffect(() => {
    if (runRunning) hideRunPopup();
    else if (prevRunning.current && (run.done || (run.error && !cancelled(run.error)))) {
      showRunPopup();
    }
    prevRunning.current = runRunning;
  }, [runRunning, run.done, run.error]);

  // Turn on Loopback opened while Loopback is off checks and closes itself.
  const loopbackOpen = !!local?.loopback;
  const closeWhenOn = !!local?.closeWhenOn;
  useEffect(() => {
    if (loopbackOpen && closeWhenOn && obj(state?.device).vpn === true) closeLocalPopup();
  }, [loopbackOpen, closeWhenOn, state]);
  useEffect(() => {
    if (IS_ISH || !loopbackOpen || !closeWhenOn) return;
    const timer = window.setInterval(() => {
      if (!busy) void runAct("check", undefined, refresh, true);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [loopbackOpen, closeWhenOn, busy, refresh]);

  if (quitShown) {
    return <QuitDialog state={state} />;
  }
  if (lost >= 3 || (!state && lost >= 1)) {
    return <LostDialog state={state} refresh={refresh} />;
  }
  if (!state) return null;

  if (question) {
    return <QuestionDialog key={String(question.id)} q={question} state={state} refresh={refresh} />;
  }
  if (pairing) {
    return <PairingDialog state={state} refresh={refresh} />;
  }
  if (mobile.connecting && busy) {
    return <ConnectingDialog state={state} refresh={refresh} />;
  }
  if (local) {
    return <LocalDialog key={local.id} local={local} state={state} refresh={refresh} />;
  }
  if (runOpen && !run.running && (run.done || run.error)) {
    return <RunDialog state={state} refresh={refresh} onNavigate={onNavigate} />;
  }
  if (mobile.note && !busy) {
    return <NoteDialog refresh={refresh} />;
  }
  return null;
}

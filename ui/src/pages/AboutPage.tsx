import { Button } from "glisse";
import type { SibootState } from "../api";
import { runAct } from "../actions";
import { OutIcon, RefreshIcon } from "../icons";
import { IS_ISH, IS_LINUX, PLATFORM_LABEL } from "../platform";
import { openLink } from "../platformActions";
import { TaskBox } from "../TaskBox";
import { busyOf, InfoRow, Section } from "./tools/common";

interface Credit {
  name: string;
  what: string;
  url?: string;
}

const CREDITS: Credit[] = [
  { name: "siboot X", what: "What siboot is a fork of, by iamgasgass (MIT)", url: "https://github.com/iamgasgass/sibootX" },
  { name: "iLoader X", what: "The app siboot installs first", url: "https://github.com/iamgasgass/iLoaderX" },
  { name: "siboot", what: "What siboot is a fork of, by FrizzleM (MIT)", url: "https://github.com/FrizzleM/siboot" },
  { name: "SideInstaller", what: "What iLoader X is a fork of, by FrizzleM", url: "https://github.com/FrizzleM/SideInstaller" },
  { name: "BariStore", what: "The a-Shell and rootshell engine (MIT)", url: "https://github.com/barismd/BariStore" },
  { name: "idevice", what: "Device protocols (MIT)", url: "https://github.com/jkcoxson/idevice" },
  { name: "StikDebug", what: "JIT", url: "https://github.com/StephenDev0/StikDebug" },
  { name: "SideStore, LiveContainer, AltStore, Madeira", what: "The apps siboot installs" },
];

export function AboutPage({
  state,
  refresh,
}: {
  state: SibootState;
  refresh: () => void;
}) {
  const busy = busyOf(state);
  const app = IS_ISH ? PLATFORM_LABEL : String(state.app_name || "a-Shell");
  const runNote = IS_ISH
    ? IS_LINUX
      ? "It runs in a Linux environment on this iPhone (Swipterm, or a Linux VM in UTM SE) and shows this page in Safari. Keep the terminal open while siboot works."
      : "It runs in iSH and shows this page in Safari. Keep Location for iSH on Always so it keeps running."
    : `It runs in ${app} and shows this page in ${app}’s browser. Keep ${app} open while siboot works: iOS stops it in the background. While you pair, a Picture in Picture keeps it running.`;
  const credits: Credit[] = [
    ...CREDITS,
    IS_ISH
      ? IS_LINUX
        ? { name: "Linux", what: "The Linux environment siboot runs in" }
        : { name: "iSH", what: "The terminal siboot runs in", url: "https://github.com/ish-app/ish" }
      : { name: "a-Shell", what: "The terminal siboot runs in", url: "https://github.com/holzschu/a-shell" },
  ];

  return (
    <div className="page">
      <header className="page-title">
        <h2>About</h2>
        <p>{`siboot ${String(state.version || "")}`}</p>
      </header>

      <Section>
        <div className="row row-stack">
          <p className="desc-text">
            siboot installs iLoader X, SideStore, LiveContainer + SideStore, Madeira, AltStore
            Classic or any IPA on this iPhone, with no computer, and has pairing, certificate,
            refresh and JIT tools.
          </p>
        </div>
        <InfoRow>{runNote}</InfoRow>
      </Section>

      <TaskBox state={state} tool="about" refresh={refresh} />

      <Section
        header={`SIBOOT ${String(state.version || "")}`}
        actions={
          <Button
            icon={<RefreshIcon />}
            disabled={busy}
            onClick={() => void runAct("update", undefined, refresh)}
          >
            Check for updates
          </Button>
        }
      />

      <Section header="THANKS TO">
        {credits.map((c) => (
          <div className="row row-app credit-row" key={c.name}>
            <span className="row-label row-stack-text">
              <span className="row-title">{c.name}</span>
              <span className="row-desc">{c.what}</span>
            </span>
            {c.url ? (
              IS_ISH ? (
                <a
                  className="icon-btn"
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={c.name}
                >
                  <OutIcon />
                </a>
              ) : (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={c.name}
                  onClick={() => void openLink(c.url!)}
                >
                  <OutIcon />
                </button>
              )
            ) : null}
          </div>
        ))}
      </Section>

      <p className="footnote">
        Personal fork of siboot X by iamgasgass · original siboot by FrizzleM · MIT.
      </p>
    </div>
  );
}

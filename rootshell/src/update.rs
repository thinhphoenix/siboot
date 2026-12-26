//! `siboot update`, and About's "Check for updates": the build the install
//! line carries (its SHA-256 in rootshell/install.sh on main), downloaded
//! from where install.sh takes it, checked, and put in place of
//! ~/bin/siboot.wasm. rootshell read the running program whole when it
//! started it, so the file can be replaced while it runs.

use sha2::{Digest, Sha256};
use std::path::PathBuf;
use std::time::Duration;

/// Exit code the `siboot` command restarts on: an update put a new build in
/// place and this process should hand over to it.
pub const UPDATED: i32 = 75;

/// The branch siboot for rootshell is published on, as install.sh's BRANCH.
const BRANCH: &str = "main";

/// The repository each build is published from: rootshell's from
/// thinhphoenix/siboot, iSH's from the fork that carries it (../ish/install.sh's
/// REPO).
const REPO: &str = if cfg!(feature = "ish") { "thinhphoenix/siboot" } else { "thinhphoenix/siboot" };
/// The install script and the build, in the repository. Linux builds
/// (Swipterm, UTM SE) carry one binary per CPU.
const SCRIPT: &str = if cfg!(feature = "linux") {
    "linux/install.sh"
} else if cfg!(feature = "ish") {
    "ish/install.sh"
} else {
    "rootshell/install.sh"
};
const BUILD: &str = if cfg!(feature = "linux") {
    if cfg!(target_arch = "aarch64") { "linux/bin/siboot-aarch64" } else { "linux/bin/siboot-x86_64" }
} else if cfg!(feature = "ish") {
    "ish/bin/siboot-i586"
} else {
    "rootshell/bin/siboot.wasm"
};

/// Where install.sh and the build are published, raw.githubusercontent.com
/// first and jsDelivr where it's blocked, as install.sh tries them.
fn bases() -> [String; 2] {
    [format!("https://raw.githubusercontent.com/{REPO}/{BRANCH}"),
     format!("https://cdn.jsdelivr.net/gh/{REPO}@{BRANCH}")]
}

/// The binary's file name in `~/.siboot/bin`, for the `siboot` command.
pub fn binary_name() -> &'static str {
    if cfg!(feature = "linux") {
        if cfg!(target_arch = "aarch64") { "siboot-aarch64" } else { "siboot-x86_64" }
    } else if cfg!(feature = "ish") {
        "siboot-i586"
    } else {
        "siboot.wasm"
    }
}

/// Where `siboot` runs siboot from.
pub fn executable() -> PathBuf {
    let home = std::env::var_os("HOME").map(PathBuf::from).unwrap_or_else(|| PathBuf::from("/"));
    if cfg!(feature = "linux") || cfg!(feature = "ish") {
        return home.join(".siboot").join("bin").join(binary_name());
    }
    home.join("bin").join("siboot.wasm")
}

fn client() -> crate::http::Client {
    crate::http::Client::builder().user_agent(concat!("siboot/", env!("CARGO_PKG_VERSION")))
        .timeout(Duration::from_secs(600)).build()
}

/// The SHA-256 install.sh carries (linux/install.sh has one per CPU).
fn published_sha256(install_sh: &str) -> Option<String> {
    let prefix = if cfg!(feature = "linux") {
        if cfg!(target_arch = "aarch64") { "AARCH64_SHA256=" } else { "X86_64_SHA256=" }
    } else {
        "SHA256="
    };
    install_sh.lines().find_map(|l| l.strip_prefix(prefix)).map(|s| s.trim().to_lowercase())
        .filter(|s| s.len() == 64 && s.bytes().all(|b| b.is_ascii_hexdigit()))
}

/// The version install.sh carries (its VERSION line).
fn published_version(install_sh: &str) -> Option<String> {
    install_sh.lines().find_map(|l| l.strip_prefix("VERSION=")).map(|s| s.trim().to_string()).filter(|s| !s.is_empty())
}

/// The version published on the branch when it's newer than this one, else
/// None (BariStore's: My Apps › Updates lists siboot then). Nothing
/// answering is None too: only the check says so.
pub async fn newer_available() -> Option<String> {
    let http = crate::http::Client::builder().user_agent(concat!("siboot/", env!("CARGO_PKG_VERSION")))
        .timeout(Duration::from_secs(30)).build();
    for base in bases() {
        let text = match http.get(format!("{base}/{SCRIPT}")).send().await {
            Ok(r) if r.status().is_success() => r.text().await.unwrap_or_default(),
            Ok(_) => continue,
            Err(e) => {
                crate::logf!("update: {}: {e}", crate::catalog::host_of(&base));
                continue;
            }
        };
        let v = published_version(&text)?;
        let numbers = crate::catalog::version_numbers;
        return (numbers(&v) > numbers(env!("CARGO_PKG_VERSION"))).then_some(v);
    }
    None
}

/// Updates ~/bin/siboot.wasm to the published build; what it did.
pub async fn run(progress: &dyn Fn(String)) -> Result<String, String> {
    let http = client();
    let mut last = String::from("nothing answered");
    for base in bases() {
        let base = base.as_str();
        progress(format!("Checking {}", crate::catalog::host_of(base)));
        let script = match http.get(format!("{base}/{SCRIPT}")).send().await {
            Ok(r) if r.status().is_success() => r.text().await.unwrap_or_default(),
            Ok(r) => {
                last = format!("{} answered HTTP {}", crate::catalog::host_of(base), r.status());
                continue;
            }
            Err(e) => {
                last = e.to_string();
                continue;
            }
        };
        let Some(want) = published_sha256(&script) else {
            last = "install.sh carries no SHA-256".into();
            continue;
        };
        let current = std::fs::read(executable()).ok().map(|b| hex::encode(Sha256::digest(&b)));
        if current.as_deref() == Some(want.as_str()) {
            return Ok(format!("siboot {} is the newest.", env!("CARGO_PKG_VERSION")));
        }
        progress("Downloading siboot".into());
        let bytes = match http.get(format!("{base}/{BUILD}")).send().await {
            Ok(r) if r.status().is_success() => r.bytes().await.map_err(|e| e.to_string())?,
            Ok(r) => {
                last = format!("HTTP {}", r.status());
                continue;
            }
            Err(e) => {
                last = e.to_string();
                continue;
            }
        };
        if hex::encode(Sha256::digest(&bytes)) != want {
            last = "the download doesn't match install.sh's SHA-256 (a copy that's not updated yet)".into();
            continue;
        }
        let exe = executable();
        if let Some(dir) = exe.parent() {
            crate::rootshell::files::make_dirs(dir).map_err(|e| e.to_string())?;
        }
        let staged = exe.with_extension("new");
        std::fs::write(&staged, &bytes).map_err(|e| format!("Couldn't write {}: {e}", staged.display()))?;
        #[cfg(feature = "ish")]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = std::fs::set_permissions(&staged, std::fs::Permissions::from_mode(0o755));
        }
        crate::rootshell::files::replace(&staged, &exe).map_err(|e| format!("Couldn't replace {}: {e}", exe.display()))?;
        return Ok("Updated.".into());
    }
    Err(format!("Couldn't update siboot ({last}). Try again in a few minutes."))
}

#[cfg(test)]
mod tests {
    #[test]
    fn it_updates_from_install_shs_branch() {
        #[cfg(feature = "linux")]
        let script = include_str!("../../linux/install.sh");
        #[cfg(all(feature = "ish", not(feature = "linux")))]
        let script = include_str!("../../ish/install.sh");
        #[cfg(not(feature = "ish"))]
        let script = include_str!("../install.sh");
        assert!(script.lines().any(|l| l == format!("REPO={}", super::REPO)));
        assert!(script.lines().any(|l| l == format!("BRANCH={}", super::BRANCH)));
        assert!(super::bases().iter().all(|b| b.ends_with(super::BRANCH)));
    }

    #[test]
    fn the_checksum_comes_from_install_sh() {
        let sha = "0df7d98d7c39e14053b8219eafd74b69deda737819a30aae7e6a029adca91280";
        let prefix = if cfg!(feature = "linux") {
            if cfg!(target_arch = "aarch64") { "AARCH64_SHA256" } else { "X86_64_SHA256" }
        } else {
            "SHA256"
        };
        let script = ["# x", &format!("{prefix}={sha}"), "FILE=x"].join("\n");
        assert_eq!(super::published_sha256(&script).as_deref(), Some(sha));
        assert_eq!(super::published_sha256(&format!("{prefix}=nope")), None);
        let version_script = ["x", "VERSION=1.2.0", "SHA256="].join("\n");
        assert_eq!(super::published_version(&version_script).as_deref(), Some("1.2.0"));
    }

    /// install.sh says which version it installs: siboot compares its own
    /// with it to list itself in My Apps › Updates.
    #[test]
    fn install_sh_carries_this_version() {
        #[cfg(feature = "linux")]
        let script = include_str!("../../linux/install.sh");
        #[cfg(all(feature = "ish", not(feature = "linux")))]
        let script = include_str!("../../ish/install.sh");
        #[cfg(not(feature = "ish"))]
        let script = include_str!("../install.sh");
        assert_eq!(super::published_version(script).as_deref(), Some(env!("CARGO_PKG_VERSION")));
    }
}

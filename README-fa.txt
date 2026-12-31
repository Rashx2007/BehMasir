BehMasir - Start/Stop launcher
================================

Files:
- Start-BehMasir.cmd : starts API, then HTTPS, checks health, opens browser.
- Stop-BehMasir.cmd  : stops only the two Node processes started and recorded by this launcher.
- windows/launcher-control.ps1 : shared controller.
- windows/launcher-password.ps1 : secure PFX password prompt.

Expected project layout (keep the start/stop CMD files beside backend, public, private and windows):
  Start-BehMasir.cmd
  Stop-BehMasir.cmd
  backend/server.mjs
  backend/node_modules/mysql2/
  public/index.html
  windows/https-edge.mjs
  windows/launcher-control.ps1
  windows/launcher-password.ps1
  private/api.env
  private/localhost.pfx

First run:
1. Ensure MySQL is already installed and running, and the existing `behmasir` database/user are available.
2. Ensure `private/api.env` contains real values (not hyphens/placeholders) for DB_PASSWORD and HTTPS_PFX_PASSWORD.
3. Double-click Start-BehMasir.cmd.
4. If Node.js 24 is not found, choose the node.exe belonging to Node 24.
5. If api.env or localhost.pfx is not at the default location, a file picker asks you to locate it. Selected paths are saved in windows/launcher-config.json.
6. Enter the PFX password when prompted. The password prompt is not persisted by this package. (Credential Manager integration is not included in this version.)
7. The launcher validates the PFX, starts API, checks /api/health (which also checks MySQL), starts HTTPS, checks HTTPS health, then opens https://localhost:<port>.

Stop:
- Double-click Stop-BehMasir.cmd.
- Only processes whose PID, start time, executable path and script path match the launcher's state are stopped.
- MySQL is never stopped.
- Manually started Node processes are never killed.

Important:
- This is a script-based launcher, not a compiled EXE.
- PowerShell 5.1 is built into supported Windows 10/11 systems.
- Node.js 24.x is required. This package discovers it from PATH/common install locations or asks you to browse to node.exe.
- The `public` folder and backend files must remain in their expected locations.
- Do not put real credentials in shared ZIPs or send them in chat.
- If the project folder is moved after setup, run Start once and reselect paths if prompted; if stopping after moving, state file may no longer match and will safely refuse to stop unrelated processes.
